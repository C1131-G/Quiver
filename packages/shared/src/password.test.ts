import { describe, expect, test } from "bun:test";

import { passwordProblem } from "./password";

describe("password rules", () => {
  test("accept eight characters with a letter and a number", () => {
    expect(passwordProblem("archery8x")).toBeUndefined();
  });

  test("reject fewer than eight characters", () => {
    expect(passwordProblem("abc123")).toBe(
      "Password must be at least 8 characters."
    );
  });

  test("need a letter", () => {
    expect(passwordProblem("12345678")).toBe(
      "Password needs at least one letter."
    );
  });

  test("need a number", () => {
    expect(passwordProblem("abcdefgh")).toBe(
      "Password needs at least one number."
    );
  });

  test("stop at 72 characters, where bcrypt stops reading", () => {
    expect(passwordProblem(`a1${"x".repeat(71)}`)).toBe(
      "Password must be at most 72 characters."
    );
  });
});
