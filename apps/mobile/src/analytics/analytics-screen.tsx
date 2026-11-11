import type { LegendListRenderItemProps } from "@legendapp/list/react-native";
import { LegendList } from "@legendapp/list/react-native";
import { memo, useCallback } from "react";
import { View } from "react-native";

import { EmptyState } from "@/components/empty-state";
import { StyledSafeAreaView } from "@/components/styled";
import { Text } from "@/components/ui/text";

import { ScoreDistribution } from "./score-distribution";
import { useAnalytics } from "./use-analytics";
import type { SessionPerformance } from "./use-analytics";

const PerformanceRow = memo(
  // oxlint-disable-next-line prefer-arrow-callback -- named for React DevTools
  function PerformanceRow({ session }: { session: SessionPerformance }) {
    return (
      <View className="border-foreground/10 bg-card gap-3 border p-4">
        <View className="gap-1">
          <Text numberOfLines={1} variant="large">
            {session.athleteName}
          </Text>
          <Text numberOfLines={1} variant="muted">
            {[session.date, session.title].filter(Boolean).join(" · ")}
          </Text>
          <Text variant="small">
            {session.points} points · {session.average.toFixed(1)} average ·{" "}
            {session.shot} arrows
          </Text>
          <Text variant="muted">
            {session.rounds} rounds · {session.scoredRounds} completed
          </Text>
        </View>
        <ScoreDistribution
          scoredRounds={session.scoredRounds}
          shot={session.shot}
          values={session.values}
        />
      </View>
    );
  }
);

const PerformanceHeader = ({
  average,
  points,
  sessions,
  shot,
}: {
  average: number;
  points: number;
  sessions: number;
  shot: number;
}) => (
  <View className="gap-4 pb-2">
    <View className="gap-1">
      <Text variant="title">Performance</Text>
      <Text variant="muted">Completed sessions stored on this phone</Text>
    </View>
    <View className="border-foreground/10 bg-card flex-row border">
      <View className="flex-1 gap-1 p-3">
        <Text variant="stat">Sessions</Text>
        <Text variant="figure">{sessions}</Text>
      </View>
      <View className="bg-foreground/10 w-px" />
      <View className="flex-1 gap-1 p-3">
        <Text variant="stat">Points</Text>
        <Text variant="figure">{points}</Text>
      </View>
      <View className="bg-foreground/10 w-px" />
      <View className="flex-1 gap-1 p-3">
        <Text variant="stat">Average</Text>
        <Text variant="figure">{shot === 0 ? "–" : average.toFixed(1)}</Text>
        <Text variant="stat">per arrow</Text>
      </View>
    </View>
    <Text aria-level={2} role="heading" variant="section">
      Session history
    </Text>
  </View>
);

/** Session-wise and overall performance from the scorer's local database. */
export const AnalyticsScreen = () => {
  const { overall, sessions } = useAnalytics();
  const renderSession = useCallback(
    ({ item }: LegendListRenderItemProps<SessionPerformance>) => (
      <PerformanceRow session={item} />
    ),
    []
  );
  const keyExtractor = useCallback(
    (session: SessionPerformance) => session.id,
    []
  );

  return (
    <StyledSafeAreaView className="bg-background flex-1">
      <LegendList
        contentContainerClassName="gap-3 p-4"
        data={sessions}
        keyExtractor={keyExtractor}
        ListEmptyComponent={
          <EmptyState>
            Completed sessions will appear here after they are stored on this
            phone.
          </EmptyState>
        }
        ListHeaderComponent={<PerformanceHeader {...overall} />}
        renderItem={renderSession}
      />
    </StyledSafeAreaView>
  );
};
