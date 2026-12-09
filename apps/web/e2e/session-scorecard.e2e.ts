import { expect, test } from "@playwright/test";

test("a session scorecard streams its data after the shell", async ({
  page,
}) => {
  await page.goto("/sessions");
  await page
    .getByRole("link", { name: /20\d\d/u })
    .first()
    .click();
  await expect(page).toHaveURL(/\/sessions\/.+/u);
  await expect(
    page.getByRole("button", { name: /edit scores/iu })
  ).toBeVisible();
});
