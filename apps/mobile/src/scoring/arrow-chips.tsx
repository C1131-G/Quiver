import { Pressable, View } from "react-native";
import { GestureDetector } from "react-native-gesture-handler";
import type { GestureType } from "react-native-gesture-handler";

import { Text, TextClassContext } from "@/components/ui/text";
import { cn } from "@/lib/utils";

type ChipState = "placed" | "next" | "waiting";

const STATE_LABELS: Record<ChipState, string> = {
  next: "drag onto the target",
  placed: "placed",
  waiting: "waiting",
};

const Chip = ({ arrowNo, state }: { arrowNo: number; state: ChipState }) => (
  <View
    accessibilityLabel={`Arrow ${arrowNo}, ${STATE_LABELS[state]}`}
    className={cn(
      "size-12 items-center justify-center rounded-full border-2",
      state === "next" && "border-primary bg-primary",
      state === "placed" && "border-border bg-muted",
      state === "waiting" && "border-border bg-background border-dashed"
    )}
  >
    <TextClassContext value={state === "next" ? "text-primary-foreground" : ""}>
      <Text variant="large">{arrowNo}</Text>
    </TextClassContext>
  </View>
);

/** The chip being dragged; it follows the finger over the whole area. */
export const FloatingChip = ({ arrowNo }: { arrowNo: number }) => (
  <View className="bg-primary size-12 items-center justify-center rounded-full">
    <TextClassContext value="text-primary-foreground">
      <Text variant="large">{arrowNo}</Text>
    </TextClassContext>
  </View>
);

/**
 * The end's arrows in shooting order. The next one is dragged onto the
 * target; the ones before it are placed, the ones after it wait their turn.
 */
export const ChipTray = ({
  arrowsPerEnd,
  chipGesture,
  disabled,
  endNo,
  onMiss,
  shot,
}: {
  arrowsPerEnd: number;
  chipGesture: GestureType;
  disabled: boolean;
  endNo: number;
  onMiss: () => void;
  shot: number;
}) => {
  const nextArrowNo = shot + 1;
  return (
    <View
      accessibilityLabel={`Arrows of end ${endNo}`}
      className="flex-row items-center justify-center gap-2"
    >
      {Array.from({ length: arrowsPerEnd }, (_slot, index) => {
        const arrowNo = index + 1;
        if (arrowNo < nextArrowNo) {
          return <Chip arrowNo={arrowNo} key={arrowNo} state="placed" />;
        }
        if (arrowNo > nextArrowNo) {
          return <Chip arrowNo={arrowNo} key={arrowNo} state="waiting" />;
        }
        return (
          <GestureDetector gesture={chipGesture} key={arrowNo}>
            <View>
              <Chip arrowNo={arrowNo} state="next" />
            </View>
          </GestureDetector>
        );
      })}
      <Pressable
        accessibilityLabel="Record a miss"
        className="border-border bg-background active:bg-muted h-12 items-center justify-center border px-3"
        disabled={disabled}
        onPress={onMiss}
        role="button"
      >
        <Text variant="large">M</Text>
      </Pressable>
    </View>
  );
};
