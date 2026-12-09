import { isScoreOnFace } from "./arrows";

export const CORRECTION_REASON_MAX = 500;

export type CorrectionRequestRead =
  | { ok: true; request: { proposedValue: string; reason: string } }
  | { error: string; ok: false };

/** Checks what a coach typed before a correction request is sent (§10). */
export const readCorrectionRequest = ({
  currentValue,
  lowestScore,
  proposedValue,
  reason,
}: {
  currentValue: string;
  lowestScore: number;
  proposedValue: string;
  reason: string;
}): CorrectionRequestRead => {
  const trimmed = reason.trim();
  if (trimmed === "") {
    return { error: "Say why the score should change.", ok: false };
  }
  if (trimmed.length > CORRECTION_REASON_MAX) {
    return {
      error: `Keep the reason within ${CORRECTION_REASON_MAX} characters.`,
      ok: false,
    };
  }
  if (proposedValue === currentValue) {
    return { error: "Choose a different score.", ok: false };
  }
  if (!isScoreOnFace(proposedValue, lowestScore)) {
    return { error: "That score is not on this target face.", ok: false };
  }
  return { ok: true, request: { proposedValue, reason: trimmed } };
};
