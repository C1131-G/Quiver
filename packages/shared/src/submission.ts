/**
 * When a coach may submit a round or a session (coach specification §7, §12).
 * Pure rules: the screens only ask these, and the database enforces the
 * same limits on what is stored.
 */

export type EntryMode = "round_wise" | "session_wise";

/** What a plan allows: one mode, or whichever the coach picks. */
export type AllowedMode = EntryMode | "coach_chooses";

/** One planned round (an `end`) with how far it has got. */
export interface EndProgress {
  arrows: number;
  arrowsPerEnd: number;
  submitted: boolean;
}

/** A round is submitted with exactly its configured arrows, once. */
export const canSubmitEnd = (end: EndProgress) =>
  !end.submitted && end.arrows === end.arrowsPerEnd;

/**
 * Round-wise entry keeps the order: a round opens once the one before it is
 * submitted. Session-wise entry may start any round.
 */
export const canStartEnd = (
  mode: EntryMode,
  ends: readonly EndProgress[],
  index: number
) => {
  if (mode === "session_wise" || index === 0) {
    return true;
  }
  return ends[index - 1]?.submitted === true;
};

/** Arrows still to enter, counting rounds not started yet. */
export const missingArrows = (ends: readonly EndProgress[]) =>
  ends.reduce(
    (sum, end) => sum + Math.max(end.arrowsPerEnd - end.arrows, 0),
    0
  );

/**
 * A session is submitted when nothing is missing, and in round-wise entry
 * when every round was submitted too. A withdrawn athlete has nothing to
 * submit.
 */
export const canSubmitSession = ({
  ends,
  mode,
  withdrawn = false,
}: {
  ends: readonly EndProgress[];
  mode: EntryMode;
  withdrawn?: boolean;
}) => {
  if (withdrawn) {
    return true;
  }
  if (missingArrows(ends) > 0) {
    return false;
  }
  return mode === "session_wise" || ends.every((end) => end.submitted);
};

export const availableModes = (allowed: AllowedMode): EntryMode[] =>
  allowed === "coach_chooses" ? ["round_wise", "session_wise"] : [allowed];

/** The mode a session uses: the plan's if it fixes one, else the coach's pick. */
export const modeForSession = (
  allowed?: AllowedMode,
  picked?: EntryMode
): EntryMode | undefined =>
  allowed === "round_wise" || allowed === "session_wise" ? allowed : picked;

/** The mode cannot change once the first arrow is entered. */
export const entryModeLocked = (arrowCount: number) => arrowCount > 0;

export const isEntryMode = (value: unknown): value is EntryMode =>
  value === "round_wise" || value === "session_wise";
