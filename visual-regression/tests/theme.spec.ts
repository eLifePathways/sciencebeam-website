import { expect, test, type Page } from "@playwright/test";

const toggle = (page: Page) => page.getByRole("button", { name: "Dark mode" });
const pageBackground = (page: Page) =>
  page.evaluate(() => getComputedStyle(document.body).backgroundColor);

test.describe("theme behaviour", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(
      testInfo.project.name !== "wide",
      "Behaviour does not depend on the width",
    );
  });

  test("follows the system setting until the visitor chooses", async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/");
    await expect(toggle(page)).toHaveAttribute("aria-pressed", "true");
    const dark = await pageBackground(page);

    await page.emulateMedia({ colorScheme: "light" });
    await expect(toggle(page)).toHaveAttribute("aria-pressed", "false");
    expect(await pageBackground(page)).not.toBe(dark);
  });

  test("switches the theme and remembers the choice", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/");
    const light = await pageBackground(page);

    await toggle(page).click();
    await expect(toggle(page)).toHaveAttribute("aria-pressed", "true");
    const dark = await pageBackground(page);
    expect(dark).not.toBe(light);

    await page.goto("/about/");
    await expect(toggle(page)).toHaveAttribute("aria-pressed", "true");
    expect(await pageBackground(page)).toBe(dark);

    await toggle(page).click();
    await expect(toggle(page)).toHaveAttribute("aria-pressed", "false");
    expect(await pageBackground(page)).toBe(light);
  });

  test("keeps the chosen theme when the system setting changes", async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/");
    await toggle(page).click();

    await page.emulateMedia({ colorScheme: "dark" });
    await page.emulateMedia({ colorScheme: "light" });
    await expect(toggle(page)).toHaveAttribute("aria-pressed", "true");
  });

  test("hides the toggle when scripts cannot run", async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto(new URL("/", test.info().project.use.baseURL).href);
    await expect(toggle(page)).toBeHidden();
    await context.close();
  });
});
