import { test } from "@playwright/test";

import { expectInstantShell } from "./instant";

test("dashboard commits its static shell under the instant lock", async ({
  page,
}) => {
  await expectInstantShell(page, "/dashboard", "Performance");
});
