/**
 * Pinch-zoom and pan of the target drawing, kept as plain numbers so the
 * maths can be tested. The drawing is scaled about the centre of its frame
 * and then moved by (x, y), the same order a `transform` list applies.
 */

export const MIN_SCALE = 1;
export const MAX_SCALE = 4;
export const DOUBLE_TAP_SCALE = 2.5;

export interface FaceView {
  scale: number;
  x: number;
  y: number;
}

export interface FrameSize {
  height: number;
  width: number;
}

export const IDENTITY_VIEW: FaceView = { scale: 1, x: 0, y: 0 };

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

/** Keeps the zoomed drawing covering its frame, so it never slides away. */
export const clampView = (view: FaceView, frame: FrameSize): FaceView => {
  const scale = clamp(view.scale, MIN_SCALE, MAX_SCALE);
  const maxX = (frame.width * (scale - 1)) / 2;
  const maxY = (frame.height * (scale - 1)) / 2;
  return {
    scale,
    x: clamp(view.x, -maxX, maxX),
    y: clamp(view.y, -maxY, maxY),
  };
};

/** A point in the frame (a touch) as a point on the unzoomed drawing. */
export const toFace = (
  frameX: number,
  frameY: number,
  view: FaceView,
  frame: FrameSize
) => ({
  x: (frameX - frame.width / 2 - view.x) / view.scale + frame.width / 2,
  y: (frameY - frame.height / 2 - view.y) / view.scale + frame.height / 2,
});

/** A point on the unzoomed drawing as it appears in the frame. */
export const toFrame = (
  faceX: number,
  faceY: number,
  view: FaceView,
  frame: FrameSize
) => ({
  x: (faceX - frame.width / 2) * view.scale + frame.width / 2 + view.x,
  y: (faceY - frame.height / 2) * view.scale + frame.height / 2 + view.y,
});

/** Zooms to `scale`, keeping the drawing under frame point (x, y) in place. */
export const zoomAt = (
  view: FaceView,
  scale: number,
  frameX: number,
  frameY: number,
  frame: FrameSize
): FaceView => {
  const next = clamp(scale, MIN_SCALE, MAX_SCALE);
  const face = toFace(frameX, frameY, view, frame);
  return clampView(
    {
      scale: next,
      x: frameX - frame.width / 2 - (face.x - frame.width / 2) * next,
      y: frameY - frame.height / 2 - (face.y - frame.height / 2) * next,
    },
    frame
  );
};
