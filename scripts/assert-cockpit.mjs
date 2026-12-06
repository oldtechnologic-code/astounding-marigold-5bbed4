import assert from "node:assert/strict";
import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";

const origin = process.env.COCKPIT_BASE_URL ?? "http://127.0.0.1:3417";
const browserPath = process.env.CHROMIUM_EXECUTABLE_PATH ?? "/usr/bin/chromium";
const browser = await chromium.launch({ headless: true, executablePath: browserPath });
const findings = [];
try {
  for (const viewport of [{ width: 1440, height: 1000 }, { width: 768, height: 1024 }, { width: 375, height: 812 }]) {
    for (const lang of ["fr", "ar"]) {
      for (const theme of ["midnight", "signature"]) {
        const context = await browser.newContext({ viewport, locale: lang === "fr" ? "fr-MA" : "ar-MA", colorScheme: "light" });
        await context.addInitScript((value) => localStorage.setItem("arc-studio-theme", value), theme);
        const page = await context.newPage();
        await page.goto(`${origin}/cockpit`, { waitUntil: "domcontentloaded" });
        await page.waitForSelector("main#contenu-principal .rb-dashboard");
        await page.waitForFunction((expected) => {
          const editions = ["midnight", "signature", "vivid"];
          const applied = editions.filter((edition) => document.documentElement.classList.contains(edition));
          return localStorage.getItem("arc-studio-theme") === expected && applied.length === 1 && applied[0] === expected;
        }, theme, { timeout: 15000 });
        if (lang === "ar") {
          await page.getByRole("button", { name: "العربية", exact: true }).click();
          await page.waitForFunction(() => document.documentElement.dir === "rtl");
        }
        const result = await page.evaluate(() => {
          const main = document.querySelector("main#contenu-principal");
          const dashboard = document.querySelector("#contenu-principal .rb-dashboard");
          const normalize = (text) => text.replace(/\s+/g, " ").trim().toLocaleLowerCase();
          const unique = (items) => new Set(items.map(normalize)).size === items.length;
          const plates = [...document.querySelectorAll(".fleet-planning-table tbody th[scope=row] .ck-plate")].map((el) => normalize(el.textContent));
          const actionIds = [...document.querySelectorAll(".rb-action-list > li")].map((el) => el.getAttribute("data-action-id") || normalize(el.textContent));
          const fleetLabels = [...document.querySelectorAll(".ops-fleet-legend > li .park-category")].map((el) => normalize(el.childNodes[0]?.textContent ?? el.textContent));
          return {
            documentOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
            mainOverflow: main.scrollWidth > main.clientWidth,
            direction: document.documentElement.dir,
            theme: ["midnight", "signature", "vivid"].filter((edition) => document.documentElement.classList.contains(edition)),
            fleetSurface: getComputedStyle(dashboard).getPropertyValue("--park-deep").trim(),
            duplicatePlates: !unique(plates),
            duplicateActionRows: !unique(actionIds),
            duplicateFleetLabels: !unique(fleetLabels),
          };
        });
        assert.equal(result.documentOverflow, false, `${viewport.width}/${lang}/${theme}: débordement horizontal document`);
        assert.equal(result.mainOverflow, false, `${viewport.width}/${lang}/${theme}: débordement horizontal main`);
        assert.equal(result.direction, lang === "ar" ? "rtl" : "ltr");
        assert.deepEqual(result.theme, [theme], `${lang}/${theme}: l’édition active doit être unique et exacte`);
        assert.match(result.fleetSurface, /^#(?:e9edf3|efe6eb)$/i, `${lang}/${theme}: la surface du parc doit rester claire`);
        assert.equal(result.duplicatePlates, false, `${lang}/${theme}: plaque véhicule répétée dans le Gantt`);
        assert.equal(result.duplicateActionRows, false, `${lang}/${theme}: ligne d’action répétée`);
        assert.equal(result.duplicateFleetLabels, false, `${lang}/${theme}: statut de flotte répété`);
        await page.keyboard.press("Tab");
        const focusVisible = await page.evaluate(() => Boolean(document.activeElement && document.activeElement !== document.body));
        assert.equal(focusVisible, true, `${lang}/${theme}: focus clavier absent`);

        const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
        const severe = axe.violations.filter((violation) => ["critical", "serious"].includes(violation.impact));
        findings.push({ viewport: viewport.width, lang, theme, violations: axe.violations.map(({ id, impact, nodes }) => ({ id, impact, nodes: nodes.length })) });
        assert.deepEqual(severe.map(({ id, nodes }) => `${id}:${nodes.length}`), [], `${lang}/${theme}: violations axe-core sérieuses/critiques`);
        await context.close();
        console.log(`OK ${viewport.width}×${viewport.height} ${lang}/${theme}`);
      }
    }
  }
} finally {
  await browser.close();
}
console.log(JSON.stringify(findings, null, 2));
