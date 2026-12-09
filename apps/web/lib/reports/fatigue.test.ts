/// <reference types="bun" />

import { expect, test } from "bun:test";

import { FATIGUE_DROP_POINTS, fatigueReport } from "./fatigue";

const ends = (...totals: number[]) =>
  totals.map((total, index) => ({ arrows: 6, endNo: index + 1, total }));

test("averages the first and second half of the ends per arrow", () => {
  const report = fatigueReport(ends(54, 54, 48, 48));
  expect(report.firstHalf).toBe(9);
  expect(report.secondHalf).toBe(8);
  expect(report.drop).toBe(1);
});

test("flags a drop of at least the threshold as possible fatigue", () => {
  expect(FATIGUE_DROP_POINTS).toBe(0.5);
  expect(fatigueReport(ends(54, 54, 48, 48)).flagged).toBe(true);
  expect(fatigueReport(ends(54, 54, 52, 52)).flagged).toBe(false);
});

test("an improving athlete is not flagged", () => {
  const report = fatigueReport(ends(48, 48, 54, 54));
  expect(report.drop).toBe(-1);
  expect(report.flagged).toBe(false);
});

test("needs at least two ends to compare", () => {
  expect(fatigueReport(ends(54)).flagged).toBe(false);
  expect(fatigueReport([]).drop).toBe(0);
});
