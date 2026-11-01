import { useSelector } from "@tanstack/react-store";
import { Fragment, useMemo, useState } from "react";
import { PanResponder, Pressable, View } from "react-native";
import Svg, { Circle, Line } from "react-native-svg";
import { withUniwind } from "uniwind";

import { Text } from "@/components/ui/text";

import { arrowDiameterAtom } from "./active-session";
import {
  canRenderImpactMark,
  isVerticalThreeSpot,
  pointInLayout,
  ringsOf,
  targetLayout as getTargetLayout,
  valueAtNearestSpot,
} from "./target-geometry";
import type { StoredTargetImpact, TargetImpact } from "./target-geometry";

/** A circle filled from a theme colour: `colorClassName="accent-zone-red"`. */
const ZoneCircle = withUniwind(Circle);

/** Each scoring ring's fill, matching the keypad and scorecard colours. */
const fillOf = (ring: number) => {
  if (ring >= 9) {
    return "accent-zone-gold";
  }
  if (ring >= 7) {
    return "accent-zone-red";
  }
  if (ring >= 5) {
    return "accent-zone-blue";
  }
  return ring >= 3 ? "accent-zone-black" : "accent-zone-white";
};

/** The line between rings: light on the black rings, dark elsewhere. */
const lineOf = (ring: number) =>
  ring === 3 || ring === 4 ? "rgba(255,255,255,0.45)" : "rgba(0,0,0,0.3)";

const AIM_OFFSET = 46;
const MIN_ARROW_DIAMETER_MM = 2;
const MAX_ARROW_DIAMETER_MM = 15;
const ARROW_DIAMETER_STEP_MM = 0.5;

interface Aim {
  fingerX: number;
  fingerY: number;
  reticleX: number;
  reticleY: number;
}

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

const pointFor = (
  fingerX: number,
  fingerY: number,
  targetWidth: number,
  targetHeight: number
): Aim => ({
  fingerX,
  fingerY,
  reticleX: clamp(fingerX, 0, targetWidth),
  reticleY: clamp(fingerY - AIM_OFFSET, 0, targetHeight),
});

const markerDiameterPx = (
  diameterMm: number,
  faceDiameterCm: number,
  targetSize: number
) => (diameterMm / Math.max(1, faceDiameterCm * 10)) * targetSize;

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

/**
 * A round target with an offset aiming reticle. A drag chooses the point under
 * the green reticle; release records a mark locally and queues it for sync.
 */
export const TargetFace = ({
  disabled,
  faceDiameterCm,
  faceName,
  lowestScore,
  marks,
  onScore,
}: {
  disabled: boolean;
  faceDiameterCm: number;
  faceName: string;
  lowestScore: number;
  marks: readonly StoredTargetImpact[];
  onScore: (value: string, impact: TargetImpact) => void | Promise<void>;
}) => {
  const arrowDiameterMm = useSelector(
    arrowDiameterAtom,
    (diameter) => diameter
  );
  const [container, setContainer] = useState({ height: 0, width: 0 });
  const [aim, setAim] = useState<Aim | null>(null);
  const rings = ringsOf(lowestScore);
  const scoringFaceDiameterCm = isVerticalThreeSpot(faceName)
    ? faceDiameterCm / 2
    : faceDiameterCm;
  const layout = useMemo(
    () =>
      getTargetLayout(
        container.width,
        container.height,
        isVerticalThreeSpot(faceName) ? 3 : 1
      ),
    [container.height, container.width, faceName]
  );
  const radius = layout.scoringSpotDiameter / 2;
  const ringWidth = radius / rings.length;
  const responder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: () => !disabled,
        onPanResponderGrant: ({ nativeEvent }) => {
          setAim(
            pointFor(
              nativeEvent.locationX,
              nativeEvent.locationY,
              layout.width,
              layout.height
            )
          );
        },
        onPanResponderMove: ({ nativeEvent }) => {
          setAim(
            pointFor(
              nativeEvent.locationX,
              nativeEvent.locationY,
              layout.width,
              layout.height
            )
          );
        },
        onPanResponderRelease: async ({ nativeEvent }) => {
          if (disabled || radius <= 0) {
            setAim(null);
            return;
          }
          const point = pointFor(
            nativeEvent.locationX,
            nativeEvent.locationY,
            layout.width,
            layout.height
          );
          const arrowDiameterPx = markerDiameterPx(
            arrowDiameterMm,
            scoringFaceDiameterCm,
            layout.scoringSpotDiameter
          );
          const value = valueAtNearestSpot(
            point.reticleX,
            point.reticleY,
            layout,
            lowestScore,
            arrowDiameterPx
          );
          const pointNormalized = pointInLayout(
            point.reticleX,
            point.reticleY,
            layout
          );
          const impact = {
            diameterMm: arrowDiameterMm,
            ...pointNormalized,
          } satisfies TargetImpact;
          await onScore(value, impact);
          setAim(null);
        },
        onPanResponderTerminate: () => setAim(null),
        onStartShouldSetPanResponder: () => !disabled,
      }),
    [
      arrowDiameterMm,
      disabled,
      scoringFaceDiameterCm,
      lowestScore,
      onScore,
      radius,
      layout,
    ]
  );

  return (
    <View
      className="min-h-40 flex-1 items-center justify-center gap-2"
      onLayout={({ nativeEvent }) => {
        const { height, width } = nativeEvent.layout;
        setContainer({ height, width });
      }}
    >
      {layout.spotSize > 0 ? (
        <View
          accessible
          accessibilityHint="Drag to position the green reticle, then release to record the arrow. Use Keypad entry if dragging is unavailable."
          accessibilityLabel="Target face"
          className={disabled ? "opacity-40" : ""}
          {...responder.panHandlers}
        >
          <Svg height={layout.height} pointerEvents="none" width={layout.width}>
            {layout.spotCenters.map((center, spotIndex) => (
              <Fragment key={`spot-${spotIndex}`}>
                {rings.map((ring, index) => (
                  <ZoneCircle
                    colorClassName={fillOf(ring)}
                    cx={center.x}
                    cy={center.y}
                    fill="currentColor"
                    key={`${spotIndex}-${ring}`}
                    r={radius - index * ringWidth - 0.5}
                    stroke={lineOf(ring)}
                    strokeWidth={1}
                  />
                ))}
                <Circle
                  cx={center.x}
                  cy={center.y}
                  fill="none"
                  r={ringWidth / 2}
                  stroke={lineOf(10)}
                  strokeWidth={1}
                />
              </Fragment>
            ))}
            {marks.map((mark) => {
              if (!canRenderImpactMark(faceName, mark.layoutVersion)) {
                return null;
              }
              const diameter = markerDiameterPx(
                mark.diameterMm ?? arrowDiameterMm,
                scoringFaceDiameterCm,
                layout.scoringSpotDiameter
              );
              return (
                <Circle
                  cx={mark.x * layout.width}
                  cy={mark.y * layout.height}
                  fill="#fff"
                  key={mark.id}
                  r={Math.max(diameter / 2, 0.5)}
                  stroke="#0f172a"
                  strokeWidth={1}
                />
              );
            })}
            {aim ? (
              <>
                <Circle
                  cx={aim.fingerX}
                  cy={aim.fingerY}
                  fill="rgba(255,255,255,0.9)"
                  r={10}
                  stroke="#0f172a"
                  strokeWidth={1.5}
                />
                <Circle
                  cx={aim.reticleX}
                  cy={aim.reticleY}
                  fill="none"
                  r={9}
                  stroke="#16a34a"
                  strokeWidth={2}
                />
                <Line
                  stroke="#16a34a"
                  strokeWidth={2}
                  x1={aim.reticleX - 13}
                  x2={aim.reticleX + 13}
                  y1={aim.reticleY}
                  y2={aim.reticleY}
                />
                <Line
                  stroke="#16a34a"
                  strokeWidth={2}
                  x1={aim.reticleX}
                  x2={aim.reticleX}
                  y1={aim.reticleY - 13}
                  y2={aim.reticleY + 13}
                />
              </>
            ) : null}
          </Svg>
        </View>
      ) : null}
      <View
        accessibilityLabel={`Arrow diameter ${arrowDiameterMm.toFixed(1)} millimetres`}
        className="flex-row items-center gap-3"
      >
        <ArrowDiameterButton
          direction="decrease"
          onPress={() => changeArrowDiameter(-ARROW_DIAMETER_STEP_MM)}
        />
        <View className="min-w-24 items-center gap-0.5">
          <Text variant="small">Arrow diameter</Text>
          <Text variant="large">{arrowDiameterMm.toFixed(1)} mm</Text>
        </View>
        <ArrowDiameterButton
          direction="increase"
          onPress={() => changeArrowDiameter(ARROW_DIAMETER_STEP_MM)}
        />
      </View>
      <Text className="text-center" variant="muted">
        Drag until the green reticle covers the arrow point, then release.
      </Text>
    </View>
  );
};
