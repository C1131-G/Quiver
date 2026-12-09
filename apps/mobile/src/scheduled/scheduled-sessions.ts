import type { Athlete, Session, SessionTemplate } from "@/db/rows";
import type { NewSession, RoundDraft } from "@/scoring/actions";

/**
 * The template's rounds for one athlete; an empty distance or face is theirs.
 * The plan's number of sessions repeats the whole set of rounds in order.
 */
export const roundsFor = (
  template: SessionTemplate,
  athlete: Athlete
): RoundDraft[] =>
  Array.from({ length: template.session_count ?? 1 }).flatMap(() =>
    template.rounds.map((round) => ({
      arrowsPerEnd: round.arrows_per_end,
      distanceId: round.distance_id ?? athlete.distance_id,
      plannedEnds: round.planned_ends,
      targetFaceId: round.target_face_id ?? athlete.target_face_id,
    }))
  );

/** One new session per athlete, as the admin planned it. */
export const sessionsFromTemplate = (
  template: SessionTemplate,
  athletes: readonly Athlete[],
  scorerId: string
): NewSession[] =>
  athletes.map((athlete) => ({
    athlete,
    rounds: roundsFor(template, athlete),
    scorerId,
    sessionDate: template.session_date,
    sessionType: template.session_type,
    templateId: template.id,
    title: template.title,
    venue: template.venue,
  }));

/**
 * Athletes this phone already has a session for from the template. A
 * cancelled one does not count, so the athlete can start again.
 */
export const startedAthletes = (
  sessions: readonly (Pick<Session, "athlete_id" | "status"> & {
    template_id?: string | null | undefined;
  })[],
  templateId: string
) =>
  new Set(
    sessions.flatMap((session) =>
      session.template_id === templateId && session.status !== "cancelled"
        ? [session.athlete_id]
        : []
    )
  );

export type TemplateStatus = "in_progress" | "not_started" | "submitted";

export const STATUS_LABELS = {
  in_progress: "In progress",
  not_started: "Not started",
  submitted: "Submitted",
} as const satisfies Record<TemplateStatus, string>;

/** "6 × 6 + 10 × 3": ends by arrows for each round of the plan. */
export const roundsLabel = (template: Pick<SessionTemplate, "rounds">) =>
  template.rounds
    .map((round) => `${round.planned_ends} × ${round.arrows_per_end}`)
    .join(" + ");

/**
 * "70 m + 50 m": the distances the admin set, each once and in round order.
 * Rounds left at the athlete's own distance name none (coach spec §8.2).
 */
export const distanceLabel = (
  template: Pick<SessionTemplate, "rounds">,
  distances: readonly { id: number; meters: number }[]
) => {
  const meters = template.rounds.flatMap((round) => {
    const found = distances.find((row) => row.id === round.distance_id);
    return found ? [`${found.meters} m`] : [];
  });
  return [...new Set(meters)].join(" + ");
};

/** "07:30 FN", or nothing when the admin set no time. */
export const timeLabel = (
  template: Pick<SessionTemplate, "start_time" | "time_of_day">
) =>
  template.start_time
    ? [template.start_time.slice(0, 5), template.time_of_day]
        .filter(Boolean)
        .join(" ")
    : "";

// A withdrawn athlete needs no further scoring, so it finishes their part.
const FINISHED = new Set(["completed", "withdrawn"]);

/**
 * Not started until an athlete has a live session; submitted once every
 * planned athlete's session is finished. Cancelled sessions count for nothing.
 */
export const templateStatus = (
  template: Pick<SessionTemplate, "athlete_ids">,
  sessions: readonly { athlete_id: string; status: string }[]
): TemplateStatus => {
  const live = sessions.filter((session) => session.status !== "cancelled");
  if (live.length === 0) {
    return "not_started";
  }
  const finished = new Set(
    live.flatMap((session) =>
      FINISHED.has(session.status) ? [session.athlete_id] : []
    )
  );
  return template.athlete_ids.every((id) => finished.has(id))
    ? "submitted"
    : "in_progress";
};

export interface TemplateCard {
  status: TemplateStatus;
  template: SessionTemplate;
}

/**
 * Submitted plans are completed. The rest are today's, or upcoming when
 * dated later; an unfinished plan from an earlier day stays under Today
 * because it still needs scoring.
 */
export const groupTemplates = (
  templates: readonly SessionTemplate[],
  sessions: readonly {
    athlete_id: string;
    status: string;
    template_id?: string | null | undefined;
  }[],
  todayDate: string
) => {
  const groups: Record<"completed" | "today" | "upcoming", TemplateCard[]> = {
    completed: [],
    today: [],
    upcoming: [],
  };
  const ordered = templates.toSorted(
    (planA, planB) =>
      planA.session_date.localeCompare(planB.session_date) ||
      planA.title.localeCompare(planB.title)
  );
  for (const template of ordered) {
    const status = templateStatus(
      template,
      sessions.filter((session) => session.template_id === template.id)
    );
    const card = { status, template };
    if (status === "submitted") {
      groups.completed.push(card);
    } else if (template.session_date > todayDate) {
      groups.upcoming.push(card);
    } else {
      groups.today.push(card);
    }
  }
  return groups;
};
