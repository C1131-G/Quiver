/// <reference types="bun" />

import { expect, test } from "bun:test";

import {
  canRenderImpactMark,
  isVerticalThreeSpot,
  pointInLayout,
  ringsOf,
  targetLayout,
  valueAt,
  valueAtNearestSpot,
  valueAtWithArrowDiameter,
} from "./target-geometry";

const RADIUS = 100;

test("the centre scores X, the rest of the 10 ring scores 10", () => {
  expect(valueAt(0, RADIUS, 1)).toBe("X");
  expect(valueAt(4.9, RADIUS, 1)).toBe("X");
  expect(valueAt(5.1, RADIUS, 1)).toBe("10");
  expect(valueAt(9.9, RADIUS, 1)).toBe("10");
});

test("each ring of a full face scores its value", () => {
  expect(valueAt(10.1, RADIUS, 1)).toBe("9");
  expect(valueAt(45, RADIUS, 1)).toBe("6");
  expect(valueAt(95, RADIUS, 1)).toBe("1");
  expect(valueAt(RADIUS, RADIUS, 1)).toBe("1");
});

test("outside the face is a miss", () => {
  expect(valueAt(100.5, RADIUS, 1)).toBe("M");
  expect(valueAt(0, 0, 1)).toBe("M");
});

test("a 6-ring face stretches rings 5 to 10 over the whole circle", () => {
  expect(ringsOf(5)).toEqual([5, 6, 7, 8, 9, 10]);
  // Each of the six rings is a sixth of the radius.
  expect(valueAt(99, RADIUS, 5)).toBe("5");
  expect(valueAt(70, RADIUS, 5)).toBe("6");
  expect(valueAt(8, RADIUS, 5)).toBe("X");
  expect(valueAt(15, RADIUS, 5)).toBe("10");
});

test("a triple spot has rings 6 to 10 and nothing lower", () => {
  expect(ringsOf(6)).toEqual([6, 7, 8, 9, 10]);
  expect(valueAt(99, RADIUS, 6)).toBe("6");
  expect(valueAt(101, RADIUS, 6)).toBe("M");
});

test("scores the arrow edge against a scoring line", () => {
  expect(valueAtWithArrowDiameter(40, 100, 1, 10)).toBe(valueAt(35, 100, 1));
});

test("recognizes both three-spot face names", () => {
  expect(isVerticalThreeSpot("WA vertical 3 spot")).toBe(true);
  expect(isVerticalThreeSpot("40 cm triple spot")).toBe(true);
  expect(isVerticalThreeSpot("WA 5 ring")).toBe(false);
});

test("keeps legacy triple-face impact positions unknown", () => {
  expect(canRenderImpactMark("WA vertical 3 spot", 1)).toBe(false);
  expect(canRenderImpactMark("WA vertical 3 spot")).toBe(false);
  expect(canRenderImpactMark("WA vertical 3 spot", 2)).toBe(true);
  expect(canRenderImpactMark("40 cm triple spot", 1)).toBe(false);
  expect(canRenderImpactMark("40 cm", 1)).toBe(true);
});

test("fits three spots vertically and scores their centres", () => {
  const layout = targetLayout(360, 600, 3);
  expect(layout.width).toBe(307);
  expect(layout.height).toBeCloseTo(491.2);
  expect(layout.scoringSpotDiameter).toBe(153.5);
  expect(layout.spotCenters).toHaveLength(3);
  for (const center of layout.spotCenters) {
    expect(valueAtNearestSpot(center.x, center.y, layout, 6, 0)).toBe("X");
  }
  expect(valueAtNearestSpot(153.5, 0, layout, 6, 0)).toBe("6");
  expect(valueAtNearestSpot(153.5, 492, layout, 6, 0)).toBe("M");
});

test("stores a three-spot impact against the full composite layout", () => {
  const layout = targetLayout(360, 600, 3);
  const middleSpot = layout.spotCenters.at(1);
  if (!middleSpot) {
    throw new Error("Expected a middle target spot");
  }
  expect(pointInLayout(middleSpot.x, middleSpot.y, layout)).toEqual({
    x: 0.5,
    y: 0.5,
  });
});
