/* oxlint-disable shadcn/no-inline-styles -- the loupe's offsets come from the finger's position, which only exists at run time */
import { View } from "react-native";

import { FaceDrawing } from "./target-drawing";
import type { DrawingProps } from "./target-drawing";

export const LOUPE_RADIUS = 52;
const LOUPE_MAGNIFICATION = 3;
const CROSSHAIR_ARM = 12;

/** A magnified circle of the target around the touch, with a crosshair. */
export const Loupe = ({
  drawing,
  face,
}: {
  drawing: DrawingProps;
  face: { x: number; y: number };
}) => (
  <View
    className="border-foreground bg-background size-26 overflow-hidden rounded-full border-2"
    pointerEvents="none"
  >
    <View
      className="absolute"
      style={{
        left: LOUPE_RADIUS - face.x * LOUPE_MAGNIFICATION,
        top: LOUPE_RADIUS - face.y * LOUPE_MAGNIFICATION,
      }}
    >
      <FaceDrawing {...drawing} zoom={LOUPE_MAGNIFICATION} />
    </View>
    <View
      className="bg-foreground absolute h-0.5 w-6"
      style={{ left: LOUPE_RADIUS - CROSSHAIR_ARM, top: LOUPE_RADIUS - 1 }}
    />
    <View
      className="bg-foreground absolute h-6 w-0.5"
      style={{ left: LOUPE_RADIUS - 1, top: LOUPE_RADIUS - CROSSHAIR_ARM }}
    />
  </View>
);
