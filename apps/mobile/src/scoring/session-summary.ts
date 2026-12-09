import type { RoundScore } from "@workspace/shared/scorecard";

export interface SummaryRow {
  complete: boolean;
  label: string;
  total: number;
}

/** What the confirm sheet lists: every planned round, flagged while incomplete. */
export const summaryRows = (
  cards: readonly { round: { round_no: number }; score: RoundScore }[]
): SummaryRow[] =>
  cards.flatMap(({ round, score }) =>
    score.rows.map((row) => ({
      complete: row.complete,
      // The spec's round is an end; a plan with several distance blocks
      // names the block first so two "Round 1" rows are never confused.
      label:
        cards.length > 1
          ? `Block ${round.round_no} · Round ${row.endNo}`
          : `Round ${row.endNo}`,
      total: row.endTotal,
    }))
  );
