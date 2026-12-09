import { test } from "@playwright/test";

import { expectInstantShell } from "./instant";

test("compare commits its static shell under the instant lock", async ({
  page,
}) => {
  await expectInstantShell(page, "/compare", "Compare");
});
