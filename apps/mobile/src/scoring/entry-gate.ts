import type { EndProgress, EntryMode } from "@workspace/shared/submission";
import { canStartEnd, canSubmitSession } from "@workspace/shared/submission";

/** The part of a round card the gate reads. */
export interface GateCard {
  ends: ReadonlyMap<
    number,
    {
      arrows: readonly unknown[];
      end: { submitted_at?: string | null | undefined };
    }
  >;
  round: { arrows_per_end: number; planned_ends: number };
}

const progressOfEnd = (card: GateCard, endNo: number): EndProgress => {
  const entry = card.ends.get(endNo);
  return {
    arrows: entry?.arrows.length ?? 0,
    arrowsPerEnd: card.round.arrows_per_end,
    submitted: Boolean(entry?.end.submitted_at),
  };
};

const endNumbers = (card: GateCard) =>
  Array.from({ length: card.round.planned_ends }, (_, index) => index + 1);

/** Every planned end of the session in shooting order, started or not. */
export const endProgressOf = (cards: readonly GateCard[]): EndProgress[] =>
  cards.flatMap((card) =>
    endNumbers(card).map((endNo) => progressOfEnd(card, endNo))
  );

/**
 * The end the coach shoots next in this round. Round-wise stays on an end
 * until it is submitted, even when full; session-wise moves on as soon as
 * an end has all its arrows.
 */
export const firstOpenEndNo = (mode: EntryMode, card: GateCard) => {
  const open = endNumbers(card).find((endNo) => {
    const progress = progressOfEnd(card, endNo);
    return mode === "round_wise"
      ? !progress.submitted
      : progress.arrows < progress.arrowsPerEnd;
  });
  return open ?? null;
};

export type EndGate = "blocked" | "open" | "submitted";

/** Whether an end takes arrows now, is locked behind an earlier one, or is submitted. */
export const gateEnd = (
  mode: EntryMode,
  cards: readonly GateCard[],
  roundIndex: number,
  endNo: number
): EndGate => {
  if (mode === "session_wise") {
    return "open";
  }
  const card = cards[roundIndex];
  if (!card) {
    return "blocked";
  }
  if (progressOfEnd(card, endNo).submitted) {
    return "submitted";
  }
  const before = cards
    .slice(0, roundIndex)
    .reduce((sum, earlier) => sum + earlier.round.planned_ends, 0);
  return canStartEnd(mode, endProgressOf(cards), before + endNo - 1)
    ? "open"
    : "blocked";
};

export const sessionCanBeSubmitted = (
  mode: EntryMode,
  cards: readonly GateCard[],
  withdrawn = false
) => canSubmitSession({ ends: endProgressOf(cards), mode, withdrawn });

/**
 * The button under the scorecard in round-wise entry: submit a full end, or
 * reopen a submitted one. Nothing when the end is still being shot or locked.
 */
export const roundButtonFor = ({
  gate,
  mode,
  readOnly,
  targetFull,
}: {
  gate: EndGate;
  mode: EntryMode | undefined;
  readOnly: boolean;
  targetFull: boolean;
}) => {
  if (readOnly || mode !== "round_wise") {
    return;
  }
  if (gate === "submitted") {
    return "reopen" as const;
  }
  return gate === "open" && targetFull ? ("submit" as const) : undefined;
};

/** Everything the scoring screen asks the gate about the end on screen. */
export const gateForScreen = ({
  cards,
  mode,
  readOnly,
  roundIndex,
  targetEndNo,
  targetFull,
}: {
  cards: readonly GateCard[];
  mode: EntryMode | undefined;
  readOnly: boolean;
  roundIndex: number;
  targetEndNo: number | null;
  targetFull: boolean;
}) => {
  const gate: EndGate =
    mode && targetEndNo !== null
      ? gateEnd(mode, cards, roundIndex, targetEndNo)
      : "open";
  return {
    canScore:
      !readOnly && targetEndNo !== null && !targetFull && gate === "open",
    canSubmitSession: mode !== undefined && sessionCanBeSubmitted(mode, cards),
    gate,
    submitAction: roundButtonFor({ gate, mode, readOnly, targetFull }),
  };
};
