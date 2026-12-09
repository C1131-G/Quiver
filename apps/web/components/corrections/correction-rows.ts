import { z } from "zod";

export const requestRowsSchema = z.array(
  z.object({
    arrow: z.object({
      arrow_no: z.number().int(),
      end: z.object({
        end_no: z.number().int(),
        round: z.object({ round_no: z.number().int() }),
      }),
      value: z.string(),
    }),
    created_at: z.iso.datetime({ offset: true }),
    decision_note: z.string().nullable(),
    id: z.uuid(),
    proposed_value: z.string(),
    reason: z.string(),
    requester: z.object({ full_name: z.string() }).nullable(),
    session: z.object({
      athlete: z.object({ full_name: z.string() }).nullable(),
      session_date: z.iso.date(),
    }),
    status: z.enum(["pending", "approved", "rejected"]),
  })
);

type RequestRow = z.infer<typeof requestRowsSchema>[number];

/** A spec round is an end; "Block" is the distance block (a `round` row). */
export const placeLabel = ({
  arrowNo,
  blockNo,
  endNo,
}: {
  arrowNo: number;
  blockNo: number;
  endNo: number;
}) =>
  `${blockNo > 1 ? `Block ${blockNo} · ` : ""}Round ${endNo} · arrow ${arrowNo}`;

/** What the page shows for each validated row. */
export const toRequests = (rows: readonly RequestRow[]) =>
  rows.map((row) => ({
    athleteName: row.session.athlete?.full_name ?? "Unknown athlete",
    coachName: row.requester?.full_name ?? "Unknown coach",
    createdAt: row.created_at,
    currentValue: row.arrow.value,
    decisionNote: row.decision_note,
    id: row.id,
    place: placeLabel({
      arrowNo: row.arrow.arrow_no,
      blockNo: row.arrow.end.round.round_no,
      endNo: row.arrow.end.end_no,
    }),
    proposedValue: row.proposed_value,
    reason: row.reason,
    sessionDate: row.session.session_date,
    status: row.status,
  }));

export type CorrectionRequest = ReturnType<typeof toRequests>[number];
