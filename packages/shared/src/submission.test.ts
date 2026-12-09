import { describe, expect, test } from "bun:test";

import {
  availableModes,
  canStartEnd,
  canSubmitEnd,
  canSubmitSession,
  entryModeLocked,
  missingArrows,
  modeForSession,
} from "./submission";

const end = (arrows: number, submitted = false) => ({
  arrows,
  arrowsPerEnd: 6,
  submitted,
});

describe("submitting a round", () => {
  test("needs exactly the configured number of arrows", () => {
    expect(canSubmitEnd(end(5))).toBe(false);
    expect(canSubmitEnd(end(6))).toBe(true);
    expect(canSubmitEnd(end(7))).toBe(false);
  });

  test("cannot be done twice", () => {
    expect(canSubmitEnd(end(6, true))).toBe(false);
  });
});

describe("starting a round", () => {
  const ends = [end(6, true), end(6), end(0)];

  test("round-wise waits for the previous round to be submitted", () => {
    expect(canStartEnd("round_wise", ends, 0)).toBe(true);
    expect(canStartEnd("round_wise", ends, 1)).toBe(true);
    expect(canStartEnd("round_wise", ends, 2)).toBe(false);
  });

  test("session-wise lets the coach enter rounds in any order", () => {
    expect(canStartEnd("session_wise", ends, 2)).toBe(true);
  });
});

describe("submitting a session", () => {
  test("counts every arrow still missing, rounds not yet started included", () => {
    expect(missingArrows([end(6), end(4), end(0)])).toBe(8);
  });

  test("session-wise is blocked while any arrow is missing", () => {
    expect(
      canSubmitSession({ ends: [end(6), end(5)], mode: "session_wise" })
    ).toBe(false);
    expect(
      canSubmitSession({ ends: [end(6), end(6)], mode: "session_wise" })
    ).toBe(true);
  });

  test("round-wise also needs every round submitted", () => {
    expect(
      canSubmitSession({ ends: [end(6, true), end(6)], mode: "round_wise" })
    ).toBe(false);
    expect(
      canSubmitSession({
        ends: [end(6, true), end(6, true)],
        mode: "round_wise",
      })
    ).toBe(true);
  });

  test("a withdrawn athlete never blocks the session", () => {
    expect(
      canSubmitSession({
        ends: [end(0)],
        mode: "session_wise",
        withdrawn: true,
      })
    ).toBe(true);
  });
});

describe("entry mode", () => {
  test("a plan that fixes a mode offers only that one", () => {
    expect(availableModes("round_wise")).toEqual(["round_wise"]);
    expect(availableModes("session_wise")).toEqual(["session_wise"]);
    expect(availableModes("coach_chooses")).toEqual([
      "round_wise",
      "session_wise",
    ]);
  });

  test("a fixed plan decides the mode, otherwise the coach's pick stands", () => {
    expect(modeForSession("round_wise")).toBe("round_wise");
    expect(modeForSession("coach_chooses", "session_wise")).toBe(
      "session_wise"
    );
    expect(modeForSession("coach_chooses")).toBeUndefined();
    expect(modeForSession()).toBeUndefined();
  });

  test("cannot be switched once an arrow is entered", () => {
    expect(entryModeLocked(0)).toBe(false);
    expect(entryModeLocked(1)).toBe(true);
  });
});
