import { describe, expect, it } from "bun:test";

import { DEFAULT_LOCK_MINUTES, lockMinutes, shouldLock } from "./idle-lock";

const MINUTE = 60_000;

describe("auto-lock", () => {
  it("locks after 15 idle minutes by default", () => {
    expect(DEFAULT_LOCK_MINUTES).toBe(15);
    expect(shouldLock(0, 14 * MINUTE, DEFAULT_LOCK_MINUTES)).toBe(false);
    expect(shouldLock(0, 15 * MINUTE, DEFAULT_LOCK_MINUTES)).toBe(true);
  });

  it("counts from the last touch", () => {
    expect(shouldLock(10 * MINUTE, 24 * MINUTE, 15)).toBe(false);
  });

  it("honours a configured timeout", () => {
    expect(shouldLock(0, 5 * MINUTE, 5)).toBe(true);
  });

  it("keeps the setting between 5 and 60 minutes", () => {
    expect(lockMinutes(1)).toBe(5);
    expect(lockMinutes(500)).toBe(60);
    expect(lockMinutes(30)).toBe(30);
    expect(lockMinutes(Number.NaN)).toBe(15);
  });
});
