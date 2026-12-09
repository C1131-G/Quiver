import { describe, expect, it } from "bun:test";

import { isTrusted, trustDeadline } from "./trusted-device";

const NOW = new Date("2026-12-09T08:00:00.000Z");

describe("trusted device window", () => {
  it("keeps a remembered device signed in for 30 days", () => {
    expect(trustDeadline(NOW, true)).toBe("2027-01-08T08:00:00.000Z");
  });

  it("ends an unremembered session after 12 hours", () => {
    expect(trustDeadline(NOW, false)).toBe("2026-12-09T20:00:00.000Z");
  });

  it("is trusted until the deadline and not after", () => {
    const deadline = trustDeadline(NOW, false);
    expect(isTrusted(deadline, new Date("2026-12-09T19:59:59.000Z"))).toBe(
      true
    );
    expect(isTrusted(deadline, new Date("2026-12-09T20:00:00.000Z"))).toBe(
      false
    );
  });

  it("trusts a session saved before this rule existed", () => {
    expect(isTrusted(undefined, NOW)).toBe(true);
  });
});
