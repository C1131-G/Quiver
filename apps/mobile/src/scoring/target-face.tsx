/* oxlint-disable shadcn/no-inline-styles -- the target and the overlays follow sizes and touches measured at run time */
import { useSelector } from "@tanstack/react-store";
import { useMemo, useRef, useState } from "react";
import { Pressable, View } from "react-native";
import { GestureDetector } from "react-native-gesture-handler";
import Animated from "react-native-reanimated";

import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

import { arrowDiameterAtom } from "./active-session";
import { ChipTray, FloatingChip } from "./arrow-chips";
import { FaceDrawing } from "./target-drawing";
import type { DrawingProps } from "./target-drawing";
import {
  canRenderImpactMark,
  isVerticalThreeSpot,
  targetLayout as getTargetLayout,
} from "./target-geometry";
import type { StoredTargetImpact, TargetImpact } from "./target-geometry";
import { LOUPE_RADIUS, Loupe } from "./target-loupe";
import { useTargetGestures } from "./use-target-gestures";

const MIN_ARROW_DIAMETER_MM = 2;
const MAX_ARROW_DIAMETER_MM = 15;
const ARROW_DIAMETER_STEP_MM = 0.5;

/** Room under the target for the arrow chips and the diameter control. */
const CONTROLS_HEIGHT = 124;
/** Half a chip: the dragged chip is centred on the finger. */
const CHIP_HALF = 24;
/** How far above the finger the loupe floats, so the hand never covers it. */
const LOUPE_LIFT = 96;

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

const changeArrowDiameter = (step: number) => {
  arrowDiameterAtom.set((current) =>
    clamp(
      Math.round((current + step) * 10) / 10,
      MIN_ARROW_DIAMETER_MM,
      MAX_ARROW_DIAMETER_MM
    )
  );
};

const ArrowDiameterButton = ({
  direction,
  onPress,
}: {
  direction: "increase" | "decrease";
  onPress: () => void;
}) => (
  <Pressable
    accessibilityLabel={`${direction === "increase" ? "Increase" : "Decrease"} arrow diameter`}
    className="border-border bg-background active:bg-muted h-11 w-11 items-center justify-center border"
    onPress={onPress}
    role="button"
  >
    <Text variant="large">{direction === "increase" ? "+" : "−"}</Text>
  </Pressable>
);

const ArrowDiameterControl = ({ diameterMm }: { diameterMm: number }) => (
  <View
    accessibilityLabel={`Arrow diameter ${diameterMm.toFixed(1)} millimetres`}
    className="flex-row items-center gap-3"
  >
    <ArrowDiameterButton
      direction="decrease"
      onPress={() => changeArrowDiameter(-ARROW_DIAMETER_STEP_MM)}
    />
    <View className="min-w-24 items-center gap-0.5">
      <Text variant="small">Arrow diameter</Text>
      <Text variant="large">{diameterMm.toFixed(1)} mm</Text>
    </View>
    <ArrowDiameterButton
      direction="increase"
      onPress={() => changeArrowDiameter(ARROW_DIAMETER_STEP_MM)}
    />
  </View>
);

/**
 * A round target you can pinch to zoom and pan. Numbered arrows wait in a tray
 * under it: drag the next one onto the target, watching the loupe, and let go
 * to score it. An arrow of the current end can be dragged again to move it.
 */
export const TargetFace = ({
  arrowsPerEnd,
  currentEndNo,
  disabled,
  faceDiameterCm,
  faceName,
  lowestScore,
  marks,
  onMove,
  onScore,
  shot,
}: {
  arrowsPerEnd: number;
  currentEndNo: number;
  disabled: boolean;
  faceDiameterCm: number;
  faceName: string;
  lowestScore: number;
  marks: readonly StoredTargetImpact[];
  onMove: (
    arrowId: string,
    value: string,
    impact: TargetImpact
  ) => void | Promise<void>;
  onScore: (value: string, impact?: TargetImpact) => void | Promise<void>;
  shot: number;
}) => {
  const arrowDiameterMm = useSelector(
    arrowDiameterAtom,
    (diameter) => diameter
  );
  const [container, setContainer] = useState({ height: 0, width: 0 });
  const areaRef = useRef<View>(null);
  const threeSpot = isVerticalThreeSpot(faceName);
  const layout = useMemo(
    () =>
      getTargetLayout(
        container.width,
        container.height,
        threeSpot ? 3 : 1,
        CONTROLS_HEIGHT
      ),
    [container.height, container.width, threeSpot]
  );
  const frameLeft = (container.width - layout.width) / 2;
  const currentMarks = useMemo(
    () =>
      marks.filter(
        (mark) =>
          mark.endNo === currentEndNo &&
          canRenderImpactMark(faceName, mark.layoutVersion)
      ),
    [currentEndNo, faceName, marks]
  );
  const { chipGesture, drag, surfaceGesture, zoomStyle } = useTargetGestures({
    areaRef,
    arrowDiameterMm,
    disabled,
    frameLeft,
    layout,
    lowestScore,
    marks: currentMarks,
    onMove,
    onScore,
    scoringFaceDiameterCm: threeSpot ? faceDiameterCm / 2 : faceDiameterCm,
  });

  const drawing: DrawingProps = {
    arrowDiameterMm,
    currentEndNo,
    faceDiameterCm,
    faceName,
    layout,
    lowestScore,
    marks,
    moved:
      drag?.arrowId && drag.face
        ? { arrowId: drag.arrowId, x: drag.face.x, y: drag.face.y }
        : null,
    zoom: 1,
  };
  const loupeLeft = drag
    ? clamp(
        drag.areaX - LOUPE_RADIUS,
        0,
        Math.max(0, container.width - LOUPE_RADIUS * 2)
      )
    : 0;
  const loupeTop = drag ? Math.max(0, drag.areaY - LOUPE_LIFT) : 0;
  const frameSize = { height: layout.height, width: layout.width };

  return (
    <View
      className="min-h-40 flex-1 items-center gap-2"
      onLayout={({ nativeEvent }) => {
        const { height, width } = nativeEvent.layout;
        setContainer({ height, width });
      }}
      ref={areaRef}
    >
      {layout.spotSize > 0 ? (
        <GestureDetector gesture={surfaceGesture}>
          <View
            accessible
            accessibilityHint="Pinch to zoom. Drag the numbered arrows onto the target. Use Keypad entry if dragging is unavailable."
            accessibilityLabel="Target face"
            className={cn("overflow-hidden", disabled && "opacity-40")}
            style={frameSize}
          >
            <Animated.View style={[frameSize, zoomStyle]}>
              <FaceDrawing {...drawing} />
            </Animated.View>
          </View>
        </GestureDetector>
      ) : null}
      <ChipTray
        arrowsPerEnd={arrowsPerEnd}
        chipGesture={chipGesture(shot + 1)}
        disabled={disabled}
        endNo={currentEndNo}
        onMiss={() => onScore("M")}
        shot={shot}
      />
      <ArrowDiameterControl diameterMm={arrowDiameterMm} />
      {drag?.arrowId === null ? (
        <View
          className="absolute"
          pointerEvents="none"
          style={{ left: drag.areaX - CHIP_HALF, top: drag.areaY - CHIP_HALF }}
        >
          <FloatingChip arrowNo={drag.arrowNo} />
        </View>
      ) : null}
      {drag?.face ? (
        <View
          className="absolute"
          pointerEvents="none"
          style={{ left: loupeLeft, top: loupeTop }}
        >
          <Loupe drawing={drawing} face={drag.face} />
        </View>
      ) : null}
    </View>
  );
};
