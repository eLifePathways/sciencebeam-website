import { expect, test, type Page } from "@playwright/test";
import { expectNoAxeViolations } from "./accessibility.ts";
import { expectScreenshot } from "./screenshots.ts";
import { fileURLToPath } from "node:url";
import { zipDirectory } from "./archive.ts";
import { useFakeParser } from "./fake-parser.ts";

const PDF = {
  name: "manuscript.pdf",
  mimeType: "application/pdf",
  buffer: Buffer.from("%PDF-1.7\n%%EOF\n"),
};

const NOT_PDF = {
  name: "manuscript.pdf",
  mimeType: "application/pdf",
  buffer: Buffer.from("Not really a PDF"),
};

const fixture = (name: string) =>
  zipDirectory(fileURLToPath(new URL(`../fixtures/${name}/`, import.meta.url)));

const ARCHIVE = fixture("article");

const START = new Date("2026-01-01T09:00:00Z").getTime();

async function openDemo(page: Page) {
  await page.clock.install({ time: START });
  const parser = await useFakeParser(page);
  await page.goto("/demo/");
  // Time only moves when the test moves it
  await page.clock.pauseAt(START + 1000);
  return parser;
}

async function showResult(page: Page, archive = ARCHIVE) {
  const parser = await openDemo(page);
  await fileInput(page).setInputFiles(PDF);
  await parser.finishUpload();
  await parser.respond(200, archive);
  await expect(page.locator("[data-demo-result]")).toBeVisible();
  return parser;
}

const fileInput = (page: Page) => page.locator('input[type="file"]');
const status = (page: Page) => page.locator("[data-demo-status]");

async function expectState(page: Page, name: string) {
  // Lets the announcement's short delay pass
  await page.clock.runFor(200);
  await expectScreenshot(page, `demo-${name}`);
  // axe needs timers
  await page.clock.resume();
  await expectNoAxeViolations(page);
}

test.describe("demo states", () => {
  test("uploading", async ({ page }) => {
    await openDemo(page);
    await fileInput(page).setInputFiles(PDF);
    await page.clock.runFor(6000);
    await expect(status(page)).toContainText("Uploading… 6 seconds.");
    await expect(page.getByRole("button", { name: "Cancel" })).toBeFocused();
    await expectState(page, "uploading");
  });

  test("converting", async ({ page }) => {
    const parser = await openDemo(page);
    await fileInput(page).setInputFiles(PDF);
    await parser.finishUpload();
    await page.clock.runFor(124_000);
    await expect(status(page)).toContainText("Converting… 124 seconds.");
    await expect(status(page)).toContainText("The first upload can take");
    await expectState(page, "converting");
  });

  for (const view of ["HTML", "Tags", "JATS"]) {
    test(`done, showing ${view}`, async ({ page }) => {
      await showResult(page);
      await page.getByRole("tab", { name: view }).click();
      await expect(page.getByRole("tabpanel")).toBeVisible();
      await expectState(page, `done-${view.toLowerCase()}`);
    });
  }

  test("example", async ({ page }) => {
    await openDemo(page);
    await page.route("**/examples/*.jats.zip", (route) =>
      route.fulfill({ body: ARCHIVE, contentType: "application/zip" }),
    );
    await page
      .getByRole("button", { name: "Spanish-language preprint" })
      .click();
    await expect(page.locator("[data-demo-result]")).toBeVisible();
    await expectState(page, "example");
  });

  test("loading an example", async ({ page }) => {
    await openDemo(page);
    await page.route("**/examples/*.jats.zip", () => {});
    await page
      .getByRole("button", { name: "Spanish-language preprint" })
      .click();
    await expect(status(page)).toContainText("Loading the example…");
    await expect(page.getByRole("button", { name: "Cancel" })).toBeFocused();
    await expectState(page, "loading-example");
  });

  test("error: not a PDF", async ({ page }) => {
    await openDemo(page);
    await fileInput(page).setInputFiles(NOT_PDF);
    await expect(status(page)).toContainText("Please only upload PDF files.");
    await expect(page.getByRole("button", { name: "Try again" })).toBeFocused();
    await expectState(page, "error-not-pdf");
  });

  test("error: unknown", async ({ page }) => {
    const parser = await openDemo(page);
    await fileInput(page).setInputFiles(PDF);
    await parser.finishUpload();
    await parser.respond(500);
    await expect(status(page)).toContainText("An unknown error occurred.");
    await expectState(page, "error-unknown");
  });
});

test.describe("demo behaviour", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(
      testInfo.project.name !== "wide",
      "Behaviour does not depend on the width",
    );
  });

  test("asks the parser for the archive, using the recommended profile", async ({
    page,
  }) => {
    const parser = await openDemo(page);
    await fileInput(page).setInputFiles(PDF);
    const request = await parser.lastRequest();
    expect(request.url).toBe("/api/convert?profile=recommended");
    expect(request.headers.Accept).toBe("application/vnd.jats+xml+zip");
  });

  test("cancel stops the request and goes back to choosing a file", async ({
    page,
  }) => {
    const parser = await openDemo(page);
    await fileInput(page).setInputFiles(PDF);
    await page.getByRole("button", { name: "Cancel" }).click();
    expect((await parser.lastRequest()).aborted).toBe(true);
    await expect(status(page)).toBeHidden();
    await expect(fileInput(page)).toBeFocused();
  });

  test("try again goes back to choosing a file", async ({ page }) => {
    await openDemo(page);
    await fileInput(page).setInputFiles(NOT_PDF);
    await page.getByRole("button", { name: "Try again" }).click();
    await expect(status(page)).toBeHidden();
    await expect(fileInput(page)).toBeFocused();
    await expect(page.locator("[data-demo-alert]")).toBeEmpty();
  });

  test("announces each state", async ({ page }) => {
    const parser = await openDemo(page);
    const announcer = page.locator("[data-demo-announce]");
    await fileInput(page).setInputFiles(PDF);
    await page.clock.runFor(200);
    await expect(announcer).toHaveText("Uploading");
    await parser.finishUpload();
    await page.clock.runFor(200);
    await expect(announcer).toHaveText("Converting");
    // The ticking seconds stay out of the live region
    await page.clock.runFor(5000);
    await expect(announcer).toHaveText("Converting");
    await parser.respond(200, ARCHIVE);
    await expect(page.locator("[data-demo-result]")).toBeVisible();
    await page.clock.runFor(200);
    await expect(announcer).toHaveText(
      "Done. Your extracted version is below.",
    );
  });

  for (const [statusCode, message] of [
    [400, "This PDF could not be read."],
    [413, "This file is too large for the demo."],
    [429, "The demo has had too many files to convert."],
    [503, "ScienceBeam is not available at the moment."],
    [504, "The conversion took too long."],
  ] as const) {
    test(`explains a ${statusCode} response`, async ({ page }) => {
      const parser = await openDemo(page);
      await fileInput(page).setInputFiles(PDF);
      await parser.respond(statusCode);
      await page.clock.runFor(200);
      await expect(page.getByRole("alert")).toContainText(message);
    });
  }

  test("shows the result and moves focus to Try another file", async ({
    page,
  }) => {
    await showResult(page);
    await expect(status(page)).toContainText("Done.");
    await expect(
      page.getByRole("button", { name: "Try another file" }),
    ).toBeFocused();
    await expect(page.locator(".jats-article > .jats-title")).toContainText(
      "A small article",
    );
    await expect(page.locator(".jats-graphic-image")).toHaveAttribute(
      "src",
      /^blob:/,
    );
  });

  test("offers the archive for download, named after the file", async ({
    page,
  }) => {
    await showResult(page);
    const download = page.getByRole("link", { name: /^Download/ });
    await expect(download).toHaveAttribute("download", "manuscript.jats.zip");
    await expect(download).toHaveAttribute("href", /^blob:/);
  });

  test("tabs follow the arrow keys", async ({ page }) => {
    await showResult(page);
    await page.getByRole("tab", { name: "HTML" }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("tab", { name: "Tags" })).toBeFocused();
    await expect(page.getByRole("tab", { selected: true })).toHaveText("Tags");
    await page.keyboard.press("End");
    await expect(page.getByRole("tab", { selected: true })).toHaveText("JATS");
    await expect(page.getByRole("tabpanel")).toContainText("<article-title");
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("tab", { selected: true })).toHaveText("HTML");
  });

  test("try another file clears the result", async ({ page }) => {
    await showResult(page);
    await page.getByRole("button", { name: "Try another file" }).click();
    await expect(page.locator("[data-demo-result]")).toBeHidden();
    await expect(page.locator(".jats-article")).toHaveCount(0);
    await expect(fileInput(page)).toBeFocused();
  });

  test("explains a result it cannot read", async ({ page }) => {
    const parser = await openDemo(page);
    await fileInput(page).setInputFiles(PDF);
    await parser.respond(200, Buffer.from("not an archive"));
    await page.clock.runFor(200);
    await expect(page.getByRole("alert")).toContainText(
      "An unknown error occurred.",
    );
  });

  test("shows a stored example, with its credit, without the parser", async ({
    page,
  }) => {
    const parser = await openDemo(page);
    await page.getByRole("button", { name: "Neuroscience preprint" }).click();
    await expect(page.locator(".jats-article > .jats-title")).toContainText(
      "Combined statistical-biophysical modeling",
    );
    const credit = page.locator("[data-example-credit]:visible");
    await expect(credit).toHaveCount(1);
    await expect(credit).toContainText("Yves Bernaerts");
    await expect(
      credit.getByRole("link", { name: "CC BY 4.0" }),
    ).toHaveAttribute("href", "https://creativecommons.org/licenses/by/4.0/");
    await expect(page.getByRole("link", { name: /^Download/ })).toHaveAttribute(
      "download",
      "10.1101_2023.03.02.530774.jats.zip",
    );
    expect(await parser.requestCount()).toBe(0);
  });

  test("cancel stops loading an example", async ({ page }) => {
    await openDemo(page);
    await page.route("**/examples/*.jats.zip", () => {});
    await page.getByRole("button", { name: "Neuroscience preprint" }).click();
    await page.getByRole("button", { name: "Cancel" }).click();
    await expect(status(page)).toBeHidden();
    await expect(fileInput(page)).toBeFocused();
  });

  test("puts the article under the page's heading", async ({ page }) => {
    await showResult(page);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Try the ScienceBeam demo",
    );
    await expect(page.locator(".jats-article > .jats-title")).toHaveJSProperty(
      "tagName",
      "H2",
    );
  });

  test("describes a figure by its label, not its file name", async ({
    page,
  }) => {
    await showResult(page);
    await expect(page.locator(".jats-graphic-image")).toHaveAttribute(
      "alt",
      "Figure 1",
    );
  });

  test("reads the parser's JATS 1.4 layout", async ({ page }) => {
    await showResult(page);
    const article = page.locator(".jats-article");
    await expect(article).toHaveAttribute("lang", "en");
    await expect(page.locator(".jats-affiliations > li")).toHaveText(
      [
        "1 Example University, Cambridge, United Kingdom",
        "2 Example Institute, Germany",
      ],
      { useInnerText: true },
    );
    await expect(article.locator("em")).toHaveText("Drosophila");
    await expect(
      page.getByRole("link", { name: "10.1234/example.1" }),
    ).toHaveAttribute("href", "https://doi.org/10.1234/example.1");
  });

  test("marks an affiliation link the parser guessed", async ({ page }) => {
    await showResult(page);
    const links = page.locator(".jats-authors .jats-xref");
    await expect(links).toHaveText(["1", "1", "2?"]);
    await expect(links.nth(2)).toHaveAccessibleName("2, guessed");
    await expect(links.nth(2)).toHaveAttribute(
      "title",
      /^guessed link: .*Example Institute/,
    );
    await expect(links.nth(1)).not.toHaveAttribute("aria-label");
    await expect(page.locator(".jats-guess-key")).toHaveText(
      "? after a number: the parser guessed that the author belongs to that affiliation.",
    );
  });

  test("lists affiliations that no author points to", async ({ page }) => {
    await showResult(page, fixture("article-without-authors"));
    await expect(page.locator(".jats-authors")).toHaveCount(0);
    await expect(page.locator(".jats-guess-key")).toHaveCount(0);
    await expect(page.locator(".jats-affiliations > li")).toHaveText(
      ["1 Example University, United Kingdom"],
      { useInnerText: true },
    );
  });

  test("keeps buttons and the selected tab visible in forced colours", async ({
    page,
  }) => {
    await page.emulateMedia({ forcedColors: "active" });
    await showResult(page);
    const style = (name: string) =>
      page
        .getByRole("tab", { name })
        .evaluate((tab) => getComputedStyle(tab).backgroundColor);
    expect(await style("HTML")).not.toBe(await style("Tags"));
    await expect(
      page.getByRole("button", { name: "Try another file" }),
    ).toHaveCSS("border-top-style", "solid");
  });

  test("hides the credit for a file of your own", async ({ page }) => {
    await showResult(page);
    await expect(page.locator("[data-example-credit]:visible")).toHaveCount(0);
  });

  test("explains an example that cannot be loaded", async ({ page }) => {
    await openDemo(page);
    await page.route("**/examples/*.jats.zip", (route) =>
      route.fulfill({ status: 404 }),
    );
    await page.getByRole("button", { name: "Microbiology preprint" }).click();
    await page.clock.runFor(200);
    await expect(page.getByRole("alert")).toContainText(
      "An unknown error occurred.",
    );
  });

  test("explains a failed request", async ({ page }) => {
    const parser = await openDemo(page);
    await fileInput(page).setInputFiles(PDF);
    await parser.fail();
    await page.clock.runFor(200);
    await expect(page.getByRole("alert")).toContainText(
      "An unknown error occurred.",
    );
  });
});
