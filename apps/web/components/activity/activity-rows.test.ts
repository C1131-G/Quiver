/// <reference types="bun" />

import { expect, test } from "bun:test";

import type { ActivityRow } from "./activity-rows";
import { activityCsvRows, describeActivity } from "./activity-rows";

const change: ActivityRow = {
  at: "2026-12-09T07:30:00+00:00",
  detail: {
    arrow_no: 2,
    end_no: 3,
    new_value: "10",
    old_value: "9",
    round_no: 1,
  },
  device_id: null,
  event: "score_changed",
  id: 1,
  login_id: "admin1",
};

test("describes a score change with its place", () => {
  expect(describeActivity(change)).toBe("9 → 10 (round 1, end 3, arrow 2)");
});

test("other events need no description", () => {
  expect(describeActivity({ ...change, event: "login" })).toBe("");
});

test("exports user, event and device for each row", () => {
  const [line] = activityCsvRows([
    { ...change, detail: {}, device_id: "phone-1", event: "login_failed" },
  ]);
  expect(line?.slice(2)).toEqual(["admin1", "Wrong password", "phone-1", ""]);
});
