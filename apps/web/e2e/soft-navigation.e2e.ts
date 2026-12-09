import { instant } from "@next/playwright";
import { expect, test } from "@playwright/test";

test("soft navigation lands on the shared shell instantly", async ({
  page,
}) => {
  await page.goto("/sessions");
  await expect(page.getByRole("heading", { name: "Sessions" })).toBeVisible();
  await instant(page, async () => {
    await page.getByRole("link", { name: "Performance" }).click();
    await expect(
      page.getByRole("heading", { name: "Performance" })
    ).toBeVisible();
  });
  await expect(page).toHaveURL(/\/dashboard/u);
});
