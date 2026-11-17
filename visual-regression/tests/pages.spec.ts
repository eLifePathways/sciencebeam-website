import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const PAGES = [
  { path: "/", name: "home" },
  { path: "/demo/", name: "demo" },
];

// WCAG 2.2 AA, which includes the A and AA rules of the earlier versions.
const WCAG_TAGS = [
  "wcag2a",
  "wcag2aa",
  "wcag21a",
  "wcag21aa",
  "wcag22a",
  "wcag22aa",
];

for (const spec of PAGES) {
  test(spec.name, async ({ page }) => {
    await page.goto(spec.path);
    await expect(page).toHaveScreenshot(`${spec.name}.png`, { fullPage: true });
  });

  test(`${spec.name} has no detectable accessibility violations`, async ({
    page,
  }) => {
    await page.goto(spec.path);
    const results = await new AxeBuilder({ page })
      .withTags(WCAG_TAGS)
      .analyze();
    expect(results.violations).toEqual([]);
  });
}
