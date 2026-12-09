/// <reference types="bun" />

import { expect, test } from "bun:test";

import type { TemplateDraft } from "./template-form";
import { ATHLETE_OWN, draftOf, readTemplateDraft } from "./template-form";
import type { TemplateRow } from "./use-templates";

const ATHLETE = "3f1c6a52-8d7e-4b1a-9c2d-5e6f7a8b9c0d";

const COACH = "7b2e4c10-1a2b-4c3d-8e4f-0a1b2c3d4e5f";

const valid: TemplateDraft = {
  arrowOrder: "sorted",
  athleteIds: [ATHLETE],
  coachIds: [COACH],
  eventId: ATHLETE_OWN,
  positions: { [ATHLETE]: " 5a " },
  publish: true,
  rounds: [
    {
      arrowsPerEnd: 6,
      distanceId: ATHLETE_OWN,
      key: "a",
      plannedEnds: 6,
      targetFaceId: ATHLETE_OWN,
    },
    {
      arrowsPerEnd: 3,
      distanceId: "2",
      key: "b",
      plannedEnds: 10,
      targetFaceId: "4",
    },
  ],
  sessionCount: 2,
  sessionDate: "2026-10-03",
  sessionType: "competition",
  startTime: "07:30",
  submissionMode: "round_wise",
  title: "  State trials ",
  venue: "outdoor",
};

test("a complete plan becomes what the database takes, trimmed", () => {
  expect(readTemplateDraft(valid)).toEqual({
    input: {
      athleteIds: [ATHLETE],
      coachIds: [COACH],
      positions: { [ATHLETE]: "5A" },
      rounds: [
        {
          arrows_per_end: 6,
          distance_id: null,
          planned_ends: 6,
          target_face_id: null,
        },
        {
          arrows_per_end: 3,
          distance_id: 2,
          planned_ends: 10,
          target_face_id: 4,
        },
      ],
      sessionDate: "2026-10-03",
      sessionType: "competition",
      setup: {
        arrow_order: "sorted",
        event_id: null,
        publish: true,
        session_count: 2,
        start_time: "07:30",
        submission_mode: "round_wise",
      },
      title: "State trials",
      venue: "outdoor",
    },
    ok: true,
  });
});

test("a plan needs a title, an athlete and a round", () => {
  expect(readTemplateDraft({ ...valid, title: "  " })).toMatchObject({
    error: "Title is required.",
  });
  expect(readTemplateDraft({ ...valid, athleteIds: [] })).toMatchObject({
    error: "Choose at least one athlete.",
  });
  expect(readTemplateDraft({ ...valid, rounds: [] })).toMatchObject({
    error: "Add at least one round.",
  });
});

test("a round stays within what the database allows", () => {
  const [first] = valid.rounds;
  if (!first) {
    throw new Error("The plan has no round");
  }
  expect(
    readTemplateDraft({ ...valid, rounds: [{ ...first, plannedEnds: 37 }] }).ok
  ).toBe(false);
  expect(
    readTemplateDraft({ ...valid, rounds: [{ ...first, arrowsPerEnd: 0 }] }).ok
  ).toBe(false);
});

test("editing starts from the saved plan, athlete's own as empty", () => {
  const saved = {
    arrow_order: "as_entered",
    athletes: [{ athlete_id: ATHLETE, target_position: "12B" }],
    coaches: [{ coach_id: COACH }],
    event_id: 2,
    id: "t1",
    published_at: "2026-10-01T00:00:00Z",
    rounds: [
      {
        arrows_per_end: 3,
        distance_id: null,
        planned_ends: 10,
        round_no: 1,
        target_face_id: 4,
      },
    ],
    session_count: 3,
    session_date: "2026-10-03",
    session_type: "training",
    sessions: [],
    start_time: "14:00:00",
    submission_mode: "session_wise",
    title: "Club night",
    venue: "indoor",
  } satisfies TemplateRow;
  const draft = draftOf(saved, "2026-09-24");
  expect(draft.rounds).toMatchObject([
    { distanceId: ATHLETE_OWN, targetFaceId: "4" },
  ]);
  expect(draft).toMatchObject({
    arrowOrder: "as_entered",
    athleteIds: [ATHLETE],
    coachIds: [COACH],
    eventId: "2",
    positions: { [ATHLETE]: "12B" },
    publish: true,
    sessionCount: 3,
    sessionDate: "2026-10-03",
    startTime: "14:00",
    submissionMode: "session_wise",
    title: "Club night",
  });
});

test("a target position is a number then A to D", () => {
  expect(
    readTemplateDraft({ ...valid, positions: { [ATHLETE]: "5E" } }).ok
  ).toBe(false);
  expect(
    readTemplateDraft({ ...valid, positions: { [ATHLETE]: "  " } })
  ).toMatchObject({ input: { positions: {} }, ok: true });
});

test("positions of athletes taken off the plan are dropped", () => {
  const other = "9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d";
  const read = readTemplateDraft({
    ...valid,
    positions: { [ATHLETE]: "5A", [other]: "6B" },
  });
  expect(read).toMatchObject({ input: { positions: { [ATHLETE]: "5A" } } });
});

test("a plan needs at least one session and a real start time", () => {
  expect(readTemplateDraft({ ...valid, sessionCount: 0 }).ok).toBe(false);
  expect(readTemplateDraft({ ...valid, startTime: "25:00" }).ok).toBe(false);
  expect(readTemplateDraft({ ...valid, startTime: "" })).toMatchObject({
    input: { setup: { start_time: null } },
    ok: true,
  });
});
