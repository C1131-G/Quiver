import { instant } from "@next/playwright";
import { expect } from "@playwright/test";
import type { Page } from "@playwright/test";

const BASE_URL = "http://127.0.0.1:3210";

/**
 * Under the `instant()` lock the server serves only the static shell, so the
 * heading appearing proves the route commits without waiting on dynamic data.
 */
export const expectInstantShell = (page: Page, path: string, heading: string) =>
  instant(
    page,
    async () => {
      await page.goto(path);
      await expect(page.getByRole("heading", { name: heading })).toBeVisible();
    },
    { baseURL: BASE_URL }
  );
