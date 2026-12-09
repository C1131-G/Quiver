import { Stack } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { StyledSafeAreaView } from "@/components/styled";
import { Text } from "@/components/ui/text";
import { useScorerDb } from "@/db/scorer-db-context";
import { SyncIssueNotice, SyncStatusLine } from "@/sync/sync-status";
import { usePendingSync } from "@/sync/use-sync-status";

import { CorrectionRequestButton } from "./correction-request-sheet";
import { DistributionPanel } from "./distribution-panel";
import { EntryArea } from "./entry-area";
import { gateForScreen } from "./entry-gate";
import { PromptRow } from "./prompt-row";
import { EntryModePicker, RoundSubmitBar } from "./round-submit-bar";
import { ScorecardSummary } from "./scorecard-summary";
import {
  currentRoundIndex,
  distributionVisibility,
  endsFor,
  distributionFor,
  marksForCard,
  promptFor,
} from "./scoring-screen-helpers";
import type { SessionTab } from "./session-tabs";
import { SessionTabs } from "./session-tabs";
import { screenTitle } from "./tab-label";
import { useEntryModeOfSession } from "./use-entry-mode";
import { arrowProgress, useScorecard } from "./use-scorecard";
import { useScoringScreenActions } from "./use-scoring-screen-actions";

/** The admin's name for the session, under the athlete tabs (§8.4). */
const SessionName = ({ title }: { title: string | null | undefined }) =>
  title ? (
    <Text numberOfLines={1} variant="muted">
      {title}
    </Text>
  ) : null;

const NoRounds = ({
  athleteTabs,
  title,
}: {
  athleteTabs: React.ReactNode;
  title: string;
}) => (
  <StyledSafeAreaView className="bg-background flex-1">
    <Stack.Screen options={{ title }} />
    {athleteTabs}
    <View className="p-6">
      <Text variant="muted">This session has no rounds.</Text>
    </View>
  </StyledSafeAreaView>
);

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
  const { cards, session } = useScorecard(sessionId);
  const syncIssue = usePendingSync().issuesBySession.get(sessionId);
  // null follows the scoring: the round and end still to be shot.
  const [chosenRoundIndex, setChosenRoundIndex] = useState<number | null>(null);
  const [chosenEndNo, setChosenEndNo] = useState<number | null>(null);
  const [distributionOpen, setDistributionOpen] = useState<boolean>();

  const { allowed, mode } = useEntryModeOfSession(sessionId);
  const roundIndex = chosenRoundIndex ?? currentRoundIndex(cards, mode);
  const card = cards[roundIndex];
  const distribution = distributionFor(cards);
  const title = screenTitle(session);
  const { editableEndNo, targetEndNo, targetShot } = endsFor(
    card,
    chosenEndNo,
    mode
  );
  const actions = useScoringScreenActions({
    card,
    db,
    distributionRoundCount: distribution.scoredRounds,
    editableEndNo,
    sessionId,
    setChosenEndNo,
    setChosenRoundIndex,
    setDistributionOpen,
    targetEndNo,
    targetShot,
  });
  const athleteTabs =
    tabs.length > 1 ? (
      <SessionTabs activeId={sessionId} onSelect={onSelectTab} tabs={tabs} />
    ) : null;

  if (!card) {
    return <NoRounds athleteTabs={athleteTabs} title={title} />;
  }

  const targetFull = targetShot >= card.round.arrows_per_end;
  const readOnly = session?.status !== "in_progress";
  const { canScore, canSubmitSession, gate, submitAction } = gateForScreen({
    cards,
    mode,
    readOnly,
    roundIndex,
    targetEndNo,
    targetFull,
  });

  const selectRound = (index: number) => {
    setChosenRoundIndex(index);
    setChosenEndNo(null);
  };

  // Tapping the end already chosen goes back to following the scoring.
  const selectEnd = (endNo: number) => {
    setChosenEndNo((current) => (current === endNo ? null : endNo));
  };

  const {
    confirmClearEnd,
    handleDeleteArrow,
    handleMoveArrow,
    handleScore,
    handleUndo,
  } = actions;

  const prompt = promptFor({
    arrowsPerEnd: card.round.arrows_per_end,
    gate,
    status: session?.status,
    targetEndNo,
    targetShot,
  });
  const { canShowDistribution, showDistribution } = distributionVisibility(
    session?.status,
    distribution.scoredRounds,
    distributionOpen
  );

  const closeProps = {
    cards,
    mode,
    onDiscarded,
    sendBlocked: syncIssue !== undefined,
    sessionId,
  };
  const targetMarks = marksForCard(card);

  return (
    <StyledSafeAreaView className="bg-background flex-1" edges={["bottom"]}>
      <Stack.Screen options={{ title }} />
      {athleteTabs}
      <View className="flex-1 gap-2 p-3">
        <SessionName title={session?.title} />
        {syncIssue ? <SyncIssueNotice issue={syncIssue} /> : null}
        <ScorecardSummary
          cards={cards}
          onSelectEnd={selectEnd}
          onSelectRound={selectRound}
          roundIndex={roundIndex}
          targetEndNo={targetEndNo}
        />
        <PromptRow
          canScore={canScore}
          close={closeProps}
          prompt={prompt}
          readOnly={readOnly}
        />
        {canShowDistribution ? (
          <DistributionPanel
            distribution={distribution}
            onToggle={() => setDistributionOpen((open) => !open)}
            open={showDistribution}
          />
        ) : null}
        {session?.status === "completed" ? (
          <CorrectionRequestButton cards={cards} sessionId={sessionId} />
        ) : null}
        <SyncStatusLine />
        {readOnly || mode !== undefined ? null : (
          <EntryModePicker allowed={allowed} sessionId={sessionId} />
        )}
        {submitAction && targetEndNo !== null ? (
          <RoundSubmitBar
            action={submitAction}
            endRef={{ endNo: targetEndNo, roundId: card.round.id }}
          />
        ) : null}
        {readOnly || mode === undefined ? null : (
          <EntryArea
            allShot={canSubmitSession}
            arrowsPerEnd={card.round.arrows_per_end}
            canScore={canScore}
            close={closeProps}
            currentEndNo={targetEndNo ?? 1}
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
            onMove={handleMoveArrow}
            onScore={handleScore}
            shot={targetShot}
            targetMarks={targetMarks}
          />
        )}
      </View>
    </StyledSafeAreaView>
  );
};
