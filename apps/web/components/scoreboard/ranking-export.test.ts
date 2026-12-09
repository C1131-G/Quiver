/// <reference types="bun" />

import { expect, test } from "bun:test";

import type { BoardCategory } from "./board";
import { RANKING_HEADER, rankingLines } from "./ranking-export";

const board: BoardCategory[] = [
  {
    category: "Senior",
    rows: [
      {
        arrows: 30,
        athleteId: "a",
        distance: "70 m",
        latestEnd: [],
        maxPoints: 300,
        name: "Asha",
        plannedArrows: 30,
        rank: 1,
        status: "completed",
        tens: 12,
        total: 270,
        xs: 4,
      },
      {
        arrows: 0,
        athleteId: "b",
        distance: "70 m",
        latestEnd: [],
        maxPoints: 300,
        name: "Ravi",
        plannedArrows: 30,
        rank: undefined,
        status: "not_started",
        tens: 0,
        total: 0,
        xs: 0,
      },
    ],
  },
];

test("lists rank, tie-break columns and average for each athlete", () => {
  expect(RANKING_HEADER).toEqual([
    "Category",
    "Rank",
    "Athlete",
    "Total",
    "10+X",
    "X",
    "Arrows",
    "Average",
  ]);
  expect(rankingLines(board)[0]).toEqual([
    "Senior",
    "1",
    "Asha",
    "270",
    "12",
    "4",
    "30",
    "9.00",
  ]);
});

test("an athlete yet to start has no rank", () => {
  expect(rankingLines(board)[1]?.[1]).toBe("");
});
