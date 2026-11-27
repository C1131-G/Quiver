import { Pressable, View } from "react-native";

import { ScoreDistribution } from "@/analytics/score-distribution";
import { Text } from "@/components/ui/text";

import type { distributionFor } from "./scoring-screen-helpers";

/** A collapsible score distribution across the rounds shot so far. */
export const DistributionPanel = ({
  distribution,
  onToggle,
  open,
}: {
  distribution: ReturnType<typeof distributionFor>;
  onToggle: () => void;
  open: boolean;
}) => (
  <View className="border-border gap-2 border p-2">
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ expanded: open }}
      className="min-h-11 justify-center"
      onPress={onToggle}
    >
      <Text variant="small">{open ? "Hide" : "View"} score distribution</Text>
    </Pressable>
    {open ? (
      <ScoreDistribution
        scoredRounds={distribution.scoredRounds}
        shot={distribution.shot}
        values={distribution.values}
      />
    ) : null}
  </View>
);
