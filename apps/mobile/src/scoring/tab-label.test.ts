/// <reference types="bun" />

import { expect, test } from "bun:test";

import { screenTitle, tabLabel } from "./tab-label";

test("a tab names the athlete and their target position (§8.4)", () => {
  expect(
    tabLabel({ athleteName: "Asha", position: "5A", status: "in_progress" })
  ).toBe("Asha · 5A");
});

test("a closed session keeps its mark after the position", () => {
  expect(
    tabLabel({ athleteName: "Asha", position: "5A", status: "completed" })
  ).toBe("Asha · 5A ✓");
  expect(
    tabLabel({
      athleteName: undefined,
      position: undefined,
      status: "withdrawn",
    })
  ).toBe("Unknown athlete · Withdrawn");
});

test("the screen title carries the target, with the session name apart", () => {
  expect(screenTitle({ athleteName: "Asha", position: "5A" })).toBe(
    "Asha · Target 5A"
  );
  expect(screenTitle({ athleteName: undefined, position: undefined })).toBe(
    "Scoring"
  );
});
