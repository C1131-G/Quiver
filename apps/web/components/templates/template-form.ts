import { z } from "zod";

import type {
  TemplateInput,
  TemplateRow,
  TemplateSetup,
} from "./use-templates";

/** The select value for "use each athlete's own distance or face". */
export const ATHLETE_OWN = "own";

/** Limits the database enforces on a round. */
export const ROUND_LIMITS = {
  arrowsPerEnd: { max: 6, min: 1 },
  plannedEnds: { max: 36, min: 1 },
  rounds: { max: 6, min: 1 },
} as const;

export interface RoundDraft {
  arrowsPerEnd: number;
  /** A distance id, or ATHLETE_OWN. */
  distanceId: string;
  /** Stays with the round while others are added or removed. */
  key: string;
  plannedEnds: number;
  /** A target face id, or ATHLETE_OWN. */
  targetFaceId: string;
}

export interface TemplateDraft {
  arrowOrder: TemplateSetup["arrow_order"];
  athleteIds: string[];
  coachIds: string[];
  /** A bow type (event) id, or ATHLETE_OWN. */
  eventId: string;
  positions: Record<string, string>;
  publish: boolean;
  rounds: RoundDraft[];
  sessionCount: number;
  sessionDate: string;
  sessionType: TemplateInput["sessionType"];
  /** HH:MM, or empty when the time is not set. */
  startTime: string;
  submissionMode: TemplateSetup["submission_mode"];
  title: string;
  venue: TemplateInput["venue"];
}

export const newRound = (from?: RoundDraft): RoundDraft => ({
  arrowsPerEnd: from?.arrowsPerEnd ?? 6,
  distanceId: from?.distanceId ?? ATHLETE_OWN,
  key: crypto.randomUUID(),
  plannedEnds: from?.plannedEnds ?? 6,
  targetFaceId: from?.targetFaceId ?? ATHLETE_OWN,
});

const fromLookup = (id: number | null) =>
  id === null ? ATHLETE_OWN : String(id);

/** The form's starting values: the plan being edited, or a blank one. */
export const draftOf = (
  template: TemplateRow | null,
  today: string
): TemplateDraft =>
  template
    ? {
        arrowOrder: template.arrow_order,
        athleteIds: template.athletes.map((row) => row.athlete_id),
        coachIds: template.coaches.map((row) => row.coach_id),
        eventId: fromLookup(template.event_id),
        positions: Object.fromEntries(
          template.athletes.flatMap((row) =>
            row.target_position ? [[row.athlete_id, row.target_position]] : []
          )
        ),
        publish: template.published_at !== null,
        rounds: template.rounds.map((round) => ({
          arrowsPerEnd: round.arrows_per_end,
          distanceId: fromLookup(round.distance_id),
          key: crypto.randomUUID(),
          plannedEnds: round.planned_ends,
          targetFaceId: fromLookup(round.target_face_id),
        })),
        sessionCount: template.session_count,
        sessionDate: template.session_date,
        sessionType: template.session_type,
        startTime: template.start_time?.slice(0, 5) ?? "",
        submissionMode: template.submission_mode,
        title: template.title,
        venue: template.venue,
      }
    : {
        arrowOrder: "sorted",
        athleteIds: [],
        coachIds: [],
        eventId: ATHLETE_OWN,
        positions: {},
        publish: false,
        rounds: [newRound()],
        sessionCount: 1,
        sessionDate: today,
        sessionType: "training",
        startTime: "",
        submissionMode: "coach_chooses",
        title: "",
        venue: "outdoor",
      };

const lookupOrOwn = z
  .string()
  .transform((value) => (value === ATHLETE_OWN ? null : Number(value)))
  .pipe(z.number().int().positive().nullable());

const POSITION_PATTERN = /^\d{1,3}[A-D]$/u;
const START_TIME_PATTERN = /^(?:[01]\d|2[0-3]):[0-5]\d$/u;

const templateSchema = z.object({
  arrowOrder: z.enum(["sorted", "as_entered"]),
  athleteIds: z.array(z.uuid()).min(1, "Choose at least one athlete."),
  coachIds: z.array(z.uuid()),
  eventId: lookupOrOwn,
  positions: z.record(
    z.string(),
    z
      .string()
      .trim()
      .toUpperCase()
      .refine(
        (value) => value === "" || POSITION_PATTERN.test(value),
        "A target position is a number then A to D, like 5A."
      )
  ),
  publish: z.boolean(),
  rounds: z
    .array(
      z.object({
        arrowsPerEnd: z
          .number()
          .int()
          .min(ROUND_LIMITS.arrowsPerEnd.min)
          .max(ROUND_LIMITS.arrowsPerEnd.max),
        distanceId: lookupOrOwn,
        plannedEnds: z
          .number()
          .int()
          .min(ROUND_LIMITS.plannedEnds.min)
          .max(ROUND_LIMITS.plannedEnds.max),
        targetFaceId: lookupOrOwn,
      })
    )
    .min(ROUND_LIMITS.rounds.min, "Add at least one round.")
    .max(ROUND_LIMITS.rounds.max),
  sessionCount: z.number().int().min(1, "A plan has at least one session."),
  sessionDate: z.iso.date("Choose a date."),
  sessionType: z.enum(["training", "competition"]),
  startTime: z
    .string()
    .refine(
      (value) => value === "" || START_TIME_PATTERN.test(value),
      "Enter the start time as HH:MM."
    ),
  submissionMode: z.enum(["round_wise", "session_wise", "coach_chooses"]),
  title: z
    .string()
    .trim()
    .min(1, "Title is required.")
    .max(120, "Title is at most 120 characters."),
  venue: z.enum(["indoor", "outdoor"]),
});

export type TemplateFormResult =
  | { input: TemplateInput; ok: true }
  | { error: string; ok: false };

/** Checks the form and turns it into what the database takes. */
export const readTemplateDraft = (draft: TemplateDraft): TemplateFormResult => {
  const parsed = templateSchema.safeParse(draft);
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Check the form.",
      ok: false,
    };
  }
  const {
    arrowOrder,
    eventId,
    positions,
    publish,
    rounds,
    sessionCount,
    startTime,
    submissionMode,
    ...rest
  } = parsed.data;
  const planned = new Set(rest.athleteIds);
  return {
    input: {
      ...rest,
      positions: Object.fromEntries(
        Object.entries(positions).filter(
          ([athleteId, position]) => position !== "" && planned.has(athleteId)
        )
      ),
      rounds: rounds.map((round) => ({
        arrows_per_end: round.arrowsPerEnd,
        distance_id: round.distanceId,
        planned_ends: round.plannedEnds,
        target_face_id: round.targetFaceId,
      })),
      setup: {
        arrow_order: arrowOrder,
        event_id: eventId,
        publish,
        session_count: sessionCount,
        start_time: startTime === "" ? null : startTime,
        submission_mode: submissionMode,
      },
    },
    ok: true,
  };
};
