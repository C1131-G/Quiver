import { View } from "react-native";

import { EmptyState } from "@/components/empty-state";
import { StyledSafeAreaView } from "@/components/styled";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { SyncStatusLine } from "@/sync/sync-status";

import { openScoring } from "./active-session";
import { useRankings } from "./use-rankings";

/**
 * Live ranking of the athletes on this phone, with a way into each scorecard.
 * Scores from other phones appear once they have synced here.
 */
export const RankingsScreen = () => {
  const rows = useRankings();
  return (
    <StyledSafeAreaView className="bg-background flex-1">
      <View className="gap-1 px-6 pt-4">
        <SyncStatusLine />
        <Text variant="muted">
          Total, then 10+X, then X. Equal scores share a rank.
        </Text>
      </View>
      {rows.length === 0 ? (
        <EmptyState>Start a session to see the ranking.</EmptyState>
      ) : (
        <View className="gap-2 p-6">
          {rows.map((row) => (
            <Button
              accessibilityLabel={`${row.athleteName}, rank ${row.rank ?? "none"}, ${row.total} points. Open scorecard`}
              className="min-h-16 justify-between"
              key={row.id}
              onPress={() => openScoring(row.id)}
              variant="outline"
            >
              <Text className="w-8" variant="large">
                {row.rank ?? "–"}
              </Text>
              <View className="min-w-0 flex-1">
                <Text numberOfLines={1}>{row.athleteName}</Text>
                <Text variant="muted">
                  {row.status === "withdrawn"
                    ? "Withdrawn"
                    : `${row.arrows} arrows · avg ${row.average.toFixed(2)} · ${row.tens}×10+X · ${row.xs}×X`}
                </Text>
              </View>
              <Text variant="large">{row.total}</Text>
            </Button>
          ))}
        </View>
      )}
    </StyledSafeAreaView>
  );
};
