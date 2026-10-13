/* Captures avant/après de la section « Atouts » — usage local (sandbox),
   non destiné à la production. Lance le dev server (port 3000) en amont.
   CHROMIUM=/chemin/chrome OUT_DIR=docs/atouts BASE_URL=http://localhost:3000 */
const puppeteer = require("puppeteer-core");
const fs = require("fs");

const BASE = process.env.BASE_URL || "http://localhost:3000";
const OUT = process.env.OUT_DIR || "docs/atouts";
const CHROMIUM = process.env.CHROMIUM || "/tmp/chromium";

/** Masque les éléments fixes/sticky (en-tête, barres flottantes, bannière
    démo) pour des captures de section nettes. */
function hideFloatingChrome() {
  const keep = document.querySelector(".atouts-section");
  const hidden = [];
  document.querySelectorAll("body *").forEach((el) => {
    if (keep && keep.contains(el)) return;
    const pos = getComputedStyle(el).position;
    if ((pos === "fixed" || pos === "sticky") && el.offsetHeight > 0) {
      hidden.push([el, el.style.visibility]);
      el.style.visibility = "hidden";
    }
  });
  return () => hidden.forEach(([el, vis]) => (el.style.visibility = vis));
}

/** Badge dev Next.js (portal) — absent en production, masqué pour captures. */
function hideNextDevBadge() {
  document.querySelectorAll("nextjs-portal").forEach((el) => {
    el.style.display = "none";
  });
}

async function launch() {
  return puppeteer.launch({
    executablePath: CHROMIUM,
    headless: "shell",
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-dev-shm-usage",
      "--disable-gpu",
      "--font-render-hinting=none",
      "--force-color-profile=srgb",
      "--hide-scrollbars",
    ],
    env: { ...process.env, LD_LIBRARY_PATH: process.env.CHROMIUM_LIBS || "/tmp/al2023/lib" },
    defaultViewport: null,
  });
}

async function shootSection(browser, { width, locale, consoleErrors }) {
  const tag = `${width}-${locale}`;
  const page = await browser.newPage();
  page.on("console", (msg) => {
    const text = msg.text();
    if (msg.type() === "error" && !text.includes("report-only")) {
      consoleErrors.push(`[${tag}] console.error: ${text}`);
    }
  });
  page.on("pageerror", (err) => consoleErrors.push(`[${tag}] pageerror: ${err.message}`));
  await page.setViewport({ width, height: 900, deviceScaleFactor: 1 });
  await page.setCookie({ name: "arc_lang", value: locale, domain: "localhost", path: "/" });
  await page.goto(BASE, { waitUntil: "networkidle0", timeout: 120000 });
  await page.waitForFunction(
    (want) => document.documentElement.dir === (want === "ar" ? "rtl" : "ltr"),
    { timeout: 20000 },
    locale
  );

  // --- AVANT : masque la section, capture le raccord Process → Témoignages.
  const seamY = await page.evaluate(() => {
    const el = document.querySelector(".atouts-section");
    if (!el) return null;
    const top = el.getBoundingClientRect().top + window.scrollY;
    el.style.display = "none";
    return top;
  });
  await page.evaluate(hideFloatingChrome);
  await page.evaluate(hideNextDevBadge);
  const beforeY = Math.max(0, seamY - 620); // un écran avant le raccord
  await page.evaluate((y) => window.scrollTo(0, y), beforeY);
  await new Promise((r) => setTimeout(r, 500));
  await page.screenshot({ path: `${OUT}/before/${tag}-atouts.png` });
  await page.evaluate(() => {
    const el = document.querySelector(".atouts-section");
    if (el) el.style.display = "";
  });

  // --- APRÈS : section réaffichée, reveals déclenchés, capture de l'élément.
  const section = await page.$(".atouts-section");
  await section.evaluate((el) => el.scrollIntoView({ block: "start" }));
  await new Promise((r) => setTimeout(r, 1200));
  await section.screenshot({ path: `${OUT}/after/${tag}-atouts.png` });

  await page.close();
  console.log(`capturé ${tag}`);
}

(async () => {
  fs.mkdirSync(`${OUT}/after`, { recursive: true });
  fs.mkdirSync(`${OUT}/before`, { recursive: true });
  const consoleErrors = [];
  const browser = await launch();
  for (const width of [375, 768, 1440]) {
    for (const locale of ["fr", "ar"]) {
      await shootSection(browser, { width, locale, consoleErrors });
    }
  }
  await browser.close();
  fs.writeFileSync(`${OUT}/console-errors.json`, JSON.stringify(consoleErrors, null, 2));
  console.log("erreurs console (hors CSP report-only):", consoleErrors.length);
  consoleErrors.forEach((e) => console.log(" ", e));
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
