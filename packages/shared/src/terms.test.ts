import { describe, expect, test } from "bun:test";

import {
  COACH_LABEL,
  COACH_LABEL_PLURAL,
  ROUND_LABEL,
  SESSION_LABEL,
} from "./terms";

describe("coach spec terminology", () => {
  test("a coach is what the spec says, not the internal scorer role", () => {
    expect(COACH_LABEL).toBe("Coach");
    expect(COACH_LABEL_PLURAL).toBe("Coaches");
  });

  test("a spec round is what the database stores as an end", () => {
    expect(ROUND_LABEL).toBe("Round");
  });

  test("labels never use the retired product wording", () => {
    for (const label of [
      COACH_LABEL,
      COACH_LABEL_PLURAL,
      ROUND_LABEL,
      SESSION_LABEL,
    ]) {
      expect(label.toLowerCase()).not.toContain("scorer");
      expect(label.toLowerCase()).not.toContain("coach app");
    }
  });
});
