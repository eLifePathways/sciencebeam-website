import { expect, test, type Page } from "@playwright/test";

// Dark mode changes only colours, so it is screenshotted where its own
// colours show; axe still checks every page and state in dark mode.
const DARK_SCREENSHOTS = new Set([
  "home",
  "demo",
  "demo-error-unknown",
  "demo-done-tags",
]);

export async function expectScreenshot(page: Page, name: string) {
  const dark = test.info().project.use.colorScheme === "dark";
  if (dark && !DARK_SCREENSHOTS.has(name)) return;
  await expect(page).toHaveScreenshot(`${name}.png`, { fullPage: true });
}
