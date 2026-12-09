/**
 * A fall in the average arrow from the first half of a session to the second
 * can point to fatigue or lost focus (coach spec §13). Half a point per arrow
 * is the line used here: about one ring in two arrows. It is a prompt to look
 * at the scorecard, not a verdict.
 */
export const FATIGUE_DROP_POINTS = 0.5;

const DECIMALS = 100;
const MIN_ENDS = 2;

interface ScoredEndTotal {
  arrows: number;
  endNo: number;
  total: number;
}

const averageOf = (ends: readonly ScoredEndTotal[]) => {
  const arrows = ends.reduce((sum, end) => sum + end.arrows, 0);
  const points = ends.reduce((sum, end) => sum + end.total, 0);
  return arrows === 0 ? 0 : points / arrows;
};

const round2 = (value: number) => Math.round(value * DECIMALS) / DECIMALS;

export const fatigueReport = (ends: readonly ScoredEndTotal[]) => {
  const ordered = ends.toSorted((endA, endB) => endA.endNo - endB.endNo);
  const middle = Math.floor(ordered.length / 2);
  const firstHalf = round2(averageOf(ordered.slice(0, middle)));
  const secondHalf = round2(averageOf(ordered.slice(middle)));
  const drop = ordered.length < MIN_ENDS ? 0 : round2(firstHalf - secondHalf);
  return {
    drop,
    firstHalf,
    flagged: ordered.length >= MIN_ENDS && drop >= FATIGUE_DROP_POINTS,
    secondHalf,
  };
};
