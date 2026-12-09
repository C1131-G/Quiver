/// <reference types="bun" />

import { expect, test } from "bun:test";

import { lockedMessage, wrongPasswordMessage } from "./sign-in-messages";

const now = new Date("2026-12-09T07:00:00Z");

test("a wrong password says how many attempts are left", () => {
  expect(wrongPasswordMessage(3)).toBe(
    "User ID or password is incorrect. 3 attempts left."
  );
  expect(wrongPasswordMessage(1)).toBe(
    "User ID or password is incorrect. 1 attempt left."
  );
});

test("the last wrong password locks the account", () => {
  expect(wrongPasswordMessage(0)).toBe(
    "User ID or password is incorrect. This account is locked for 15 minutes."
  );
});

test("a locked account says when to try again", () => {
  expect(lockedMessage("2026-12-09T07:14:30Z", now)).toBe(
    "This account is locked. Try again in 15 minutes, or ask your admin to unlock it."
  );
  expect(lockedMessage("2026-12-09T07:00:20Z", now)).toBe(
    "This account is locked. Try again in 1 minute, or ask your admin to unlock it."
  );
});
