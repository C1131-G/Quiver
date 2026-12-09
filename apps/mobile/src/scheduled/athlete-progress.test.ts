/// <reference types="bun" />

import { expect, test } from "bun:test";

import type { SessionTemplate } from "@/db/rows";

import { progressByAthlete } from "./athlete-progress";

const template: Pick<SessionTemplate, "rounds" | "session_count"> = {
  rounds: [
    {
      arrows_per_end: 6,
      distance_id: null,
      planned_ends: 6,
      round_no: 1,
      target_face_id: null,
    },
    {
      arrows_per_end: 3,
      distance_id: null,
      planned_ends: 10,
      round_no: 2,
      target_face_id: null,
    },
  ],
};

test("shows the current round, running total and progress (§8.3)", () => {
  const progress = progressByAthlete(template, [
    { athlete_id: "a1", round_no: 1, value: "X" },
    { athlete_id: "a1", round_no: 1, value: "9" },
    { athlete_id: "a1", round_no: 2, value: "M" },
    { athlete_id: "a2", round_no: 1, value: "7" },
  ]);
  // 36 + 30 planned arrows.
  expect(progress.get("a1")).toEqual({
    arrowsShot: 3,
    currentRound: 2,
    plannedArrows: 66,
    total: 19,
  });
  expect(progress.get("a2")).toMatchObject({ currentRound: 1, total: 7 });
  expect(progress.has("a3")).toBe(false);
});

test("repeated sessions extend the plan", () => {
  const progress = progressByAthlete({ ...template, session_count: 2 }, [
    { athlete_id: "a1", round_no: 3, value: "10" },
  ]);
  expect(progress.get("a1")).toMatchObject({
    currentRound: 3,
    plannedArrows: 132,
  });
});
