/**
 * CONTRÔLE DU CADRAGE, VÉHICULE PAR VÉHICULE (375 px) — après retouches.
 *
 *   DEMO_MODE=true FLEET_TEST=on npm run dev
 *   node scripts/test/fleet-tweaks-vehicles.mjs [--tag after] [--rtl]
 *
 * Une capture par véhicule + la focale réellement appliquée par le
 * navigateur (`object-position`) et les dimensions de la photo chargée.
 * Une page NEUVE par véhicule : les photos injectées par le harnais sont
 * posées avant toute capture, sans attendre un rafraîchissement.
 */
import { parseArgs } from "node:util";
import { mkdirSync, writeFileSync } from "node:fs";
import {
  launchBrowser,
  demoFleetWithPhotos,
  newPage,
  gotoFleet,
  focusSection,
  shootSection,
} from "./fleet-focus-harness.mjs";

const { values: args } = parseArgs({
  options: { tag: { type: "string", default: "after" }, rtl: { type: "boolean", default: false } },
});
const OUT = `docs/carrousel-focus-retouches/${args.tag}`;
mkdirSync(OUT, { recursive: true });

const browser = await launchBrowser();
const fleet = await demoFleetWithPhotos();
const available = fleet.filter((v) => v.status === "available");
const rows = [];

for (let i = 0; i < available.length; i += 1) {
  const page = await newPage(browser, { width: 375, height: 812, dpr: 2, rtl: args.rtl, fleet });
  await gotoFleet(page, { path: "/fleet-test?source=real" });
  await focusSection(page);
  await page.evaluate((index) => {
    const track = document.querySelector(".fleet-rail");
    const slide = track.children[index];
    const tr = track.getBoundingClientRect();
    const sr = slide.getBoundingClientRect();
    track.scrollBy({ left: sr.left + sr.width / 2 - (tr.left + tr.width / 2), behavior: "instant" });
  }, i);
  await page.waitForFunction(
    (index) => {
      const img = document.querySelector(".fleet-rail")?.children[index]?.querySelector("img");
      return !!img && img.naturalWidth > 0;
    },
    { timeout: 20000, polling: 150 },
    i,
  ).catch(() => {});
  await new Promise((r) => setTimeout(r, 800));

  const name = `375-${args.rtl ? "ar" : "fr"}-vehicule-${i + 1}`;
  await shootSection(page, `${OUT}/${name}.png`);
  const row = await page.evaluate((index) => {
    const slide = document.querySelector(".fleet-rail").children[index];
    const img = slide.querySelector("img");
    const vehicle = `${slide.querySelector(".fleet-slide__brand")?.textContent ?? ""} ${slide.querySelector(".fleet-slide__model")?.textContent ?? ""}`.trim();
    if (!img) return { vehicle, natural: "REPLI (photo absente)", focal: null };
    return { vehicle, natural: `${img.naturalWidth}×${img.naturalHeight}`, focal: getComputedStyle(img).objectPosition };
  }, i);
  rows.push({ file: `${name}.png`, ...row });
  console.log(` · ${i + 1}/${available.length}  ${row.vehicle.padEnd(22)} ${String(row.natural).padEnd(12)} focale ${row.focal}`);
  await page.closeContext();
}

await browser.close();
writeFileSync(`${OUT}-vehicules.json`, JSON.stringify(rows, null, 2));
console.log(`Captures : ${OUT}/375-${args.rtl ? "ar" : "fr"}-vehicule-*.png`);
