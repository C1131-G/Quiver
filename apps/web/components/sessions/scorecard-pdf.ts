import { PDF_TITLE_SIZE, createPdf } from "@/lib/reports/pdf";

import { endInReadingOrder } from "./score-editor";
import { scoreEnds } from "./session-score";
import type { SessionDetail } from "./use-sessions";

const COLUMN_WIDTH = 60;

export interface ScorecardInput {
  athleteName: string;
  coachName: string;
  dateLabel: string;
  notes: string | null;
  rounds: {
    ends: {
      endNo: number;
      running: number;
      total: number;
      values: string[];
    }[];
    label: string;
  }[];
  title: string;
  total: number;
}

/** One athlete's scorecard with a line each for the coach and the athlete. */
export const buildScorecardPdf = async (input: ScorecardInput) => {
  const pdf = await createPdf();
  pdf.line(input.title, { bold: true, size: PDF_TITLE_SIZE });
  pdf.line(`${input.athleteName} · ${input.dateLabel}`);
  pdf.line(`Coach: ${input.coachName}`);
  pdf.skip();
  for (const round of input.rounds) {
    pdf.line(round.label, { bold: true });
    pdf.row(
      ["End", "Arrows", "", "", "", "", "", "End", "Total"],
      COLUMN_WIDTH,
      true
    );
    for (const end of round.ends) {
      pdf.row(
        [
          String(end.endNo),
          ...end.values,
          ...Array.from({ length: 6 - end.values.length }, () => ""),
          String(end.total),
          String(end.running),
        ],
        COLUMN_WIDTH
      );
    }
    pdf.skip();
  }
  pdf.line(`Total: ${input.total}`, { bold: true });
  if (input.notes) {
    pdf.skip();
    pdf.line("Coach notes", { bold: true });
    pdf.line(input.notes);
  }
  pdf.signatureLine("Coach signature");
  pdf.signatureLine("Athlete signature");
  return pdf.save();
};

/** Maps a loaded session to what the PDF prints. */
export const toScorecardInput = (session: SessionDetail): ScorecardInput => {
  let total = 0;
  const rounds = session.rounds.map((round) => {
    const scored = scoreEnds(round.ends);
    total += scored.reduce((sum, end) => sum + end.points, 0);
    return {
      ends: scored.map((end) => ({
        endNo: end.end.end_no,
        running: end.running,
        total: end.points,
        values: endInReadingOrder(
          end.end.arrows,
          session.template?.arrow_order ?? "sorted"
        ).map((arrow) => arrow.value),
      })),
      label: `Round ${round.round_no}${round.distance ? ` · ${round.distance.meters} m` : ""}`,
    };
  });
  return {
    athleteName: session.athlete?.full_name ?? "Athlete",
    coachName: session.scorer?.full_name ?? "Coach",
    dateLabel: session.session_date,
    notes: session.notes,
    rounds,
    title: session.title || session.event?.name || "Scorecard",
    total,
  };
};
