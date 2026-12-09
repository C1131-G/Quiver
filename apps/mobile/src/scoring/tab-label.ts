import type { Session } from "@/db/rows";

/** Closed sessions keep their tab while on screen, marked as closed. */
const STATUS_MARKS = {
  cancelled: " · Cancelled",
  completed: " ✓",
  in_progress: "",
  withdrawn: " · Withdrawn",
} as const satisfies Record<Session["status"], string>;

/** "Asha · 5A": the athlete and where they shoot (coach spec §8.4). */
export const tabLabel = ({
  athleteName,
  position,
  status,
}: {
  athleteName: string | undefined;
  position: string | undefined;
  status: Session["status"];
}) =>
  `${[athleteName ?? "Unknown athlete", position].filter(Boolean).join(" · ")}${STATUS_MARKS[status]}`;

/** The scoring screen's title: the athlete and their target. */
export const screenTitle = (
  session:
    | { athleteName: string | undefined; position: string | undefined }
    | undefined
) =>
  session?.athleteName
    ? [
        session.athleteName,
        session.position ? `Target ${session.position}` : "",
      ]
        .filter(Boolean)
        .join(" · ")
    : "Scoring";
