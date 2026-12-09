import type { SupabaseClient } from "@supabase/supabase-js";
import type { Collection } from "@tanstack/react-db";
import { createTransaction } from "@tanstack/react-db";
import type { Database } from "@workspace/shared/database.types";
import { z } from "zod";

import type { SyncedTable } from "@/db/rows";
import type { ScorerDb } from "@/db/scorer-db";

import { toSyncError } from "./errors";
import type { PullChanges } from "./pull-plan";
import { planPull } from "./pull-plan";

const SESSION_TREE = `
  athlete_id, category_id, completed_at, entry_mode, event_id, id, scorer_id,
  session_date, session_type, started_at, status, template_id, title,
  trashed_at, notes, withdrawn_reason,
  updated_at, venue,
  rounds (
    arrows_per_end, distance_id, id, planned_ends, round_no, session_id,
    target_face_id,
    ends ( end_no, id, reopen_reason, round_id, submitted_at, arrows (
      arrow_diameter_mm, arrow_no, device_id, end_id, entered_at, entry_mode,
      id, target_layout_version,
      target_x, target_y, updated_at, value
    ) )
  )
`;
const TRASH_MARKER_PAGE_SIZE = 500;
const trashMarkerSchema = z.object({
  id: z.uuid(),
  trashed_at: z.iso.datetime({ offset: true }),
});

type TrashMarker = z.infer<typeof trashMarkerSchema>;
interface SessionTrashMarker {
  id: string;
  trashed_at: string | null;
}

/** Inserts rows the phone lacks and overwrites the ones it has. */
const putAll = <TRow extends { id: string }>(
  collection: Collection<TRow, string>,
  rows: readonly TRow[]
) => {
  for (const row of rows) {
    if (collection.has(row.id)) {
      collection.update(row.id, (draft) => {
        Object.assign(draft, row);
      });
    } else {
      collection.insert(row);
    }
  }
};

/** Writes pulled rows to the phone only; nothing here is queued to send. */
const applyPull = async (
  db: ScorerDb,
  changes: PullChanges,
  trashMarkers: readonly SessionTrashMarker[]
) => {
  const transaction = createTransaction({
    autoCommit: false,
    mutationFn: async ({ transaction: pending }) => {
      await Promise.all([
        db.sessions.utils.acceptMutations(pending),
        db.rounds.utils.acceptMutations(pending),
        db.ends.utils.acceptMutations(pending),
        db.arrows.utils.acceptMutations(pending),
      ]);
    },
  });
  transaction.mutate(() => {
    // Children are removed first and added last, parents the other way.
    for (const table of ["arrows", "ends", "rounds", "sessions"] as const) {
      if (changes[table].remove.length > 0) {
        db[table].delete(changes[table].remove);
      }
    }
    putAll(db.sessions, changes.sessions.put);
    putAll(db.rounds, changes.rounds.put);
    putAll(db.ends, changes.ends.put);
    putAll(db.arrows, changes.arrows.put);
    for (const marker of trashMarkers) {
      const session = db.sessions.get(marker.id);
      if (session && session.trashed_at !== marker.trashed_at) {
        db.sessions.update(marker.id, (draft) => {
          draft.trashed_at = marker.trashed_at;
        });
      }
    }
  });
  if (transaction.mutations.length === 0) {
    transaction.rollback();
    return;
  }
  await Promise.all([transaction.commit(), transaction.isPersisted.promise]);
};

/**
 * Brings the scorer's complete session history from the server in pages.
 * Pulling every session keeps SSAIT_Scorekeeper analytics available offline.
 * Sessions the server refused a send for are left alone.
 */
export const pullOpenSessions = async (
  client: SupabaseClient<Database>,
  db: ScorerDb,
  userId: string
) => {
  const trees = [];
  const pageSize = 500;
  for (let from = 0; ; from += pageSize) {
    // The next offset depends on this page's length, so pages stay sequential.
    // oxlint-disable-next-line eslint/no-await-in-loop -- next offset depends on prior page length
    const { data, error, status } = await client
      .from("sessions")
      .select(SESSION_TREE)
      .eq("scorer_id", userId)
      .is("trashed_at", null)
      .order("id", { ascending: true })
      .range(from, from + pageSize - 1);
    if (error) {
      throw toSyncError(status, error);
    }
    trees.push(...data);
    if (data.length < pageSize) {
      break;
    }
  }

  const trashedSessions: TrashMarker[] = [];
  for (let from = 0; ; from += TRASH_MARKER_PAGE_SIZE) {
    // The next offset depends on this page's length, so pages stay sequential.
    // oxlint-disable-next-line eslint/no-await-in-loop -- next offset depends on prior page length
    const { data, error, status } = await client
      .rpc("scorer_trashed_sessions")
      .order("id", { ascending: true })
      .range(from, from + TRASH_MARKER_PAGE_SIZE - 1);
    if (error) {
      throw toSyncError(status, error);
    }
    trashedSessions.push(...z.array(trashMarkerSchema).parse(data));
    if (data.length < TRASH_MARKER_PAGE_SIZE) {
      break;
    }
  }

  const acceptedTrees = trees.filter((tree) => !db.syncIssues.has(tree.id));
  const trashMarkers: SessionTrashMarker[] = [
    ...trees.map(({ id, trashed_at }) => ({ id, trashed_at })),
    ...trashedSessions,
  ];
  const isPending = (table: SyncedTable, id: string) =>
    db.outbox.has(`${table}:${id}`);
  // Planned and applied in one go, so no tap lands in between.
  const changes = planPull(
    acceptedTrees,
    {
      arrows: [...db.arrows.values()],
      ends: [...db.ends.values()],
      get: (table, id) => db[table].get(id),
      rounds: [...db.rounds.values()],
      sessions: [...db.sessions.values()],
    },
    isPending,
    new Set(trashedSessions.map((marker) => marker.id))
  );
  await applyPull(db, changes, trashMarkers);
};
