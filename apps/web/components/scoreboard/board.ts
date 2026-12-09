import { pointsOf } from "@workspace/shared/arrows";
import { countsInRanking, rankAthletes } from "@workspace/shared/ranking";

import type { AthleteRow, SessionSummary } from "@/lib/supabase/table-rows";

const MAX_ARROW_POINTS = 10;
const UNCATEGORISED = "Uncategorised";

export interface PlannedRound {
  arrows_per_end: number;
  distance_id: number | null;
  planned_ends: number;
  round_no: number;
}

export interface LiveRound {
  distance: { meters: number } | null;
  ends: {
    arrows: { arrow_no: number; value: string }[];
    end_no: number;
    submitted_at?: string | null;
  }[];
  round_no: number;
}

export interface LiveSession {
  athlete_id: string;
  category: { name: string } | null;
  entry_mode?: string | null;
  id: string;
  rounds: LiveRound[];
  started_at: string;
  status?: string;
}

export interface BoardRow {
  arrows: number;
  athleteId: string;
  distance: string;
  latestEnd: string[];
  maxPoints: number;
  name: string;
  plannedArrows: number;
  rank: number | undefined;
  status: "completed" | "in_progress" | "not_started";
  tens: number;
  total: number;
  xs: number;
}

export interface BoardCategory {
  category: string;
  rows: BoardRow[];
}

/** The plan's number of sessions repeats its rounds, so it scales the total. */
export const countPlannedArrows = (
  rounds: readonly PlannedRound[],
  sessionCount = 1
) =>
  sessionCount *
  rounds.reduce(
    (total, round) => total + round.arrows_per_end * round.planned_ends,
    0
  );

/** The newest round and end that has arrows, in shooting order. */
export const findLatestEnd = (rounds: readonly LiveRound[]) => {
  const newestFirst = rounds.toSorted(
    (roundA, roundB) => roundB.round_no - roundA.round_no
  );
  for (const round of newestFirst) {
    const [end] = round.ends
      .filter((candidate) => candidate.arrows.length > 0)
      .toSorted((endA, endB) => endB.end_no - endA.end_no);
    if (end) {
      return {
        meters: round.distance?.meters,
        values: end.arrows
          .toSorted((arrowA, arrowB) => arrowA.arrow_no - arrowB.arrow_no)
          .map((arrow) => arrow.value),
      };
    }
  }
  return { meters: undefined, values: [] };
};

const isStarted = (row: BoardRow) => row.status !== "not_started";

/** Equal scores share a rank (1, 1, 3); athletes yet to start have none. */
const rankRows = (rows: BoardRow[]) =>
  rankAthletes(rows.map((row) => ({ ...row, ranked: isStarted(row) })));

/** One row per athlete: a newer session replaces an older one. */
const newestByAthlete = (sessions: readonly LiveSession[]) =>
  new Map(
    sessions
      .toSorted((sessionA, sessionB) =>
        sessionA.started_at.localeCompare(sessionB.started_at)
      )
      .map((session) => [session.athlete_id, session])
  );

/** Before a session exists, another planned distance is known only by ID. */
const plannedDistance = (
  rounds: readonly PlannedRound[],
  athlete: AthleteRow | undefined
) => {
  const [first] = rounds.toSorted(
    (roundA, roundB) => roundA.round_no - roundB.round_no
  );
  const usesOwnDistance =
    !first?.distance_id || first.distance_id === athlete?.distance_id;
  return usesOwnDistance ? athlete?.distance?.meters : undefined;
};

/**
 * What counts in the live ranking (coach spec §7.3): a round-wise session's
 * submitted rounds, a session-wise session once completed. A session with no
 * entry mode keeps the server's totals.
 */
const scoresOf = (
  summary: SessionSummary | undefined,
  session: LiveSession | undefined
) => {
  if (!session?.entry_mode) {
    return {
      arrows: summary?.arrows ?? 0,
      tens: summary?.ten_plus_x_count ?? 0,
      total: summary?.total_points ?? 0,
      xs: summary?.x_count ?? 0,
    };
  }
  const counted = session.rounds.flatMap((round) =>
    round.ends.flatMap((end) =>
      countsInRanking({
        endSubmitted: Boolean(end.submitted_at),
        entryMode: session.entry_mode,
        status: session.status ?? "in_progress",
      })
        ? end.arrows
        : []
    )
  );
  return {
    arrows: counted.length,
    tens: counted.filter((arrow) => arrow.value === "X" || arrow.value === "10")
      .length,
    total: counted.reduce((sum, arrow) => sum + pointsOf(arrow.value), 0),
    xs: counted.filter((arrow) => arrow.value === "X").length,
  };
};

const buildRow = ({
  athlete,
  athleteId,
  rounds,
  session,
  sessionCount,
  summary,
}: {
  athlete: AthleteRow | undefined;
  athleteId: string;
  rounds: readonly PlannedRound[];
  session: LiveSession | undefined;
  sessionCount: number;
  summary: SessionSummary | undefined;
}): BoardRow => {
  const latest = findLatestEnd(session?.rounds ?? []);
  const meters = session
    ? (latest.meters ?? session.rounds[0]?.distance?.meters)
    : plannedDistance(rounds, athlete);
  const plannedArrows = countPlannedArrows(rounds, sessionCount);
  return {
    ...scoresOf(summary, session),
    athleteId,
    distance: meters ? `${meters} m` : "—",
    latestEnd: latest.values,
    maxPoints: plannedArrows * MAX_ARROW_POINTS,
    name: athlete?.full_name ?? summary?.athlete_name ?? "Athlete",
    plannedArrows,
    rank: undefined,
    status: session ? (summary?.status ?? "in_progress") : "not_started",
  };
};

/** Ranked tables per category for everyone planned or already shooting. */
export const buildBoard = ({
  athleteIds,
  athletes,
  rounds,
  sessionCount = 1,
  sessions,
  summaries,
}: {
  athleteIds: readonly string[];
  athletes: readonly AthleteRow[];
  rounds: readonly PlannedRound[];
  sessionCount?: number;
  sessions: readonly LiveSession[];
  summaries: readonly SessionSummary[];
}): BoardCategory[] => {
  const sessionByAthlete = newestByAthlete(sessions);
  const athleteById = new Map(athletes.map((athlete) => [athlete.id, athlete]));
  const summaryBySession = new Map(
    summaries.map((summary) => [summary.id, summary])
  );
  const categories = new Map<string, BoardRow[]>();

  for (const athleteId of new Set([
    ...athleteIds,
    ...sessionByAthlete.keys(),
  ])) {
    const athlete = athleteById.get(athleteId);
    const session = sessionByAthlete.get(athleteId);
    const category =
      session?.category?.name ?? athlete?.category?.name ?? UNCATEGORISED;
    const row = buildRow({
      athlete,
      athleteId,
      rounds,
      session,
      sessionCount,
      summary: session ? summaryBySession.get(session.id) : undefined,
    });
    categories.set(category, [...(categories.get(category) ?? []), row]);
  }

  return [...categories]
    .toSorted(([nameA], [nameB]) => nameA.localeCompare(nameB))
    .map(([category, rows]) => ({ category, rows: rankRows(rows) }));
};
