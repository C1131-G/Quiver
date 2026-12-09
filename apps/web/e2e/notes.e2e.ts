import { test } from "@playwright/test";

import { expectInstantShell } from "./instant";

test("notes commits its static shell under the instant lock", async ({
  page,
}) => {
  await expectInstantShell(page, "/notes", "Coach notes");
});
