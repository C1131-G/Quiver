/// <reference types="bun" />

import { expect, test } from "bun:test";

import { correctableArrows } from "./correction-arrows";

const arrow = (id: string, arrowNo: number, value: string) => ({
  arrow_no: arrowNo,
  id,
  value,
});

test("lists every arrow with where it was shot, in shooting order", () => {
  const rows = correctableArrows([
    {
      ends: new Map([
        [2, { arrows: [arrow("c", 1, "8")] }],
        [1, { arrows: [arrow("b", 2, "9"), arrow("a", 1, "X")] }],
      ]),
      lowestScore: 1,
      round: { round_no: 1 },
    },
  ]);
  expect(rows).toEqual([
    { id: "a", label: "Round 1 · arrow 1", lowestScore: 1, value: "X" },
    { id: "b", label: "Round 1 · arrow 2", lowestScore: 1, value: "9" },
    { id: "c", label: "Round 2 · arrow 1", lowestScore: 1, value: "8" },
  ]);
});

test("a session with several blocks names the block", () => {
  const rows = correctableArrows([
    {
      ends: new Map([[1, { arrows: [arrow("a", 1, "9")] }]]),
      lowestScore: 5,
      round: { round_no: 2 },
    },
  ]);
  expect(rows[0]?.label).toBe("Round 1 · arrow 1");
  const two = correctableArrows([
    { ends: new Map(), lowestScore: 1, round: { round_no: 1 } },
    {
      ends: new Map([[1, { arrows: [arrow("a", 1, "9")] }]]),
      lowestScore: 5,
      round: { round_no: 2 },
    },
  ]);
  expect(two[0]?.label).toBe("Block 2 · Round 1 · arrow 1");
});
