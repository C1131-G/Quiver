/// <reference types="bun" />

import { expect, test } from "bun:test";

import type { GateCard } from "./entry-gate";
import {
  endProgressOf,
  firstOpenEndNo,
  gateEnd,
  roundButtonFor,
  sessionCanBeSubmitted,
} from "./entry-gate";

/** A round of `planned` ends of 6 arrows; `ends` gives arrows shot and whether submitted. */
const card = (
  planned: number,
  ends: Record<number, { arrows: number; submitted?: boolean }>
): GateCard => ({
  ends: new Map(
    Object.entries(ends).map(([endNo, { arrows, submitted }]) => [
      Number(endNo),
      {
        arrows: Array.from({ length: arrows }, (_, index) => index + 1),
        end: { submitted_at: submitted ? "2026-12-09T07:00:00Z" : null },
      },
    ])
  ),
  round: { arrows_per_end: 6, planned_ends: planned },
});

test("every planned end is listed, started or not", () => {
  const progress = endProgressOf([
    card(3, { 1: { arrows: 6, submitted: true } }),
  ]);
  expect(progress).toEqual([
    { arrows: 6, arrowsPerEnd: 6, submitted: true },
    { arrows: 0, arrowsPerEnd: 6, submitted: false },
    { arrows: 0, arrowsPerEnd: 6, submitted: false },
  ]);
});

test("round-wise stays on a full end until it is submitted", () => {
  const round = card(3, {
    1: { arrows: 6, submitted: true },
    2: { arrows: 6 },
  });
  expect(firstOpenEndNo("round_wise", round)).toBe(2);
  expect(firstOpenEndNo("session_wise", round)).toBe(3);
});

test("round-wise has no open end once all are submitted", () => {
  const done = card(1, { 1: { arrows: 6, submitted: true } });
  expect(firstOpenEndNo("round_wise", done)).toBeNull();
});

test("round-wise locks submitted ends and ends ahead of the open one", () => {
  const cards = [card(3, { 1: { arrows: 6, submitted: true } })];
  expect(gateEnd("round_wise", cards, 0, 1)).toBe("submitted");
  expect(gateEnd("round_wise", cards, 0, 2)).toBe("open");
  expect(gateEnd("round_wise", cards, 0, 3)).toBe("blocked");
});

test("session-wise never locks an end before submission", () => {
  const cards = [card(3, { 1: { arrows: 6 } })];
  expect(gateEnd("session_wise", cards, 0, 3)).toBe("open");
});

test("a session is submitted only when the rules allow", () => {
  const partial = [card(2, { 1: { arrows: 6 }, 2: { arrows: 4 } })];
  expect(sessionCanBeSubmitted("session_wise", partial)).toBe(false);
  const full = [card(2, { 1: { arrows: 6 }, 2: { arrows: 6 } })];
  expect(sessionCanBeSubmitted("session_wise", full)).toBe(true);
  expect(sessionCanBeSubmitted("round_wise", full)).toBe(false);
});

test("the round button follows the end's state", () => {
  const base = { mode: "round_wise" as const, readOnly: false };
  expect(roundButtonFor({ ...base, gate: "open", targetFull: true })).toBe(
    "submit"
  );
  expect(roundButtonFor({ ...base, gate: "open", targetFull: false })).toBe(
    undefined
  );
  expect(roundButtonFor({ ...base, gate: "submitted", targetFull: true })).toBe(
    "reopen"
  );
  expect(roundButtonFor({ ...base, gate: "blocked", targetFull: true })).toBe(
    undefined
  );
  expect(
    roundButtonFor({
      gate: "open",
      mode: "session_wise",
      readOnly: false,
      targetFull: true,
    })
  ).toBe(undefined);
  expect(
    roundButtonFor({ ...base, gate: "open", readOnly: true, targetFull: true })
  ).toBe(undefined);
});
