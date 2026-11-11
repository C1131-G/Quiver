/**
 * Where an arrow landed on a drawn target face, turned into its score.
 *
 * A full face has ten rings of equal width; the X is the inner half of the
 * 10. Reduced faces (6-ring, triple spot) draw only the rings from their
 * lowest score to 10, stretched to fill the same circle, so a tap is first
 * scaled back onto the full face.
 */

const RINGS = 10;

export interface TargetImpact {
  diameterMm: number;
  x: number;
  y: number;
}

export interface StoredTargetImpact {
  arrowNo: number;
  diameterMm: number | null | undefined;
  endNo: number;
  id: string;
  layoutVersion: number | undefined;
  x: number;
  y: number;
}

export interface TargetLayout {
  gap: number;
  height: number;
  scoringSpotDiameter: number;
  spotCenters: readonly { x: number; y: number }[];
  spotSize: number;
  width: number;
}

/** True for the two 40 cm face labels that show three vertical spots. */
export const isVerticalThreeSpot = (faceName: string) =>
  /(?:vertical\s+3\s+spot|triple\s+spot)/iu.test(faceName);

/** Older triple-face coordinates used a single circle, so they are ambiguous. */
export const canRenderImpactMark = (
  faceName: string,
  layoutVersion?: number | null
) => !isVerticalThreeSpot(faceName) || (layoutVersion ?? 1) >= 2;

/** Height the controls under the target take, left out of its size. */
export const DEFAULT_RESERVED_HEIGHT = 108;

/** Fits the WA 40 cm vertical triple layout (22 cm centre spacing) or a face. */
export const targetLayout = (
  containerWidth: number,
  containerHeight: number,
  spotCount: number,
  reservedHeight = DEFAULT_RESERVED_HEIGHT
): TargetLayout => {
  const count = Math.max(1, Math.floor(spotCount));
  if (count === 1) {
    const spotSize = Math.max(
      0,
      Math.floor(Math.min(containerWidth, containerHeight - reservedHeight))
    );
    return {
      gap: 0,
      height: spotSize,
      scoringSpotDiameter: spotSize,
      spotCenters: [{ x: spotSize / 2, y: spotSize / 2 }],
      spotSize,
      width: spotSize,
    };
  }
  const compositeWidth = Math.max(
    0,
    Math.floor(
      Math.min(containerWidth, (containerHeight - reservedHeight) / 1.6)
    )
  );
  const scoringSpotDiameter = compositeWidth / 2;
  const centerSpacing = compositeWidth * (22 / 40);
  const gap = centerSpacing - scoringSpotDiameter;
  return {
    gap,
    height: compositeWidth * 1.6,
    scoringSpotDiameter,
    spotCenters: Array.from({ length: count }, (_unused, index) => ({
      x: compositeWidth / 2,
      y: scoringSpotDiameter / 2 + index * centerSpacing,
    })),
    spotSize: compositeWidth,
    width: compositeWidth,
  };
};

/** Store impacts relative to the complete target drawing (legacy square is unchanged). */
export const pointInLayout = (x: number, y: number, layout: TargetLayout) => ({
  x: Math.max(0, Math.min(1, x / Math.max(1, layout.width))),
  y: Math.max(0, Math.min(1, y / Math.max(1, layout.height))),
});

/** An arrow's diameter on the drawing, in the same pixels as the face. */
export const markerDiameterPx = (
  diameterMm: number,
  faceDiameterCm: number,
  targetSize: number
) => (diameterMm / Math.max(1, faceDiameterCm * 10)) * targetSize;

/** The scoring rings a face shows, outermost first: 1…10 or 6…10. */
export const ringsOf = (lowestScore: number) =>
  Array.from(
    { length: RINGS - lowestScore + 1 },
    (_ring, index) => lowestScore + index
  );

/**
 * The score at `distance` from the centre of a face drawn with `radius`.
 * Returns "M" outside the drawn face.
 */
export const valueAt = (
  distance: number,
  radius: number,
  lowestScore: number
) => {
  if (radius <= 0 || distance > radius) {
    return "M";
  }
  const shownRings = RINGS - lowestScore + 1;
  // 0 at the centre, 1 at the outer edge of ring 1 on a full face.
  const onFullFace = (distance / radius) * (shownRings / RINGS);
  // Rounding up gives a line cutter the higher ring, as the rules do.
  const ring = Math.min(RINGS + 1 - Math.ceil(onFullFace * RINGS), RINGS);
  if (ring === RINGS) {
    return onFullFace <= 1 / (RINGS * 2) ? "X" : "10";
  }
  return ring < lowestScore ? "M" : String(ring);
};

/** The arrow edge gets the higher ring when it touches a scoring line. */
export const valueAtWithArrowDiameter = (
  distance: number,
  radius: number,
  lowestScore: number,
  arrowDiameter: number
) => {
  const arrowRadius = Math.max(0, arrowDiameter / 2);
  return valueAt(Math.max(0, distance - arrowRadius), radius, lowestScore);
};

/** Scores relative to the nearest spot; gaps and the outer area are misses. */
export const valueAtNearestSpot = (
  x: number,
  y: number,
  layout: TargetLayout,
  lowestScore: number,
  arrowDiameter: number
) => {
  const nearestDistance = Math.min(
    ...layout.spotCenters.map((center) =>
      Math.hypot(x - center.x, y - center.y)
    )
  );
  return valueAtWithArrowDiameter(
    nearestDistance,
    layout.scoringSpotDiameter / 2,
    lowestScore,
    arrowDiameter
  );
};
