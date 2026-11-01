/// <reference types="bun" />

import { expect, test } from "bun:test";

import { endsThatFit } from "./scoring-screen-helpers";

test("shows no more than three scorecard ends on tall screens", () => {
  expect(endsThatFit(900, { athleteTabs: false, roundTabs: false })).toBe(3);
});

test("keeps at least two scorecard ends when tabs use space", () => {
  expect(endsThatFit(640, { athleteTabs: true, roundTabs: true })).toBe(2);
});
