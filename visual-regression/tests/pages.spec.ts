import { test } from "@playwright/test";
import { expectNoAxeViolations } from "./accessibility.ts";
import { expectScreenshot } from "./screenshots.ts";

const PAGES = [
  { path: "/", name: "home" },
  { path: "/demo/", name: "demo" },
  { path: "/about/", name: "about" },
  { path: "/legal/", name: "legal" },
];

for (const spec of PAGES) {
  test(spec.name, async ({ page }) => {
    await page.goto(spec.path);
    await expectScreenshot(page, spec.name);
  });

  test(`${spec.name} has no detectable accessibility violations`, async ({
    page,
  }) => {
    await page.goto(spec.path);
    await expectNoAxeViolations(page);
  });
}
