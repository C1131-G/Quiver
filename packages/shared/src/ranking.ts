/**
 * Ranking order from the coach specification (§9): total score, then the
 * 10+X count, then the X count. Still tied means an equal rank, and the next
 * rank is skipped (1, 1, 3). Shared so the phone and the dashboard agree.
 */

const MAX_ARROW_POINTS = 10;
const DECIMALS = 100;

export interface RankInput {
  name: string;
  /** False for athletes who have not started or have withdrawn. */
  ranked: boolean;
  tens: number;
  total: number;
  xs: number;
}

const byScore = (rowA: RankInput, rowB: RankInput) =>
  rowB.total - rowA.total || rowB.tens - rowA.tens || rowB.xs - rowA.xs;

export const rankAthletes = <TRow extends RankInput>(rows: readonly TRow[]) => {
  // Copied then sorted: toSorted() is unimplemented on the Hermes engine the
  // phone runs on.
  const sorted = [...rows];
  // oxlint-disable-next-line unicorn/no-array-sort
  sorted.sort(
    (rowA, rowB) =>
      Number(rowB.ranked) - Number(rowA.ranked) ||
      (rowA.ranked && rowB.ranked ? byScore(rowA, rowB) : 0) ||
      rowA.name.localeCompare(rowB.name)
  );
  return sorted.map((row) => ({
    ...row,
    rank: row.ranked
      ? sorted.findIndex((other) => other.ranked && byScore(other, row) === 0) +
        1
      : undefined,
  }));
};

/** The most an athlete can score over the planned arrows. */
export const maxPossible = (arrowsPerEnd: number, plannedEnds: number) =>
  arrowsPerEnd * plannedEnds * MAX_ARROW_POINTS;

/** Average points per arrow, to two decimals. */
export const average = (total: number, arrows: number) =>
  arrows === 0 ? 0 : Math.round((total / arrows) * DECIMALS) / DECIMALS;

/** Running total over the rounds completed so far (coach spec §9). */
export const roundAverage = (total: number, completedRounds: number) =>
  completedRounds === 0
    ? 0
    : Math.round((total / completedRounds) * DECIMALS) / DECIMALS;

/**
 * Whether an arrow is in the live ranking yet (coach spec §7.3). Round-wise
 * entry counts a round once it is submitted, session-wise entry counts the
 * whole session once it is completed, and a session with no entry mode (one
 * scored before plans had a mode) counts everything shot.
 */
export const countsInRanking = ({
  endSubmitted,
  entryMode,
  status,
}: {
  endSubmitted: boolean;
  entryMode: string | null | undefined;
  status: string;
}) => {
  if (entryMode === "round_wise") {
    return endSubmitted;
  }
  if (entryMode === "session_wise") {
    return status === "completed";
  }
  return true;
};
