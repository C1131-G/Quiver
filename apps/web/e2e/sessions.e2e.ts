import { test } from "@playwright/test";

import { expectInstantShell } from "./instant";

test("sessions commits its static shell under the instant lock", async ({
  page,
}) => {
  await expectInstantShell(page, "/sessions", "Sessions");
});
