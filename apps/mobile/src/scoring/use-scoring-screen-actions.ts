import {
  ImpactFeedbackStyle,
  NotificationFeedbackType,
  impactAsync,
  notificationAsync,
} from "expo-haptics";
import { useCallback } from "react";
import type { Dispatch, SetStateAction } from "react";
import { Alert } from "react-native";
import { toast } from "sonner-native";

import type { ScorerDb } from "@/db/scorer-db";

import {
  clearEnd,
  deleteLastArrow,
  moveArrow,
  scoreArrow,
  undoLastArrow,
} from "./actions";
import type { TargetImpact } from "./target-geometry";
import type { RoundCard } from "./use-scorecard";

const SAVE_FAILED = "Could not save on this phone. Try again.";

/** Local actions for the score entry view, with durable-write failures handled. */
export const useScoringScreenActions = ({
  card,
  db,
  distributionRoundCount,
  editableEndNo,
  sessionId,
  setChosenEndNo,
  setChosenRoundIndex,
  setDistributionOpen,
  targetEndNo,
  targetShot,
}: {
  card: RoundCard | undefined;
  db: ScorerDb;
  distributionRoundCount: number;
  editableEndNo: number | null;
  sessionId: string;
  setChosenEndNo: Dispatch<SetStateAction<number | null>>;
  setChosenRoundIndex: Dispatch<SetStateAction<number | null>>;
  setDistributionOpen: Dispatch<SetStateAction<boolean | undefined>>;
  targetEndNo: number | null;
  targetShot: number;
}) => {
  const handleScore = useCallback(
    async (value: string, impact?: TargetImpact) => {
      if (!card || targetEndNo === null) {
        return;
      }
      const finishesEnd = targetShot + 1 === card.round.arrows_per_end;
      const finishesRound =
        finishesEnd && targetEndNo === card.round.planned_ends;
      try {
        const saved = await scoreArrow(
          db,
          {
            arrowsPerEnd: card.round.arrows_per_end,
            endNo: targetEndNo,
            roundId: card.round.id,
          },
          value,
          impact
        );
        if (!saved) {
          return;
        }
        if (finishesEnd) {
          if (finishesRound && distributionRoundCount + 1 >= 2) {
            setDistributionOpen(true);
          }
          notificationAsync(NotificationFeedbackType.Success);
          setChosenEndNo(null);
          setChosenRoundIndex(null);
        } else {
          impactAsync(ImpactFeedbackStyle.Light);
        }
      } catch {
        toast.error(SAVE_FAILED);
      }
    },
    [
      card,
      db,
      distributionRoundCount,
      setChosenEndNo,
      setChosenRoundIndex,
      setDistributionOpen,
      targetEndNo,
      targetShot,
    ]
  );

  const handleMoveArrow = useCallback(
    async (arrowId: string, value: string, impact: TargetImpact) => {
      try {
        if (await moveArrow(db, arrowId, value, impact)) {
          impactAsync(ImpactFeedbackStyle.Light);
        }
      } catch {
        toast.error(SAVE_FAILED);
      }
    },
    [db]
  );

  const handleDeleteArrow = useCallback(async () => {
    if (!card || editableEndNo === null) {
      return;
    }
    try {
      await deleteLastArrow(db, {
        endNo: editableEndNo,
        roundId: card.round.id,
      });
      impactAsync(ImpactFeedbackStyle.Medium);
    } catch {
      toast.error(SAVE_FAILED);
    }
  }, [card, db, editableEndNo]);

  const handleUndo = useCallback(async () => {
    try {
      if (await undoLastArrow(db, sessionId)) {
        impactAsync(ImpactFeedbackStyle.Medium);
        setChosenEndNo(null);
        setChosenRoundIndex(null);
      }
    } catch {
      toast.error(SAVE_FAILED);
    }
  }, [db, sessionId, setChosenEndNo, setChosenRoundIndex]);

  const confirmClearEnd = useCallback(() => {
    if (!card || editableEndNo === null) {
      return;
    }
    const ref = { endNo: editableEndNo, roundId: card.round.id };
    Alert.alert(
      `Clear end ${editableEndNo}?`,
      "Every arrow in this end is removed so it can be scored again.",
      [
        { style: "cancel", text: "Keep" },
        {
          onPress: async () => {
            try {
              await clearEnd(db, ref);
              setChosenEndNo(editableEndNo);
            } catch {
              toast.error(SAVE_FAILED);
            }
          },
          style: "destructive",
          text: "Clear end",
        },
      ]
    );
  }, [card, db, editableEndNo, setChosenEndNo]);

  return {
    confirmClearEnd,
    handleDeleteArrow,
    handleMoveArrow,
    handleScore,
    handleUndo,
  };
};
