/// <reference types="bun" />

import { expect, test } from "bun:test";

import { buildRankings } from "./rankings";

const session = (id: string, status = "in_progress") => ({
  athleteName: `Athlete ${id}`,
  id,
  status,
});

const arrows = (sessionId: string, values: string[]) =>
  values.map((value) => ({ sessionId, value }));

test("ranks sessions by total, then 10+X, then X", () => {
  const rows = buildRankings(
    [session("a"), session("b"), session("c")],
    [
      ...arrows("a", ["9", "9", "9"]),
      ...arrows("b", ["10", "9", "8"]),
      ...arrows("c", ["X", "9", "8"]),
    ]
  );
  expect(rows.map((row) => `${row.athleteName}:${row.rank}`)).toEqual([
    "Athlete c:1",
    "Athlete b:2",
    "Athlete a:3",
  ]);
  expect(rows[0]).toMatchObject({ arrows: 3, tens: 1, total: 27, xs: 1 });
});

test("a withdrawn athlete is listed last without a rank", () => {
  const rows = buildRankings(
    [session("a", "withdrawn"), session("b")],
    [...arrows("a", ["10", "10"]), ...arrows("b", ["5"])]
  );
  expect(rows.map((row) => row.rank)).toEqual([1, undefined]);
  expect(rows[1]?.status).toBe("withdrawn");
});

test("fills in other coaches' athletes from the server, never over the phone's own", () => {
  const rows = buildRankings([session("a")], arrows("a", ["9", "9"]), [
    {
      arrows: 2,
      athleteName: "Athlete a",
      sessionId: "a",
      tens: 0,
      total: 99,
      xs: 0,
    },
    {
      arrows: 2,
      athleteName: "Other",
      sessionId: "z",
      tens: 2,
      total: 20,
      xs: 0,
    },
  ]);
  expect(
    rows.map((row) => `${row.athleteName}:${row.total}:${row.rank}`)
  ).toEqual(["Other:20:1", "Athlete a:18:2"]);
});

test("a cancelled session is left out", () => {
  expect(buildRankings([session("a", "cancelled")], [])).toEqual([]);
});

test("a session with no arrows yet is not ranked", () => {
  const [row] = buildRankings([session("a")], []);
  expect(row?.rank).toBeUndefined();
});
