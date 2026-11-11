import { Fragment, memo } from "react";
import Svg, { Circle, Text as SvgText } from "react-native-svg";
import { withUniwind } from "uniwind";

import {
  canRenderImpactMark,
  isVerticalThreeSpot,
  markerDiameterPx,
  ringsOf,
} from "./target-geometry";
import type { StoredTargetImpact, TargetLayout } from "./target-geometry";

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

const BADGE_RADIUS = 7;

export interface DrawingProps {
  arrowDiameterMm: number;
  currentEndNo: number;
  faceDiameterCm: number;
  faceName: string;
  layout: TargetLayout;
  lowestScore: number;
  marks: readonly StoredTargetImpact[];
  /** An arrow shown at another spot while it is dragged. */
  moved: { arrowId: string; x: number; y: number } | null;
  /** Magnifies the drawing in the loupe; 1 is its normal size. */
  zoom: number;
}

/** The rings and the arrows on them; the loupe draws it a second time, larger. */
export const FaceDrawing = memo(
  // oxlint-disable-next-line prefer-arrow-callback -- named so React DevTools shows it
  function FaceDrawing({
    arrowDiameterMm,
    currentEndNo,
    faceDiameterCm,
    faceName,
    layout,
    lowestScore,
    marks,
    moved,
    zoom,
  }: DrawingProps) {
    const rings = ringsOf(lowestScore);
    const radius = layout.scoringSpotDiameter / 2;
    const ringWidth = radius / rings.length;
    const scoringFaceDiameterCm = isVerticalThreeSpot(faceName)
      ? faceDiameterCm / 2
      : faceDiameterCm;
    return (
      <Svg
        height={layout.height * zoom}
        pointerEvents="none"
        viewBox={`0 0 ${layout.width} ${layout.height}`}
        width={layout.width * zoom}
      >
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
          const isCurrent = mark.endNo === currentEndNo;
          const isMoved = moved?.arrowId === mark.id;
          const cx = isMoved ? moved.x : mark.x * layout.width;
          const cy = isMoved ? moved.y : mark.y * layout.height;
          const diameter = markerDiameterPx(
            mark.diameterMm ?? arrowDiameterMm,
            scoringFaceDiameterCm,
            layout.scoringSpotDiameter
          );
          const opacity = isCurrent ? 1 : 0.55;
          return (
            <Fragment key={mark.id}>
              <Circle
                cx={cx}
                cy={cy}
                fill="#fff"
                fillOpacity={opacity}
                r={Math.max(diameter / 2, isCurrent ? 2.5 : 1.5)}
                stroke="#0f172a"
                strokeOpacity={opacity}
                strokeWidth={1}
              />
              {isCurrent ? (
                <>
                  <Circle
                    cx={cx + BADGE_RADIUS + 2}
                    cy={cy - BADGE_RADIUS - 2}
                    fill="#0f172a"
                    r={BADGE_RADIUS}
                  />
                  <SvgText
                    fill="#fff"
                    fontSize={10}
                    fontWeight="700"
                    textAnchor="middle"
                    x={cx + BADGE_RADIUS + 2}
                    y={cy - BADGE_RADIUS - 2 + 3.5}
                  >
                    {mark.arrowNo}
                  </SvgText>
                </>
              ) : null}
            </Fragment>
          );
        })}
      </Svg>
    );
  }
);
