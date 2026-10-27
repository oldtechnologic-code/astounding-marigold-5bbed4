/**
 * CLS — « Notre sélection » : mesure comparative avant / après.
 *
 *   node scripts/test/fleet-selection-cls.mjs --label apres
 *
 * Charge la page d'accueil (FR et AR, 360 / 390 / 412), amène la section
 * « Notre sélection » à l'écran et relève le CLS cumulé. Deux passages par
 * configuration : le plus faible est retenu (le bruit du serveur de
 * développement ne compte pas).
 */

import { parseArgs } from "node:util";
import { ensureChromium } from "./fleet-carousel-harness.mjs";
import puppeteer from "puppeteer-core";

const { values: args } = parseArgs({ options: { label: { type: "string" } } });
const LABEL = args.label ?? "mesure";
const BASE_URL = process.env.BASE_URL ?? "http://127.0.0.1:3000";
const CONFIGS = [
  { code: "fr", path: "/" },
  { code: "ar", path: "/ar" },
];
const VIEWPORTS = [
  [360, 640],
  [390, 844],
  [412, 915],
];

const { bin, libs } = await ensureChromium();
const chromium = (await import("@sparticuz/chromium")).default;
const browser = await puppeteer.launch({
  executablePath: bin,
  args: [...chromium.args, "--no-sandbox", "--disable-dev-shm-usage"],
  headless: "shell",
  env: { ...process.env, LD_LIBRARY_PATH: libs },
});

const report = {};
for (const locale of CONFIGS) {
  for (const [width, height] of VIEWPORTS) {
    const values = [];
    for (let pass = 0; pass < 2; pass += 1) {
      const page = await browser.newPage();
      await page.setViewport({ width, height, deviceScaleFactor: 1 });
      await page.evaluateOnNewDocument(() => {
        window.__cls = 0;
        try {
          new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) {
              if (!entry.hadRecentInput) window.__cls += entry.value;
            }
          }).observe({ type: "layout-shift", buffered: true });
        } catch {
          /* navigateur sans layout-shift */
        }
      });
      await page.goto(`${BASE_URL}${locale.path}`, { waitUntil: "networkidle2", timeout: 90000 });
      await page.waitForSelector(".fleet-rail", { timeout: 30000 });
      await new Promise((r) => setTimeout(r, 1500));
      await page.evaluate(() => {
        document.querySelector(".fleet-section")?.scrollIntoView({ block: "center" });
      });
      await new Promise((r) => setTimeout(r, 2500));
      values.push(await page.evaluate(() => window.__cls ?? null));
      await page.close();
    }
    const key = `${locale.code}-${width}x${height}`;
    report[key] = { values, best: Math.min(...values.filter((v) => typeof v === "number")) };
    console.log(`${key} · CLS ${report[key].best} (${values.join(", ")})`);
  }
}
await browser.close();
console.log(`\n[${LABEL}] ${JSON.stringify(report)}`);
