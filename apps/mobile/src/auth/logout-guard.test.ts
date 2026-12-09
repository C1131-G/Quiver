import { describe, expect, it } from "bun:test";

import { logoutWarning } from "./logout-guard";

describe("logout warning", () => {
  it("needs no warning when everything is sent", () => {
    expect(logoutWarning(0)).toBeUndefined();
  });

  it("counts unsent ends and says the scores stay on the phone", () => {
    expect(logoutWarning(1)).toContain("1 end");
    expect(logoutWarning(3)).toContain("3 ends");
    expect(logoutWarning(3)).toContain("stay on this phone");
  });
});
