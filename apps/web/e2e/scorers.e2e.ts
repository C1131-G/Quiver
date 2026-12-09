import { test } from "@playwright/test";

import { expectInstantShell } from "./instant";

test("scorers commits its static shell under the instant lock", async ({
  page,
}) => {
  await expectInstantShell(page, "/scorers", "Coaches");
});
