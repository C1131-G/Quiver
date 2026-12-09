import { test } from "@playwright/test";

import { expectInstantShell } from "./instant";

test("trash commits its static shell under the instant lock", async ({
  page,
}) => {
  await expectInstantShell(page, "/trash", "Trash");
});
