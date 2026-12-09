import { AnimatePresence, Motion } from "@legendapp/motion";
import { memo, useCallback } from "react";
import { View } from "react-native";

import { ListRow } from "@/components/list-row";
import { CheckIcon } from "@/components/styled";
import { Badge } from "@/components/ui/badge";
import { Text } from "@/components/ui/text";
import type { Athlete } from "@/db/rows";
import { useRecycleMountId } from "@/lib/use-recycle-mount-id";
import { cn } from "@/lib/utils";

import type { AthleteProgress } from "./athlete-progress";

const SEGMENTS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

/** Round, running total and a bar of arrows shot against the plan. */
const ProgressLine = ({ progress }: { progress: AthleteProgress }) => {
  const filled = Math.floor(
    (progress.arrowsShot / Math.max(progress.plannedArrows, 1)) *
      SEGMENTS.length
  );
  return (
    <View className="gap-1">
      <Text variant="small">
        {`Round ${progress.currentRound} · ${progress.total} pts · ${progress.arrowsShot}/${progress.plannedArrows} arrows`}
      </Text>
      <View
        accessibilityRole="progressbar"
        accessibilityValue={{
          max: progress.plannedArrows,
          now: progress.arrowsShot,
        }}
        className="h-1.5 flex-row gap-px"
      >
        {SEGMENTS.map((segment) => (
          <View
            className={cn(
              "h-1.5 flex-1",
              segment < filled ? "bg-primary" : "bg-muted"
            )}
            key={segment}
          />
        ))}
      </View>
    </View>
  );
};

export const AthleteRow = memo(
  // oxlint-disable-next-line prefer-arrow-callback -- named so React DevTools shows it
  function AthleteRow({
    athlete,
    checked,
    onOpen,
    onToggle,
    position,
    progress,
    started,
  }: {
    athlete: Athlete;
    checked: boolean;
    onOpen: (athleteId: string) => void;
    onToggle: (athleteId: string) => void;
    position: string | undefined;
    progress: AthleteProgress | undefined;
    started: boolean;
  }) {
    // A started athlete's row opens their scoring tab; others are ticked.
    const handlePress = useCallback(
      () => (started ? onOpen(athlete.id) : onToggle(athlete.id)),
      [athlete.id, onOpen, onToggle, started]
    );
    const mountId = useRecycleMountId();
    return (
      <ListRow
        aria-checked={started ? undefined : checked}
        aria-label={`${athlete.full_name}, ${athlete.id_no}${started ? ", started" : ""}`}
        className={cn(checked && "border-primary")}
        onPress={handlePress}
        opens={started}
        role={started ? "button" : "checkbox"}
      >
        <View
          className={cn(
            "border-input size-6 items-center justify-center border",
            checked && "bg-primary border-primary"
          )}
        >
          <AnimatePresence key={`check-${mountId}`}>
            {checked ? (
              <Motion.View
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.25 }}
                initial={{ opacity: 0, scale: 0.25 }}
                key="check"
                // Legend Motion's spring takes RN Animated's classic params,
                // not web Motion's duration/bounce; overshootClamping is its
                // "bounce: 0" equivalent.
                transition={{ overshootClamping: true, type: "spring" }}
              >
                <CheckIcon
                  colorClassName="accent-primary-foreground"
                  size={16}
                />
              </Motion.View>
            ) : null}
          </AnimatePresence>
        </View>
        <View className="flex-1 gap-1">
          <Text numberOfLines={1} variant="large">
            {athlete.full_name}
          </Text>
          <Text variant="muted">
            {[position ? `Target ${position}` : "", athlete.id_no]
              .filter(Boolean)
              .join(" · ")}
          </Text>
          {progress ? <ProgressLine progress={progress} /> : null}
        </View>
        {started ? (
          <Badge variant="outline">
            <Text>Started</Text>
          </Badge>
        ) : null}
      </ListRow>
    );
  }
);
