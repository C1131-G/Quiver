/// <reference types="bun" />

import { expect, test } from "bun:test";

import type { Athlete, SessionTemplate } from "@/db/rows";

import {
  distanceLabel,
  groupTemplates,
  roundsLabel,
  sessionsFromTemplate,
  startedAthletes,
  templateStatus,
  timeLabel,
} from "./scheduled-sessions";

const template: SessionTemplate = {
  athlete_ids: ["a1", "a2"],
  id: "t1",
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
      distance_id: 9,
      planned_ends: 10,
      round_no: 2,
      target_face_id: null,
    },
  ],
  session_date: "2026-10-03",
  session_type: "competition",
  title: "State trials",
  venue: "outdoor",
};

const athlete = (id: string, distanceId: number, faceId: number): Athlete => ({
  category_id: 1,
  distance_id: distanceId,
  event_id: 1,
  full_name: `Athlete ${id}`,
  id,
  id_no: id,
  target_face_id: faceId,
});

test("each athlete shoots the plan at their own distance where none is set", () => {
  const [first, second] = sessionsFromTemplate(
    template,
    [athlete("a1", 3, 4), athlete("a2", 5, 6)],
    "scorer"
  );
  expect(first?.rounds).toEqual([
    { arrowsPerEnd: 6, distanceId: 3, plannedEnds: 6, targetFaceId: 4 },
    { arrowsPerEnd: 3, distanceId: 9, plannedEnds: 10, targetFaceId: 4 },
  ]);
  expect(second?.rounds.map((round) => round.distanceId)).toEqual([5, 9]);
  expect(first).toMatchObject({
    scorerId: "scorer",
    sessionDate: "2026-10-03",
    sessionType: "competition",
    templateId: "t1",
    title: "State trials",
    venue: "outdoor",
  });
});

test("the number of sessions repeats the plan's rounds in order (§6.2)", () => {
  const [first] = sessionsFromTemplate(
    { ...template, session_count: 2 },
    [athlete("a1", 3, 4)],
    "scorer"
  );
  expect(first?.rounds.map((round) => round.plannedEnds)).toEqual([
    6, 10, 6, 10,
  ]);
});

test("a plan without a session count is shot once", () => {
  const [first] = sessionsFromTemplate(
    template,
    [athlete("a1", 3, 4)],
    "scorer"
  );
  expect(first?.rounds).toHaveLength(2);
});

const roundAt = (roundNo: number, distanceId: number | null) => ({
  arrows_per_end: 6,
  distance_id: distanceId,
  planned_ends: 6,
  round_no: roundNo,
  target_face_id: null,
});
const lookup = [
  { id: 9, meters: 50 },
  { id: 3, meters: 70 },
];

test("the card names the plan's distances once each (§8.2)", () => {
  expect(
    distanceLabel(
      { rounds: [roundAt(1, 3), roundAt(2, 9), roundAt(3, 9)] },
      lookup
    )
  ).toBe("70 m + 50 m");
});

test("rounds at the athlete's own distance name none", () => {
  expect(distanceLabel({ rounds: [roundAt(1, null)] }, lookup)).toBe("");
});

test("a cancelled session lets the athlete start the plan again", () => {
  const started = startedAthletes(
    [
      { athlete_id: "a1", status: "in_progress", template_id: "t1" },
      { athlete_id: "a2", status: "cancelled", template_id: "t1" },
      { athlete_id: "a3", status: "completed", template_id: "other" },
      // Stored before sessions carried a template.
      { athlete_id: "a4", status: "in_progress" },
    ],
    "t1"
  );
  expect([...started]).toEqual(["a1"]);
});

const planned = (overrides: Partial<SessionTemplate>): SessionTemplate => ({
  ...template,
  ...overrides,
});

test("a card shows rounds by arrows and the time of day", () => {
  expect(roundsLabel(template)).toBe("6 × 6 + 10 × 3");
  expect(
    timeLabel(planned({ start_time: "07:30:00", time_of_day: "FN" }))
  ).toBe("07:30 FN");
  expect(timeLabel(template)).toBe("");
});

const status = (sessions: { athlete_id: string; status: string }[]) =>
  templateStatus(template, sessions);

test("a plan's status follows its athletes' sessions", () => {
  expect(status([])).toBe("not_started");
  expect(status([{ athlete_id: "a1", status: "in_progress" }])).toBe(
    "in_progress"
  );
  expect(status([{ athlete_id: "a1", status: "completed" }])).toBe(
    "in_progress"
  );
  expect(
    status([
      { athlete_id: "a1", status: "completed" },
      { athlete_id: "a2", status: "withdrawn" },
    ])
  ).toBe("submitted");
  expect(
    status([
      { athlete_id: "a1", status: "cancelled" },
      { athlete_id: "a2", status: "cancelled" },
    ])
  ).toBe("not_started");
});

test("plans group into today, upcoming and completed", () => {
  const today = planned({ id: "today", session_date: "2026-12-09" });
  const later = planned({ id: "later", session_date: "2026-12-12" });
  const overdue = planned({ id: "overdue", session_date: "2026-12-01" });
  const done = planned({ id: "done", session_date: "2026-12-01" });
  const sessions = [
    { athlete_id: "a1", status: "completed", template_id: "done" },
    { athlete_id: "a2", status: "completed", template_id: "done" },
  ];
  const groups = groupTemplates(
    [later, done, overdue, today],
    sessions,
    "2026-12-09"
  );
  expect(groups.today.map((row) => row.template.id)).toEqual([
    "overdue",
    "today",
  ]);
  expect(groups.upcoming.map((row) => row.template.id)).toEqual(["later"]);
  expect(groups.completed.map((row) => row.template.id)).toEqual(["done"]);
  expect(groups.completed[0]?.status).toBe("submitted");
});
