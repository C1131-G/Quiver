import { expect, test } from "@playwright/test";

// Submitting an empty form exercises the mutation's feedback path without
// writing a row, so the shared database stays untouched.
test("the add-athlete form stops an empty submit and points at the first missing field", async ({
  page,
}) => {
  await page.goto("/athletes");
  await page.getByRole("button", { name: "Add athlete" }).click();
  const dialog = page.getByRole("dialog", { name: "Add athlete" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Save athlete" }).click();
  // The browser's own validation stops the submit and lands on the first gap.
  await expect(dialog.getByLabel("ID No.")).toBeFocused();
  await expect(dialog.getByLabel("ID No.")).toHaveJSProperty(
    "validity.valueMissing",
    true
  );
  await expect(dialog).toBeVisible();
});
