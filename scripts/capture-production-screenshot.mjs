import { chromium } from "playwright";
import path from "node:path";
import { pathToFileURL } from "node:url";

const playwrightModulePath = process.env.PLAYWRIGHT_MODULE_PATH;
const { chromium } = playwrightModulePath
  ? await import(pathToFileURL(playwrightModulePath).href)
  : await import("playwright");

const baseUrl = process.env.REPOLENS_BASE_URL ?? "http://127.0.0.1:3000";
const outputPath = process.env.REPOLENS_SCREENSHOT_PATH ?? path.join(process.env.RUNNER_TEMP ?? process.cwd(), "repolens-dashboard.png");
const waitForProduction = process.env.REPOLENS_WAIT_FOR_PRODUCTION === "true";

const browser = await chromium.launch({ headless: true, channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1600, height: 1100 }, deviceScaleFactor: 1 });
const pageErrors = [];
page.on("pageerror", (error) => pageErrors.push(error.message));

try {
  let ready = false;
  const attempts = waitForProduction ? 60 : 1;

  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const response = await page.goto(baseUrl, { waitUntil: "domcontentloaded", timeout: 20_000 });
      if (response?.ok()) {
        await page.locator(".app-shell").waitFor({ state: "visible", timeout: 15_000 });
        if (await page.locator(".locale-trigger").count()) { ready = true; break; }
      }
    } catch {
      // The production alias may still be switching to the new deployment.
    }
    if (attempt < attempts) await page.waitForTimeout(5_000);
  }

  if (!ready) throw new Error("The new RepoLens interface did not become available at the target URL.");

  const localeTrigger = page.locator(".locale-trigger").first();
  const localeChecks = [
    { code: "en", index: 0, expected: "My Projects" },
    { code: "tr", index: 1, expected: "Projelerim" },
    { code: "de", index: 2, expected: "Meine Projekte" },
    { code: "fr", index: 3, expected: "Mes projets" },
  ];

  for (const locale of localeChecks) {
    await localeTrigger.click();
    await page.locator(".locale-option").nth(locale.index).click();
    await page.waitForFunction((code) => document.documentElement.lang === code, locale.code, { timeout: 10_000 });
    await page.waitForFunction(
      (code) => Object.entries(window.localStorage).some(([key, value]) => key.toLowerCase().includes("locale") && value === code),
      locale.code,
      { timeout: 10_000 }
    );

    const bodyText = await page.locator("body").innerText();
    if (!bodyText.includes(locale.expected)) throw new Error("The " + locale.code.toUpperCase() + " dashboard did not render the expected translated navigation label.");

    await page.reload({ waitUntil: "domcontentloaded", timeout: 45_000 });
    await page.locator(".app-shell").waitFor({ state: "visible", timeout: 30_000 });
    await page.waitForFunction((code) => document.documentElement.lang === code, locale.code, { timeout: 10_000 });
    const persistedText = await page.locator("body").innerText();
    if (!persistedText.includes(locale.expected)) throw new Error("The " + locale.code.toUpperCase() + " language preference was not restored after reload.");
  }

  for (const viewport of [
    { width: 900, height: 1024, name: "tablet" },
    { width: 390, height: 844, name: "mobile" },
  ]) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.waitForTimeout(300);
    if (!(await page.locator(".mobile-nav").isVisible())) throw new Error("The mobile navigation is not visible at the " + viewport.name + " viewport.");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    if (overflow) throw new Error("Horizontal page overflow detected at the " + viewport.name + " viewport.");
  }

  await page.setViewportSize({ width: 1600, height: 1100 });
  if (!(await page.locator(".app-sidebar").isVisible())) throw new Error("The desktop sidebar is not visible at the desktop viewport.");
  await localeTrigger.click();
  await page.locator(".locale-option").nth(0).click();
  await page.waitForFunction(() => document.documentElement.lang === "en");
  await page.waitForTimeout(1_000);
  if (pageErrors.length > 0) throw new Error("Browser runtime errors: " + pageErrors.join(" | "));

  await page.screenshot({ path: outputPath, fullPage: true, animations: "disabled" });
  process.stdout.write("RepoLens UI checks passed. Screenshot: " + outputPath + "\n");
} finally {
  await browser.close();
}
