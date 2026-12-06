import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import sharp from "sharp";

const root = fileURLToPath(new URL("../", import.meta.url));
const label = process.argv[2] ?? "before";
assert(["before", "after"].includes(label), "Usage: node scripts/capture-cockpit.mjs before|after");
const origin = process.env.COCKPIT_BASE_URL ?? "http://127.0.0.1:3417";
const output = path.join(root, "qa", label);
const browserPath = process.env.CHROMIUM_EXECUTABLE_PATH ?? "/usr/bin/chromium";
const viewports = [
  { name: "desktop-1440x1000", width: 1440, height: 1000 },
  { name: "tablet-768x1024", width: 768, height: 1024 },
  { name: "mobile-375x812", width: 375, height: 812 },
];
const languages = ["fr", "ar"];
const themes = ["midnight", "signature"];
await mkdir(output, { recursive: true });

async function captureLongMain(page, baseName) {
  const main = page.locator("main#contenu-principal");
  const metrics = await main.evaluate((element) => ({
    width: element.clientWidth,
    height: element.clientHeight,
    scrollHeight: element.scrollHeight,
  }));
  const maxScroll = Math.max(0, metrics.scrollHeight - metrics.height);
  const positions = [0];
  for (let next = metrics.height; next < maxScroll; next += metrics.height) positions.push(next);
  if (maxScroll > 0 && positions.at(-1) !== maxScroll) positions.push(maxScroll);
  const parts = [];
  let previousEnd = 0;
  for (const requestedTop of positions) {
    await main.evaluate((element, top) => { element.scrollTop = top; }, requestedTop);
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const actualTop = await main.evaluate((element) => element.scrollTop);
    const png = await main.screenshot({ type: "png", animations: "disabled", caret: "hide" });
    const overlap = Math.max(0, previousEnd - actualTop);
    const meta = await sharp(png).metadata();
    const cropHeight = meta.height - overlap;
    assert(cropHeight > 0, `Capture longue invalide pour ${baseName}`);
    const cropped = overlap
      ? await sharp(png).extract({ left: 0, top: overlap, width: meta.width, height: cropHeight }).png().toBuffer()
      : png;
    parts.push({ input: cropped, left: 0, top: actualTop + overlap });
    previousEnd = actualTop + metrics.height;
  }
  await sharp({
    create: { width: metrics.width, height: metrics.scrollHeight, channels: 4, background: "#ffffff" },
  }).composite(parts).png().toFile(path.join(output, `${baseName}-contenu-complet.png`));
  await main.evaluate((element) => { element.scrollTop = 0; });
  return metrics;
}

const browser = await chromium.launch({ headless: true, executablePath: browserPath });
const results = [];
try {
  for (const viewport of viewports) {
    for (const lang of languages) {
      for (const theme of themes) {
        const context = await browser.newContext({
          viewport: { width: viewport.width, height: viewport.height },
          locale: lang === "fr" ? "fr-MA" : "ar-MA",
          timezoneId: "Africa/Casablanca",
          colorScheme: "light",
          deviceScaleFactor: 1,
          reducedMotion: "reduce",
        });
        await context.addInitScript((value) => {
          window.localStorage.setItem("arc-studio-theme", value);
        }, theme);
        const page = await context.newPage();
        const pageErrors = [];
        page.on("pageerror", (error) => pageErrors.push(error.message));
        const response = await page.goto(`${origin}/cockpit`, { waitUntil: "domcontentloaded" });
        assert.equal(response?.status(), 200, `HTTP non-200 pour ${viewport.name}/${lang}/${theme}`);
        const main = page.locator("main#contenu-principal");
        await main.waitFor();
        await page.waitForFunction(() => {
          const element = document.querySelector("main#contenu-principal");
          return Boolean(element && element.innerText.length > 1000 && element.querySelectorAll("h2").length >= 5);
        }, null, { timeout: 15000 });
        await page.waitForFunction((expected) => {
          const editions = ["midnight", "signature", "vivid"];
          const applied = editions.filter((edition) => document.documentElement.classList.contains(edition));
          return localStorage.getItem("arc-studio-theme") === expected && applied.length === 1 && applied[0] === expected;
        }, theme, { timeout: 15000 });
        if (lang === "ar") {
          await page.getByRole("button", { name: "العربية", exact: true }).click();
          await page.waitForFunction(() => document.documentElement.lang === "ar" && document.documentElement.dir === "rtl");
        }
        await page.evaluate(async () => {
          await document.fonts.ready;
          await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        });
        const name = `cockpit-${viewport.name}-${lang}-${theme}`;
        const foldFile = `${name}-premier-ecran.png`;
        await page.screenshot({ path: path.join(output, foldFile), fullPage: true, animations: "disabled", caret: "hide" });
        const content = await captureLongMain(page, name);
        const layout = await page.evaluate(() => {
          const mainElement = document.querySelector("main#contenu-principal");
          return {
            documentWidth: document.documentElement.clientWidth,
            documentScrollWidth: document.documentElement.scrollWidth,
            mainWidth: mainElement?.clientWidth ?? 0,
            mainScrollWidth: mainElement?.scrollWidth ?? 0,
            language: document.documentElement.lang,
            direction: document.documentElement.dir,
            theme: ["midnight", "signature", "vivid"].find((candidate) => document.documentElement.classList.contains(candidate)) ?? "unknown",
          };
        });
        assert.equal(layout.theme, theme, `${name}: le thème capturé doit correspondre à l’édition demandée`);
        results.push({ file: foldFile, contentFile: `${name}-contenu-complet.png`, viewport: viewport.name, lang, theme, content, layout, pageErrors });
        console.log(`${name}: premier écran + contenu complet capturés`);
        await context.close();
      }
    }
  }
} finally {
  await browser.close();
}
assert.equal(results.length, 12, "La matrice doit contenir les 12 combinaisons attendues");
await writeFile(path.join(output, "manifest.json"), JSON.stringify({ label, origin, results }, null, 2) + "\n");
console.log(JSON.stringify(results, null, 2));
