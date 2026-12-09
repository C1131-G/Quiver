import { test } from "@playwright/test";

import { expectInstantShell } from "./instant";

test("settings commits its static shell under the instant lock", async ({
  page,
}) => {
  await expectInstantShell(page, "/settings", "Settings");
});
