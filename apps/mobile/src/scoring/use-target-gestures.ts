/* oxlint-disable react/refs, react/capitalized-calls, react/immutability -- gesture builders and Reanimated shared values are only read and written inside touch callbacks, never while rendering */
import { useMemo, useRef, useState } from "react";
import type { View } from "react-native";
import { Gesture } from "react-native-gesture-handler";
import { useAnimatedStyle, useSharedValue } from "react-native-reanimated";

import {
  DOUBLE_TAP_SCALE,
  IDENTITY_VIEW,
  clampView,
  toFace,
  toFrame,
  zoomAt,
} from "./face-view";
import type { FaceView, FrameSize } from "./face-view";
import {
  markerDiameterPx,
  pointInLayout,
  valueAtNearestSpot,
} from "./target-geometry";
import type {
  StoredTargetImpact,
  TargetImpact,
  TargetLayout,
} from "./target-geometry";

/** How close a touch must land to an arrow of this end to pick it up. */
const GRAB_RADIUS = 30;

/** What is being dragged, and where the touch is. */
export interface Drag {
  /** The arrow being moved, or null for a chip not yet on the target. */
  arrowId: string | null;
  arrowNo: number;
  /** The touch in the whole area's space, for the chip and the loupe. */
  areaX: number;
  areaY: number;
  /** The touch on the unzoomed drawing, or null when it is off the target. */
  face: { x: number; y: number } | null;
}

interface Options {
  arrowDiameterMm: number;
  areaRef: React.RefObject<View | null>;
  disabled: boolean;
  /** Where the target frame starts inside the whole area. */
  frameLeft: number;
  layout: TargetLayout;
  lowestScore: number;
  marks: readonly StoredTargetImpact[];
  onMove: (
    arrowId: string,
    value: string,
    impact: TargetImpact
  ) => void | Promise<void>;
  onScore: (value: string, impact?: TargetImpact) => void | Promise<void>;
  scoringFaceDiameterCm: number;
}

/**
 * Pinch, pan and double-tap on the target, plus dragging the next arrow chip
 * onto it or picking up an arrow of this end to move it. Everything runs on
 * the JS thread: the touches feed React state and the zoom's shared values.
 */
export const useTargetGestures = ({
  arrowDiameterMm,
  areaRef,
  disabled,
  frameLeft,
  layout,
  lowestScore,
  marks,
  onMove,
  onScore,
  scoringFaceDiameterCm,
}: Options) => {
  const [drag, setDrag] = useState<Drag | null>(null);
  const areaOrigin = useRef({ x: 0, y: 0 });
  const view = useRef<FaceView>(IDENTITY_VIEW);
  const panStart = useRef<FaceView>(IDENTITY_VIEW);
  const pinchStart = useRef<FaceView>(IDENTITY_VIEW);
  const grabbed = useRef<StoredTargetImpact | null>(null);
  const scale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const frame: FrameSize = useMemo(
    () => ({ height: layout.height, width: layout.width }),
    [layout.height, layout.width]
  );

  const zoomStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
    ],
  }));

  const showView = (next: FaceView) => {
    view.current = next;
    scale.value = next.scale;
    translateX.value = next.x;
    translateY.value = next.y;
  };

  /** What a drop at this spot scores, and where it is stored. */
  const resultAt = (face: { x: number; y: number }, diameterMm: number) => ({
    impact: { diameterMm, ...pointInLayout(face.x, face.y, layout) },
    value: valueAtNearestSpot(
      face.x,
      face.y,
      layout,
      lowestScore,
      markerDiameterPx(
        diameterMm,
        scoringFaceDiameterCm,
        layout.scoringSpotDiameter
      )
    ),
  });

  /** The touch on the drawing, or null when it is off the target frame. */
  const faceUnder = (frameX: number, frameY: number) =>
    frameX < 0 || frameY < 0 || frameX > layout.width || frameY > layout.height
      ? null
      : toFace(frameX, frameY, view.current, frame);

  const grabAt = (frameX: number, frameY: number) => {
    let nearest: StoredTargetImpact | null = null;
    let nearestDistance = GRAB_RADIUS;
    for (const mark of marks) {
      const spot = toFrame(
        mark.x * layout.width,
        mark.y * layout.height,
        view.current,
        frame
      );
      const distance = Math.hypot(spot.x - frameX, spot.y - frameY);
      if (distance < nearestDistance) {
        nearest = mark;
        nearestDistance = distance;
      }
    }
    return nearest;
  };

  const surfaceGesture = Gesture.Exclusive(
    Gesture.Tap()
      .numberOfTaps(2)
      .runOnJS(true)
      .onEnd((event, success) => {
        if (success) {
          showView(
            view.current.scale > 1
              ? IDENTITY_VIEW
              : zoomAt(IDENTITY_VIEW, DOUBLE_TAP_SCALE, event.x, event.y, frame)
          );
        }
      }),
    Gesture.Simultaneous(
      Gesture.Pinch()
        .runOnJS(true)
        .onStart(() => {
          pinchStart.current = view.current;
        })
        .onUpdate((event) => {
          showView(
            zoomAt(
              pinchStart.current,
              pinchStart.current.scale * event.scale,
              event.focalX,
              event.focalY,
              frame
            )
          );
        }),
      Gesture.Pan()
        .enabled(!disabled)
        .maxPointers(1)
        .minDistance(0)
        .runOnJS(true)
        .onBegin((event) => {
          panStart.current = view.current;
          grabbed.current = grabAt(event.x, event.y);
        })
        .onUpdate((event) => {
          const picked = grabbed.current;
          if (picked) {
            setDrag({
              areaX: frameLeft + event.x,
              areaY: event.y,
              arrowId: picked.id,
              arrowNo: picked.arrowNo,
              face: faceUnder(event.x, event.y),
            });
          } else if (view.current.scale > 1) {
            showView(
              clampView(
                {
                  scale: panStart.current.scale,
                  x: panStart.current.x + event.translationX,
                  y: panStart.current.y + event.translationY,
                },
                frame
              )
            );
          }
        })
        .onFinalize((event, success) => {
          const picked = grabbed.current;
          grabbed.current = null;
          setDrag(null);
          // Let go off the target, or cancelled, and the arrow stays put.
          const face = picked && success ? faceUnder(event.x, event.y) : null;
          if (picked && face) {
            const { impact, value } = resultAt(
              face,
              picked.diameterMm ?? arrowDiameterMm
            );
            onMove(picked.id, value, impact);
          }
        })
    )
  );

  const chipGesture = (arrowNo: number) =>
    Gesture.Pan()
      .enabled(!disabled)
      .minDistance(0)
      .runOnJS(true)
      .onBegin(() => {
        areaRef.current?.measureInWindow((x, y) => {
          areaOrigin.current = { x, y };
        });
      })
      .onUpdate((event) => {
        const areaX = event.absoluteX - areaOrigin.current.x;
        const areaY = event.absoluteY - areaOrigin.current.y;
        setDrag({
          areaX,
          areaY,
          arrowId: null,
          arrowNo,
          face: faceUnder(areaX - frameLeft, areaY),
        });
      })
      .onFinalize((event, success) => {
        setDrag(null);
        const face = success
          ? faceUnder(
              event.absoluteX - areaOrigin.current.x - frameLeft,
              event.absoluteY - areaOrigin.current.y
            )
          : null;
        if (face) {
          const { impact, value } = resultAt(face, arrowDiameterMm);
          onScore(value, impact);
        }
      });

  return { chipGesture, drag, surfaceGesture, zoomStyle };
};
