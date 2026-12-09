import { test } from "@playwright/test";

import { expectInstantShell } from "./instant";

test("schedule commits its static shell under the instant lock", async ({
  page,
}) => {
  await expectInstantShell(page, "/schedule", "Schedule");
});
