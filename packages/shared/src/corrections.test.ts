import { describe, expect, test } from "bun:test";

import { readCorrectionRequest } from "./corrections";

const base = {
  currentValue: "9",
  lowestScore: 1,
  proposedValue: "10",
  reason: "  Keyed the wrong ring ",
};

describe("a correction request", () => {
  test("is accepted with a trimmed reason", () => {
    expect(readCorrectionRequest(base)).toEqual({
      ok: true,
      request: { proposedValue: "10", reason: "Keyed the wrong ring" },
    });
  });

  test("needs a reason", () => {
    expect(readCorrectionRequest({ ...base, reason: "   " })).toEqual({
      error: "Say why the score should change.",
      ok: false,
    });
  });

  test("keeps the reason within 500 characters", () => {
    expect(readCorrectionRequest({ ...base, reason: "x".repeat(501) }).ok).toBe(
      false
    );
  });

  test("must change the score", () => {
    expect(readCorrectionRequest({ ...base, proposedValue: "9" })).toEqual({
      error: "Choose a different score.",
      ok: false,
    });
  });

  test("must be a score the target face has", () => {
    expect(
      readCorrectionRequest({ ...base, lowestScore: 5, proposedValue: "3" })
    ).toEqual({ error: "That score is not on this target face.", ok: false });
    expect(readCorrectionRequest({ ...base, proposedValue: "Q" }).ok).toBe(
      false
    );
  });
});
