import { Stack } from "expo-router";
import { useState } from "react";
import { Pressable, useWindowDimensions, View } from "react-native";

import { ScoreDistribution } from "@/analytics/score-distribution";
import { StyledSafeAreaView } from "@/components/styled";
import { Text } from "@/components/ui/text";
import { useScorerDb } from "@/db/scorer-db-context";
import { SyncIssueNotice, SyncStatusLine } from "@/sync/sync-status";
import { usePendingSync } from "@/sync/use-sync-status";

import { SessionMenuButton } from "./close-session-buttons";
import { EntryArea } from "./entry-area";
import { EntryModeToggle, useEntryMode } from "./entry-mode-toggle";
import { ScorecardSummary } from "./scorecard-summary";
import {
  currentRoundIndex,
  distributionFor,
  editableEndOf,
  marksForCard,
  promptFor,
  targetEndOf,
} from "./scoring-screen-helpers";
import type { SessionTab } from "./session-tabs";
import { SessionTabs } from "./session-tabs";
import { arrowProgress, useScorecard } from "./use-scorecard";
import { useScoringScreenActions } from "./use-scoring-screen-actions";

export const ScoringScreen = ({
  onDiscarded,
  onSelectTab,
  sessionId,
  tabs,
}: {
  /** Called once the session on screen was deleted from the phone. */
  onDiscarded: () => void;
  onSelectTab: (sessionId: string) => void;
  sessionId: string;
  tabs: readonly SessionTab[];
}) => {
  const { db } = useScorerDb();
  const { height } = useWindowDimensions();
  const { cards, session } = useScorecard(sessionId);
  const entryMode = useEntryMode();
  const syncIssue = usePendingSync().issuesBySession.get(sessionId);
  // null follows the scoring: the round and end still to be shot.
  const [chosenRoundIndex, setChosenRoundIndex] = useState<number | null>(null);
  const [chosenEndNo, setChosenEndNo] = useState<number | null>(null);
  const [targetExpanded, setTargetExpanded] = useState(false);
  const [distributionOpen, setDistributionOpen] = useState<boolean>();

  const roundIndex = chosenRoundIndex ?? currentRoundIndex(cards);
  const card = cards[roundIndex];
  const distribution = distributionFor(cards);
  const title = session?.athleteName ?? "Scoring";
  const targetEndNo = card ? targetEndOf(card, chosenEndNo) : null;
  const editableEndNo = card ? editableEndOf(card, chosenEndNo) : null;
  const targetShot =
    card && targetEndNo !== null
      ? (card.ends.get(targetEndNo)?.arrows.length ?? 0)
      : 0;
  const actions = useScoringScreenActions({
    card,
    db,
    distributionRoundCount: distribution.scoredRounds,
    editableEndNo,
    sessionId,
    setChosenEndNo,
    setChosenRoundIndex,
    setDistributionOpen,
    setTargetExpanded,
    targetEndNo,
    targetShot,
  });
  const athleteTabs =
    tabs.length > 1 ? (
      <SessionTabs activeId={sessionId} onSelect={onSelectTab} tabs={tabs} />
    ) : null;

  if (!card) {
    return (
      <StyledSafeAreaView className="bg-background flex-1">
        <Stack.Screen options={{ title }} />
        {athleteTabs}
        <View className="p-6">
          <Text variant="muted">This session has no rounds.</Text>
        </View>
      </StyledSafeAreaView>
    );
  }

  const targetFull = targetShot >= card.round.arrows_per_end;
  const readOnly = session?.status !== "in_progress";

  const selectRound = (index: number) => {
    setChosenRoundIndex(index);
    setChosenEndNo(null);
  };

  // Tapping the end already chosen goes back to following the scoring.
  const selectEnd = (endNo: number) => {
    setChosenEndNo((current) => (current === endNo ? null : endNo));
  };

  const { confirmClearEnd, handleDeleteArrow, handleScore, handleUndo } =
    actions;

  const prompt = promptFor({
    arrowsPerEnd: card.round.arrows_per_end,
    status: session?.status,
    targetEndNo,
    targetShot,
  });
  const showExpandedTarget = targetExpanded && entryMode === "target";
  const canShowDistribution =
    session?.status !== "cancelled" && distribution.scoredRounds >= 2;
  const showDistribution = distributionOpen ?? canShowDistribution;

  const closeProps = {
    cards,
    onDiscarded,
    sendBlocked: syncIssue !== undefined,
    sessionId,
  };
  const canScore = !readOnly && targetEndNo !== null && !targetFull;
  const targetMarks = marksForCard(card);

  return (
    <StyledSafeAreaView className="bg-background flex-1" edges={["bottom"]}>
      <Stack.Screen options={{ title }} />
      {athleteTabs}
      <View className="flex-1 gap-2 p-3">
        {syncIssue ? <SyncIssueNotice issue={syncIssue} /> : null}
        <ScorecardSummary
          athleteTabs={tabs.length > 1}
          cards={cards}
          expanded={showExpandedTarget}
          height={height}
          onSelectEnd={selectEnd}
          onSelectRound={selectRound}
          roundIndex={roundIndex}
          targetEndNo={targetEndNo}
        />
        <View className="min-h-9 flex-row items-center justify-between gap-2">
          <Text
            aria-live="polite"
            className="flex-1"
            numberOfLines={2}
            variant="small"
          >
            {prompt}
          </Text>
          {canScore ? <EntryModeToggle /> : null}
          {readOnly ? null : <SessionMenuButton {...closeProps} />}
        </View>
        {canShowDistribution && !showExpandedTarget ? (
          <View className="border-border gap-2 border p-2">
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: showDistribution }}
              className="min-h-11 justify-center"
              onPress={() => setDistributionOpen((open) => !open)}
            >
              <Text variant="small">
                {showDistribution ? "Hide" : "View"} score distribution
              </Text>
            </Pressable>
            {showDistribution ? (
              <ScoreDistribution
                scoredRounds={distribution.scoredRounds}
                shot={distribution.shot}
                values={distribution.values}
              />
            ) : null}
          </View>
        ) : null}
        <SyncStatusLine />
        {readOnly ? null : (
          <EntryArea
            allShot={cards.every((round) => round.nextEndNo === null)}
            canScore={canScore}
            close={closeProps}
            edit={{
              canEditEnd: editableEndNo !== null,
              canUndo: arrowProgress(cards).shot > 0,
              onClearEnd: confirmClearEnd,
              onDeleteArrow: handleDeleteArrow,
              onUndo: handleUndo,
            }}
            lowestScore={card.lowestScore}
            faceDiameterCm={card.faceDiameterCm}
            faceName={card.faceName}
            targetMarks={targetMarks}
            targetExpanded={showExpandedTarget}
            onToggleTargetExpanded={() =>
              setTargetExpanded((expanded) => !expanded)
            }
            onScore={handleScore}
          />
        )}
      </View>
    </StyledSafeAreaView>
  );
};
