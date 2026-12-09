import { test } from "@playwright/test";

import { expectInstantShell } from "./instant";

test("corrections commits its static shell under the instant lock", async ({
  page,
}) => {
  await expectInstantShell(page, "/corrections", "Corrections");
});
