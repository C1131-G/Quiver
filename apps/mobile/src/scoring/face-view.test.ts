/// <reference types="bun" />

import { expect, test } from "bun:test";

import {
  IDENTITY_VIEW,
  MAX_SCALE,
  clampView,
  toFace,
  toFrame,
  zoomAt,
} from "./face-view";

const frame = { height: 300, width: 300 };

test("an untouched view maps frame points straight onto the drawing", () => {
  expect(toFace(120, 40, IDENTITY_VIEW, frame)).toEqual({ x: 120, y: 40 });
});

test("frame and drawing points convert back and forth", () => {
  const view = { scale: 2.5, x: -40, y: 25 };
  const face = toFace(210, 90, view, frame);
  const back = toFrame(face.x, face.y, view, frame);
  expect(back.x).toBeCloseTo(210);
  expect(back.y).toBeCloseTo(90);
});

test("zooming keeps the drawing under the focal point in place", () => {
  const before = toFace(220, 80, IDENTITY_VIEW, frame);
  const zoomed = zoomAt(IDENTITY_VIEW, 3, 220, 80, frame);
  const after = toFace(220, 80, zoomed, frame);
  expect(after.x).toBeCloseTo(before.x);
  expect(after.y).toBeCloseTo(before.y);
  expect(zoomed.scale).toBe(3);
});

test("the scale stays between 1 and the maximum", () => {
  expect(zoomAt(IDENTITY_VIEW, 99, 150, 150, frame).scale).toBe(MAX_SCALE);
  expect(clampView({ scale: 0.2, x: 50, y: 50 }, frame)).toEqual(IDENTITY_VIEW);
});

test("panning cannot pull the drawing off its frame", () => {
  const view = clampView({ scale: 2, x: 500, y: -500 }, frame);
  expect(view).toEqual({ scale: 2, x: 150, y: -150 });
});
