import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

/**
 * The hard-load reveal (packages/ui globals.css) plays once, keeps a short
 * fade under reduced motion, and never replays on a soft navigation.
 */
const SEEN_ATTRIBUTE = "data-reveal-seen";

const startRecording = (page: Page) =>
  page.addInitScript((attribute) => {
    const sample = () => {
      for (const animation of document.getAnimations()) {
        if (
          animation instanceof CSSAnimation &&
          animation.animationName.startsWith("reveal")
        ) {
          const duration = Number(animation.effect?.getTiming().duration ?? 0);
          const seen = new Set(
            (document.documentElement.getAttribute(attribute) ?? "")
              .split(" ")
              .filter(Boolean)
          );
          seen.add(`${animation.animationName}:${duration}`);
          document.documentElement.setAttribute(attribute, [...seen].join(" "));
        }
      }
      requestAnimationFrame(sample);
    };
    sample();
  }, SEEN_ATTRIBUTE);

const takeRecording = async (page: Page) => {
  const root = page.locator("html");
  const names = ((await root.getAttribute(SEEN_ATTRIBUTE)) ?? "")
    .split(" ")
    .filter(Boolean);
  await root.evaluate((element, attribute) => {
    element.removeAttribute(attribute);
  }, SEEN_ATTRIBUTE);
  return names;
};

const loadThenNavigate = async (page: Page) => {
  await page.goto("/sessions");
  await expect(page.getByRole("heading", { name: "Sessions" })).toBeVisible();
  await page.waitForTimeout(1200);
  const onLoad = await takeRecording(page);
  await page.getByRole("link", { name: "Athletes" }).click();
  await expect(page.getByRole("heading", { name: "Athletes" })).toBeVisible();
  await page.waitForTimeout(600);
  return { onLoad, onSoftNavigation: await takeRecording(page) };
};

test("the page rises and the chrome fades on a hard load only", async ({
  browser,
}) => {
  const context = await browser.newContext({
    reducedMotion: "no-preference",
    storageState: "e2e/.auth/admin.json",
  });
  const page = await context.newPage();
  await startRecording(page);
  const { onLoad, onSoftNavigation } = await loadThenNavigate(page);
  expect(onLoad).toEqual(
    expect.arrayContaining(["reveal-fade:200", "reveal-rise:220"])
  );
  expect(onSoftNavigation).toEqual([]);
  await context.close();
});

test("reduced motion keeps a short fade and no travel", async ({ browser }) => {
  const context = await browser.newContext({
    reducedMotion: "reduce",
    storageState: "e2e/.auth/admin.json",
  });
  const page = await context.newPage();
  await startRecording(page);
  const { onLoad, onSoftNavigation } = await loadThenNavigate(page);
  expect(onLoad).toEqual(["reveal-fade:120"]);
  expect(onSoftNavigation).toEqual([]);
  await context.close();
});
