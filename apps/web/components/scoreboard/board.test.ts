/// <reference types="bun" />

import { expect, test } from "bun:test";

import type { AthleteRow, SessionSummary } from "@/lib/supabase/table-rows";

import { buildBoard, countPlannedArrows, findLatestEnd } from "./board";
import type { LiveSession } from "./board";

const rounds = [
  { arrows_per_end: 6, distance_id: null, planned_ends: 6, round_no: 1 },
  { arrows_per_end: 3, distance_id: null, planned_ends: 4, round_no: 2 },
];

const athlete = (id: string, category = "Senior"): AthleteRow => ({
  aai_no: null,
  category: { name: category },
  category_id: 1,
  distance: { meters: 70 },
  distance_id: 1,
  event: null,
  event_id: 1,
  full_name: id,
  gender: "female",
  id,
  id_no: id,
  is_active: true,
  target_face: null,
  target_face_id: 1,
});

const session = (
  athleteId: string,
  startedAt = "2026-11-27T10:00:00Z"
): LiveSession => ({
  athlete_id: athleteId,
  category: null,
  id: `${athleteId} ${startedAt}`,
  rounds: [],
  started_at: startedAt,
});

const summary = (
  of: LiveSession,
  total: number,
  tens = 0,
  status: "completed" | "in_progress" = "in_progress"
): SessionSummary => ({
  arrows: 6,
  athlete_id: of.athlete_id,
  athlete_name: of.athlete_id,
  avg_arrow: null,
  category_id: 1,
  category_name: null,
  completed_at: null,
  correction_count: 0,
  distance_ids: [],
  event_id: 1,
  event_name: null,
  formats: "",
  gender: "female",
  id: of.id,
  id_no: of.athlete_id,
  max_points: 60,
  miss_count: 0,
  rounds: 1,
  scorer_id: null,
  scorer_name: null,
  session_date: "2026-11-27",
  session_type: "training",
  started_at: of.started_at,
  status,
  target_face_ids: [],
  template_id: null,
  ten_plus_x_count: tens,
  title: null,
  total_points: total,
  venue: "indoor",
  x_count: 0,
});

test("plans arrows across every round", () => {
  expect(countPlannedArrows(rounds)).toBe(48);
});

test("takes the newest end that has arrows, in shooting order", () => {
  const latest = findLatestEnd([
    {
      distance: { meters: 50 },
      ends: [
        { arrows: [{ arrow_no: 1, value: "7" }], end_no: 1 },
        {
          arrows: [
            { arrow_no: 2, value: "M" },
            { arrow_no: 1, value: "X" },
          ],
          end_no: 2,
        },
        { arrows: [], end_no: 3 },
      ],
      round_no: 1,
    },
    { distance: { meters: 30 }, ends: [], round_no: 2 },
  ]);
  expect(latest).toEqual({ meters: 50, values: ["X", "M"] });
});

test("shows each planned athlete once, started or not", () => {
  const shooting = session("asha");
  const board = buildBoard({
    athleteIds: ["asha", "bala"],
    athletes: [athlete("asha"), athlete("bala")],
    rounds,
    sessions: [shooting],
    summaries: [summary(shooting, 54)],
  });
  const rows = board.flatMap((group) => group.rows);
  expect(rows.map((row) => row.athleteId)).toEqual(["asha", "bala"]);
  expect(rows[1]).toMatchObject({
    maxPoints: 480,
    rank: undefined,
    status: "not_started",
    total: 0,
  });
});

test("the number of sessions multiplies what an athlete is due to shoot (§6.2)", () => {
  const [group] = buildBoard({
    athleteIds: ["asha"],
    athletes: [athlete("asha")],
    rounds,
    sessionCount: 2,
    sessions: [],
    summaries: [],
  });
  const single = buildBoard({
    athleteIds: ["asha"],
    athletes: [athlete("asha")],
    rounds,
    sessions: [],
    summaries: [],
  });
  expect(group?.rows[0]?.plannedArrows).toBe(
    2 * (single[0]?.rows[0]?.plannedArrows ?? 0)
  );
  expect(group?.rows[0]?.maxPoints).toBe(
    2 * (single[0]?.rows[0]?.maxPoints ?? 0)
  );
});

const shootingTwoEnds = (
  entryMode: "round_wise" | "session_wise",
  status: "completed" | "in_progress"
): LiveSession => ({
  ...session("asha"),
  entry_mode: entryMode,
  rounds: [
    {
      distance: null,
      ends: [
        {
          arrows: [{ arrow_no: 1, value: "X" }],
          end_no: 1,
          submitted_at: "2026-11-27T10:05:00Z",
        },
        {
          arrows: [{ arrow_no: 1, value: "9" }],
          end_no: 2,
          submitted_at: null,
        },
      ],
      round_no: 1,
    },
  ],
  status,
});

const rowOf = (live: LiveSession) =>
  buildBoard({
    athleteIds: ["asha"],
    athletes: [athlete("asha")],
    rounds,
    sessions: [live],
    summaries: [summary(live, 19, 1)],
  })[0]?.rows[0];

test("a round-wise session ranks only its submitted rounds (§7.3)", () => {
  expect(rowOf(shootingTwoEnds("round_wise", "in_progress"))).toMatchObject({
    arrows: 1,
    total: 10,
    xs: 1,
  });
});

test("a session-wise session ranks only once completed", () => {
  expect(rowOf(shootingTwoEnds("session_wise", "in_progress"))).toMatchObject({
    arrows: 0,
    total: 0,
  });
  expect(rowOf(shootingTwoEnds("session_wise", "completed"))).toMatchObject({
    arrows: 2,
    total: 19,
  });
});

test("ranks by total then 10+X, sharing equal ranks", () => {
  const scores = new Map([
    ["a", { tens: 1, total: 50 }],
    ["b", { tens: 2, total: 55 }],
    ["c", { tens: 2, total: 55 }],
    ["d", { tens: 3, total: 55 }],
  ]);
  const ids = [...scores.keys()];
  const sessions = ids.map((id) => session(id));
  const [group] = buildBoard({
    athleteIds: ids,
    athletes: ids.map((id) => athlete(id)),
    rounds,
    sessions,
    summaries: ids.map((id) => {
      const score = scores.get(id);
      return summary(session(id), score?.total ?? 0, score?.tens);
    }),
  });
  expect(group?.rows.map((row) => [row.athleteId, row.rank])).toEqual([
    ["d", 1],
    ["b", 2],
    ["c", 2],
    ["a", 4],
  ]);
});

test("splits categories and uses the newest session", () => {
  const old = session("asha", "2026-11-27T08:00:00Z");
  const current = session("asha", "2026-11-27T09:00:00Z");
  const board = buildBoard({
    athleteIds: ["asha", "bala"],
    athletes: [athlete("asha"), athlete("bala", "Junior")],
    rounds,
    sessions: [current, old],
    summaries: [summary(old, 10), summary(current, 60, 6, "completed")],
  });
  expect(board.map((group) => group.category)).toEqual(["Junior", "Senior"]);
  expect(board[1]?.rows[0]).toMatchObject({ status: "completed", total: 60 });
});
