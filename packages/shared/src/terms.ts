/**
 * User-facing words from the coach specification. The database keeps its own
 * names (`scorer` role, `ends`), so these constants are the only place the
 * two vocabularies meet. See docs/adr/0001-coach-spec-terminology.md.
 */
export const COACH_LABEL = "Coach";
export const COACH_LABEL_PLURAL = "Coaches";

/** One set of arrows; stored as an `end`. */
export const ROUND_LABEL = "Round";

/** A scheduled block shared by several athletes. */
export const SESSION_LABEL = "Session";
