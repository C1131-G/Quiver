import { test } from "@playwright/test";

import { expectInstantShell } from "./instant";

test("athletes commits its static shell under the instant lock", async ({
  page,
}) => {
  await expectInstantShell(page, "/athletes", "Athletes");
});
