import { PressableScale } from "@/components/pressable-scale";
import { Text } from "@/components/ui/text";

/** Enlarges the target area while temporarily hiding the scorecard. */
export const TargetZoomToggle = ({
  expanded,
  onPress,
}: {
  expanded: boolean;
  onPress: () => void;
}) => (
  <PressableScale
    accessibilityHint={
      expanded
        ? "Shows the scorecard and returns the target to its normal size."
        : "Enlarges the target and hides the scorecard until the next arrow is scored."
    }
    aria-label={expanded ? "Zoom target out" : "Zoom target in"}
    aria-pressed={expanded}
    className="border-border bg-background active:bg-muted min-h-11 justify-center border px-3"
    onPress={onPress}
    role="button"
  >
    <Text variant="small">{expanded ? "Zoom out" : "Zoom in"}</Text>
  </PressableScale>
);
