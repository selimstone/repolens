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

  // File Explorer: expand/collapse, path search, open multiple files and close a tab.
  const explorer = page.locator("#files .file-explorer-shell");
  await explorer.waitFor({ state: "visible", timeout: 15_000 });
  await explorer.scrollIntoViewIfNeeded();
  const firstFolder = page.locator("#files .file-tree-folder").first();
  if (await firstFolder.count() === 0) throw new Error("The File Explorer tree did not render a folder.");
  await firstFolder.click();
  if (await firstFolder.getAttribute("aria-expanded") !== "true") throw new Error("A File Explorer folder did not expand.");
  await firstFolder.click();
  if (await firstFolder.getAttribute("aria-expanded") !== "false") throw new Error("A File Explorer folder did not collapse.");

  const fileSearch = page.locator("#files input").first();
  await fileSearch.fill("README.md");
  const readme = page.locator('#files .file-tree-file[data-tree-path="README.md"]');
  await readme.waitFor({ state: "visible", timeout: 10_000 });
  await fileSearch.fill("");
  await readme.click();
  await page.locator("#files .file-explorer-tab").first().waitFor({ state: "visible", timeout: 10_000 });
  await page.locator('#files .file-tree-file[data-tree-path="package.json"]').click();
  await page.waitForFunction(() => document.querySelectorAll("#files .file-explorer-tab").length >= 2, null, { timeout: 10_000 });
  await page.locator("#files .file-explorer-tab").last().locator('button[title="Close tab"]').click();
  await page.waitForFunction(() => document.querySelectorAll("#files .file-explorer-tab").length === 1, null, { timeout: 10_000 });
  if (!(await page.locator("#files .file-tree-file.is-active").count())) throw new Error("The active file state was not restored after closing a tab.");

  // Global search: keep the dialog inside the viewport and navigate to the exact result.
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.keyboard.press("Control+k");
  const searchDialog = page.locator(".search-dialog[role='dialog']");
  await searchDialog.waitFor({ state: "visible", timeout: 10_000 });
  const searchBounds = await searchDialog.boundingBox();
  if (!searchBounds || searchBounds.x < 0 || searchBounds.y < 0 || searchBounds.x + searchBounds.width > 1600 || searchBounds.y + searchBounds.height > 1100) {
    throw new Error("The Search dialog exceeds the desktop viewport.");
  }

  const firstRepositoryResult = page.locator(".search-result[data-search-result-type='repository']").first();
  if (await firstRepositoryResult.count()) {
    const targetId = await firstRepositoryResult.getAttribute("data-search-target");
    if (!targetId) throw new Error("A repository search result is missing its navigation target.");
    await firstRepositoryResult.click();
    await page.waitForFunction((id) => {
      const target = document.getElementById(id);
      return Boolean(target && target.getBoundingClientRect().top < window.innerHeight);
    }, targetId, { timeout: 10_000 });
  } else {
    await page.keyboard.press("Escape");
  }

  await page.setViewportSize({ width: 390, height: 568 });
  await page.keyboard.press("Control+k");
  await searchDialog.waitFor({ state: "visible", timeout: 10_000 });
  const mobileSearchBounds = await searchDialog.boundingBox();
  if (!mobileSearchBounds || mobileSearchBounds.x < 0 || mobileSearchBounds.y < 0 || mobileSearchBounds.x + mobileSearchBounds.width > 390 || mobileSearchBounds.y + mobileSearchBounds.height > 568) {
    throw new Error("The Search dialog exceeds the mobile viewport.");
  }
  await page.keyboard.press("Escape");
  await searchDialog.waitFor({ state: "detached", timeout: 5_000 });
  await page.setViewportSize({ width: 1600, height: 1100 });
  await page.evaluate(() => window.scrollTo(0, 0));

  // Settings modal: verify viewport bounds, body scroll lock, ESC, close button and backdrop dismissal.
  for (const viewport of [
    { width: 1600, height: 1100, name: "desktop" },
    { width: 900, height: 1024, name: "tablet" },
    { width: 390, height: 844, name: "mobile" },
  ]) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    const settingsButton = viewport.width <= 1023
      ? page.locator(".mobile-nav button").filter({ hasText: "Settings" }).first()
      : page.locator(".app-sidebar button").filter({ hasText: "Settings" }).first();
    await settingsButton.waitFor({ state: "visible", timeout: 10_000 });
    await settingsButton.click();

    const dialog = page.locator(".settings-dialog[role='dialog']");
    await dialog.waitFor({ state: "visible", timeout: 10_000 });
    const bounds = await dialog.boundingBox();
    if (!bounds || bounds.x < 0 || bounds.y < 0 || bounds.x + bounds.width > viewport.width + 1 || bounds.y + bounds.height > viewport.height + 1) {
      throw new Error("The Settings dialog exceeds the " + viewport.name + " viewport.");
    }
    const bodyLocked = await page.evaluate(() => document.body.style.overflow === "hidden");
    if (!bodyLocked) throw new Error("The page did not lock background scrolling while Settings was open.");

    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "detached", timeout: 5_000 });
    const bodyRestored = await page.evaluate(() => document.body.style.overflow !== "hidden");
    if (!bodyRestored) throw new Error("Background scrolling was not restored after closing Settings with Escape.");
  }

  // The explicit Close button and clicking the overlay both remain supported.
  await page.setViewportSize({ width: 1600, height: 1100 });
  const desktopSettings = page.locator(".app-sidebar button").filter({ hasText: "Settings" }).first();
  await desktopSettings.click();
  const settingsDialog = page.locator(".settings-dialog[role='dialog']");
  await settingsDialog.waitFor({ state: "visible" });
  await settingsDialog.getByRole("button", { name: "Close" }).click();
  await settingsDialog.waitFor({ state: "detached" });
  await desktopSettings.click();
  await page.locator(".settings-backdrop").click({ position: { x: 8, y: 8 } });
  await settingsDialog.waitFor({ state: "detached" });

  // Full-page screenshots must start at the document origin. Fixed navigation
  // otherwise gets composited at the scroll position used by the interaction tests.
  await page.evaluate(() => {
    window.history.scrollRestoration = "manual";
    window.scrollTo(0, 0);
  });
  await page.waitForFunction(() => window.scrollY === 0);
  await page.waitForTimeout(500);

  const topbarBounds = await page.locator(".app-topbar").boundingBox();
  if (!topbarBounds || Math.abs(topbarBounds.y) > 2) {
    throw new Error("The production screenshot must capture the top bar at the top of the page.");
  }

  const sidebarBounds = await page.locator(".app-sidebar").boundingBox();
  if (!sidebarBounds || Math.abs(sidebarBounds.y) > 2) {
    throw new Error("The production screenshot must capture the desktop sidebar at the top of the page.");
  }

  if (pageErrors.length > 0) throw new Error("Browser runtime errors: " + pageErrors.join(" | "));

  await page.screenshot({ path: outputPath, fullPage: true, animations: "disabled" });
  process.stdout.write("RepoLens UI checks passed. Screenshot: " + outputPath + "\n");
} finally {
  await browser.close();
}
