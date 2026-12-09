import { fatigueReport } from "@/lib/reports/fatigue";

import { scoreEnds } from "./session-score";
import type { SessionDetail } from "./use-sessions";

const TWO_DECIMALS = 2;

/** Ends of the whole session in shooting order, with their points. */
const endTotals = (session: SessionDetail) => {
  const totals: { arrows: number; endNo: number; total: number }[] = [];
  const rounds = session.rounds.toSorted(
    (roundA, roundB) => roundA.round_no - roundB.round_no
  );
  for (const round of rounds) {
    for (const scored of scoreEnds(round.ends)) {
      if (scored.end.arrows.length > 0) {
        totals.push({
          arrows: scored.end.arrows.length,
          endNo: totals.length + 1,
          total: scored.points,
        });
      }
    }
  }
  return totals;
};

/**
 * Round-by-round analysis (coach spec §13): the average arrow in the first
 * half of the session against the second, flagging a notable drop.
 */
export const RoundAnalysis = ({ session }: { session: SessionDetail }) => {
  const ends = endTotals(session);
  if (ends.length < 2) {
    return null;
  }
  const report = fatigueReport(ends);
  return (
    <section aria-label="Round-by-round analysis" className="max-w-prose">
      <h2 className="mb-1 text-sm font-medium">Round-by-round analysis</h2>
      <p className="text-sm">
        Average arrow {report.firstHalf.toFixed(TWO_DECIMALS)} in the first
        half, {report.secondHalf.toFixed(TWO_DECIMALS)} in the second.
      </p>
      {report.flagged ? (
        <output className="text-destructive block text-sm">
          The average fell by {report.drop.toFixed(TWO_DECIMALS)} points per
          arrow, which can point to fatigue or lost focus.
        </output>
      ) : null}
    </section>
  );
};
