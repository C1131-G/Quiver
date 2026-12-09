/// <reference types="bun" />

import { expect, test } from "bun:test";

import { scoreRound } from "@workspace/shared/scorecard";

import { summaryRows } from "./session-summary";

const plan = { arrowsPerEnd: 3, plannedEnds: 3 };
const shot = (endNo: number, values: string[]) => ({
  arrows: values.map((value, index) => ({ arrowNo: index + 1, value })),
  endNo,
});

test("each planned round shows its total and whether it is complete", () => {
  const score = scoreRound(plan, [
    shot(1, ["X", "10", "9"]),
    shot(2, ["8", "M"]),
  ]);
  expect(summaryRows([{ round: { round_no: 1 }, score }])).toEqual([
    { complete: true, label: "Round 1", total: 29 },
    { complete: false, label: "Round 2", total: 8 },
    { complete: false, label: "Round 3", total: 0 },
  ]);
});

test("a session with several rounds labels the block", () => {
  const score = scoreRound({ arrowsPerEnd: 3, plannedEnds: 1 }, [
    shot(1, ["9", "9", "9"]),
  ]);
  const rows = summaryRows([
    { round: { round_no: 1 }, score },
    { round: { round_no: 2 }, score },
  ]);
  expect(rows.map((row) => row.label)).toEqual([
    "Block 1 · Round 1",
    "Block 2 · Round 1",
  ]);
});
