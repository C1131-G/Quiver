/// <reference types="bun" />

import { expect, test } from "bun:test";

import { arrowStamp } from "./arrow-stamp";

const NOW = new Date("2026-12-09T08:00:00.000Z");

test("labels an arrow with its device, mode and time", () => {
  expect(arrowStamp("phone-1", "round_wise", NOW)).toEqual({
    device_id: "phone-1",
    entered_at: "2026-12-09T08:00:00.000Z",
    entry_mode: "round_wise",
  });
});

test("leaves the mode empty while the coach has not chosen", () => {
  expect(arrowStamp("phone-1", undefined, NOW).entry_mode).toBeNull();
});
