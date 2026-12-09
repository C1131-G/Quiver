import { test } from "@playwright/test";

import { expectInstantShell } from "./instant";

test("activity commits its static shell under the instant lock", async ({
  page,
}) => {
  await expectInstantShell(page, "/activity", "Activity");
});
