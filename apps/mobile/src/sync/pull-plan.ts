import type {
  Arrow,
  End,
  Round,
  Session,
  SyncedRows,
  SyncedTable,
} from "@/db/rows";

import { columnsOf } from "./columns";

type SyncedRow = SyncedRows[SyncedTable];

/** A session as the server sends it, with everything scored under it. */
export type SessionTree = Session & {
  trashed_at: string | null;
  rounds: (Round & { ends: (End & { arrows: Arrow[] })[] })[];
};

/** The phone's rows, read before the pulled ones are merged in. */
export interface LocalSnapshot {
  arrows: readonly Arrow[];
  ends: readonly End[];
  get: (table: SyncedTable, id: string) => SyncedRow | undefined;
  rounds: readonly Round[];
  sessions: readonly Session[];
}

interface TableChanges<TRow> {
  put: TRow[];
  remove: string[];
}

export interface PullChanges {
  arrows: TableChanges<Arrow>;
  ends: TableChanges<End>;
  rounds: TableChanges<Round>;
  sessions: TableChanges<Session>;
}

/** Every column the server sent has the value the phone holds. */
const sameRow = (stored: SyncedRow | undefined, fetched: SyncedRow) => {
  if (!stored) {
    return false;
  }
  const storedValues = new Map(Object.entries(stored));
  return Object.entries(fetched).every(([column, value]) => {
    const storedValue = storedValues.get(column);
    // A new nullable server column is absent from an older local SQLite row.
    return (
      storedValue === value || (storedValue === undefined && value === null)
    );
  });
};

const flatten = (trees: readonly SessionTree[]) => {
  const rounds = trees.flatMap((tree) => tree.rounds);
  const ends = rounds.flatMap((round) => round.ends);
  return {
    arrows: ends.flatMap((end) => end.arrows.map(columnsOf.arrows)),
    ends: ends.map(columnsOf.ends),
    rounds: rounds.map(columnsOf.rounds),
    sessions: trees.map((tree) => ({
      ...columnsOf.sessions(tree),
      trashed_at: tree.trashed_at ?? null,
    })),
  };
};

/**
 * Sessions on the phone the server no longer gives this scorer: an admin
 * moved them to another scorer or deleted them. A session with a change
 * still waiting to be sent stays, so nothing unsent is lost.
 */
const movedAway = (
  local: LocalSnapshot,
  keepIds: ReadonlySet<string>,
  isPending: (table: SyncedTable, id: string) => boolean
) => {
  const sessions = new Set<string>();
  const rounds = new Set<string>();
  const ends = new Set<string>();
  const arrows: string[] = [];
  for (const row of local.sessions) {
    if (keepIds.has(row.id)) {
      continue;
    }
    const ownRounds = local.rounds.filter(
      (round) => round.session_id === row.id
    );
    const ownEnds = local.ends.filter((end) =>
      ownRounds.some((round) => round.id === end.round_id)
    );
    const ownArrows = local.arrows.filter((arrow) =>
      ownEnds.some((end) => end.id === arrow.end_id)
    );
    const waiting =
      isPending("sessions", row.id) ||
      ownRounds.some((round) => isPending("rounds", round.id)) ||
      ownEnds.some((end) => isPending("ends", end.id)) ||
      ownArrows.some((arrow) => isPending("arrows", arrow.id));
    if (waiting) {
      continue;
    }
    sessions.add(row.id);
    for (const round of ownRounds) {
      rounds.add(round.id);
    }
    for (const end of ownEnds) {
      ends.add(end.id);
    }
    arrows.push(...ownArrows.map((arrow) => arrow.id));
  }
  return {
    arrows,
    ends: [...ends],
    rounds: [...rounds],
    sessions: [...sessions],
  };
};

/**
 * Merges the server's copy of the scorer's open sessions into the phone.
 * A row with a change still waiting to be sent keeps the phone's version;
 * every other row takes the server's, and rows the server no longer has
 * under those sessions are removed. So a session scored on another phone
 * carries on here, and nothing unsent is lost.
 */
export const planPull = (
  trees: readonly SessionTree[],
  local: LocalSnapshot,
  isPending: (table: SyncedTable, id: string) => boolean,
  /** Session ids the server still knows for this scorer, besides `trees`. */
  alsoKnown: ReadonlySet<string> = new Set()
): PullChanges => {
  const server = flatten(trees);
  const keepIds = new Set([...trees.map((tree) => tree.id), ...alsoKnown]);
  const away = movedAway(local, keepIds, isPending);

  const changed = <TRow extends SyncedRow>(table: SyncedTable, rows: TRow[]) =>
    rows.filter(
      (row) =>
        !(isPending(table, row.id) || sameRow(local.get(table, row.id), row))
    );

  const gone = <TRow extends { id: string }>(
    table: SyncedTable,
    stored: readonly TRow[],
    under: (row: TRow) => boolean,
    kept: readonly { id: string }[]
  ) => {
    const keptIds = new Set(kept.map((row) => row.id));
    return stored.flatMap((row) =>
      under(row) && !keptIds.has(row.id) && !isPending(table, row.id)
        ? [row.id]
        : []
    );
  };

  const sessionIds = new Set(server.sessions.map((row) => row.id));
  const roundIds = new Set([
    ...server.rounds.map((row) => row.id),
    ...local.rounds.flatMap((row) =>
      sessionIds.has(row.session_id) ? [row.id] : []
    ),
  ]);
  const endIds = new Set([
    ...server.ends.map((row) => row.id),
    ...local.ends.flatMap((row) =>
      roundIds.has(row.round_id) ? [row.id] : []
    ),
  ]);

  return {
    arrows: {
      put: changed("arrows", server.arrows),
      remove: [
        ...gone(
          "arrows",
          local.arrows,
          (row) => endIds.has(row.end_id),
          server.arrows
        ),
        ...away.arrows,
      ],
    },
    ends: {
      put: changed("ends", server.ends),
      remove: [
        ...gone(
          "ends",
          local.ends,
          (row) => roundIds.has(row.round_id),
          server.ends
        ),
        ...away.ends,
      ],
    },
    rounds: {
      put: changed("rounds", server.rounds),
      remove: [
        ...gone(
          "rounds",
          local.rounds,
          (row) => sessionIds.has(row.session_id),
          server.rounds
        ),
        ...away.rounds,
      ],
    },
    sessions: {
      put: changed("sessions", server.sessions),
      remove: away.sessions,
    },
  };
};
