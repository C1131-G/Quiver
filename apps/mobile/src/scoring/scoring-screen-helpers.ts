import type { EntryMode } from "@workspace/shared/submission";

import type { Session } from "@/db/rows";

import type { EndGate } from "./entry-gate";
import { firstOpenEndNo } from "./entry-gate";
import { canRenderImpactMark } from "./target-geometry";
import type { StoredTargetImpact } from "./target-geometry";
import type { RoundCard } from "./use-scorecard";

export interface ScoreDistributionData {
  scoredRounds: number;
  shot: number;
  values: Map<string, number>;
}

export const distributionFor = (
  cards: readonly RoundCard[]
): ScoreDistributionData => {
  const values = new Map<string, number>();
  let shot = 0;
  let scoredRounds = 0;
  for (const card of cards) {
    if (
      card.score.shot >=
      card.round.planned_ends * card.round.arrows_per_end
    ) {
      scoredRounds += 1;
    }
    for (const { arrows } of card.ends.values()) {
      for (const arrow of arrows) {
        shot += 1;
        values.set(arrow.value, (values.get(arrow.value) ?? 0) + 1);
      }
    }
  }
  return { scoredRounds, shot, values };
};

export const marksForCard = (card: RoundCard): StoredTargetImpact[] => {
  const marks: StoredTargetImpact[] = [];
  for (const [endNo, { arrows }] of card.ends) {
    for (const arrow of arrows) {
      if (
        arrow.target_x === null ||
        arrow.target_x === undefined ||
        arrow.target_y === null ||
        arrow.target_y === undefined ||
        !canRenderImpactMark(card.faceName, arrow.target_layout_version)
      ) {
        continue;
      }
      marks.push({
        arrowNo: arrow.arrow_no,
        diameterMm: arrow.arrow_diameter_mm,
        endNo,
        id: arrow.id,
        layoutVersion: arrow.target_layout_version,
        x: arrow.target_x,
        y: arrow.target_y,
      });
    }
  }
  return marks;
};

/** The end the keypad writes to: the one chosen, else the next with room. */
export const targetEndOf = (
  card: RoundCard,
  chosenEndNo: number | null,
  openEndNo: number | null = card.nextEndNo
) => chosenEndNo ?? openEndNo;

/**
 * The end "Delete arrow" and "Clear end" act on: the chosen end, else the
 * end being shot, else the last end with arrows (just finished).
 */
export const editableEndOf = (
  card: RoundCard,
  chosenEndNo: number | null,
  openEndNo: number | null = card.nextEndNo
) => {
  const target = targetEndOf(card, chosenEndNo, openEndNo);
  if (target !== null && (card.ends.get(target)?.arrows.length ?? 0) > 0) {
    return target;
  }
  if (chosenEndNo !== null) {
    return null;
  }
  let lastShotEnd: number | null = null;
  for (const { arrows, end } of card.ends.values()) {
    if (arrows.length > 0 && end.end_no > (lastShotEnd ?? 0)) {
      lastShotEnd = end.end_no;
    }
  }
  return lastShotEnd;
};

/** What the scorer is asked for next, or why nothing can be scored. */
export const promptFor = ({
  arrowsPerEnd,
  gate = "open",
  status,
  targetEndNo,
  targetShot,
}: {
  arrowsPerEnd: number;
  gate?: EndGate;
  status: Session["status"] | undefined;
  targetEndNo: number | null;
  targetShot: number;
}) => {
  if (status === "cancelled") {
    return "This session was cancelled.";
  }
  if (status === "withdrawn") {
    return "This athlete was withdrawn.";
  }
  if (status !== "in_progress") {
    return "This session is submitted. Only an admin can change it now.";
  }
  if (targetEndNo === null) {
    return "Round complete.";
  }
  if (gate === "submitted") {
    return `Round ${targetEndNo} is submitted. Reopen it to change it.`;
  }
  if (gate === "blocked") {
    return `Submit the rounds before ${targetEndNo} first.`;
  }
  if (targetShot >= arrowsPerEnd) {
    return `End ${targetEndNo} is full. Delete an arrow to change it.`;
  }
  return `End ${targetEndNo}: arrow ${targetShot + 1} of ${arrowsPerEnd}`;
};

/** First round with an end left to shoot; the last round once all are done. */
export const currentRoundIndex = (cards: RoundCard[], mode?: EntryMode) => {
  const open = cards.findIndex((card) =>
    mode ? firstOpenEndNo(mode, card) !== null : card.nextEndNo !== null
  );
  return open === -1 ? Math.max(cards.length - 1, 0) : open;
};

/** The ends the entry area points at, and how many arrows the target end holds. */
export const endsFor = (
  card: RoundCard | undefined,
  chosenEndNo: number | null,
  mode?: EntryMode
) => {
  if (!card) {
    return { editableEndNo: null, targetEndNo: null, targetShot: 0 };
  }
  const openEndNo = mode ? firstOpenEndNo(mode, card) : card.nextEndNo;
  const targetEndNo = targetEndOf(card, chosenEndNo, openEndNo);
  return {
    editableEndNo: editableEndOf(card, chosenEndNo, openEndNo),
    targetEndNo,
    targetShot:
      targetEndNo === null
        ? 0
        : (card.ends.get(targetEndNo)?.arrows.length ?? 0),
  };
};

/** Whether the score distribution can be shown, and whether it is open now. */
export const distributionVisibility = (
  status: Session["status"] | undefined,
  scoredRounds: number,
  chosenOpen: boolean | undefined
) => {
  const canShowDistribution =
    status !== "cancelled" && status !== "withdrawn" && scoredRounds >= 2;
  return {
    canShowDistribution,
    showDistribution: chosenOpen ?? canShowDistribution,
  };
};
