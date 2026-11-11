/// <reference types="bun" />

import { expect, test } from "bun:test";

import { syncStatusLabel } from "./sync-status-label";

test("reports a failed server check when no scores are queued", () => {
  expect(
    syncStatusLabel({
      online: true,
      phase: "retrying",
      waitingEnds: 0,
      waitingSessions: 0,
    })
  ).toBe("Can't reach the server · all scores sent");
});

test("shows server checking while a clean sync is running", () => {
  expect(
    syncStatusLabel({
      online: true,
      phase: "sending",
      waitingEnds: 0,
      waitingSessions: 0,
    })
  ).toBe("Checking with the server…");
});

test("counts waiting ends while offline", () => {
  expect(
    syncStatusLabel({
      online: false,
      phase: "idle",
      waitingEnds: 2,
      waitingSessions: 1,
    })
  ).toBe("Offline · 2 ends waiting to send");
});

test("reports a settled sync only when idle", () => {
  expect(
    syncStatusLabel({
      online: true,
      phase: "idle",
      waitingEnds: 0,
      waitingSessions: 0,
    })
  ).toBe("All scores sent");
});
