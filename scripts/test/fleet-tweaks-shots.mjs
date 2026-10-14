/**
 * RETOUCHES DU CARROUSEL FLOTTE — captures avant/après 375 px (FR + AR).
 *
 *   DEMO_MODE=true FLEET_TEST=on npm run dev     (port 3000)
 *   node scripts/test/fleet-tweaks-shots.mjs --phase before
 *   node scripts/test/fleet-tweaks-shots.mjs --phase after
 *
 * Sorties : docs/carrousel-focus-retouches/{before,after}/*.png + mesures JSON.
 * Trois points mesurés dans le DOM : largeur de slide (voisines visibles),
 * taille/retrait des flèches, écart entre les indicateurs et la section
 * suivante ; plus la position focale réellement appliquée à chaque photo.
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
  BASE_URL,
} from "./fleet-focus-harness.mjs";

const { values: args } = parseArgs({
  options: { phase: { type: "string", default: "after" }, out: { type: "string", default: "docs/carrousel-focus-retouches" } },
});
const PHASE = args.phase;
const OUT = `${args.out}/${PHASE}`;
mkdirSync(OUT, { recursive: true });

/** Géométrie mesurée : slide, flèches, indicateurs, section suivante, focales. */
async function measureTweaks(page) {
  return page.evaluate(() => {
    const px = (v) => +v.toFixed(1);
    const rail = document.querySelector(".fleet-rail");
    const slide = rail?.children[1];
    const dots = document.querySelector(".fleet-rail-dots, .fleet-rail-progress");
    const section = document.querySelector(".fleet-section");
    const next = section?.nextElementSibling;
    const arrows = [...document.querySelectorAll(".fleet-rail-arrow")].map((a) => {
      const r = a.getBoundingClientRect();
      return {
        w: px(r.width),
        h: px(r.height),
        left: px(r.left),
        right: px(r.right),
        insetStart: px(r.left),
        insetEnd: px(window.innerWidth - r.right),
      };
    });
    const dotRect = dots?.getBoundingClientRect();
    const nextRect = next?.getBoundingClientRect();
    return {
      viewport: window.innerWidth,
      direction: getComputedStyle(rail).direction,
      slideWidth: slide ? px(slide.getBoundingClientRect().width) : null,
      gap: rail ? px(parseFloat(getComputedStyle(rail).columnGap)) : null,
      // Part de chaque voisine visible dans le cadre (largeur viewport).
      neighbourVisible: slide
        ? px(((window.innerWidth - slide.getBoundingClientRect().width) / 2) - parseFloat(getComputedStyle(rail).columnGap))
        : null,
      arrows,
      dotsToNextSection: dotRect && nextRect ? px(nextRect.top - dotRect.bottom) : null,
      nextSectionTag: next?.tagName ?? null,
      nextSectionPaddingTop: next ? px(parseFloat(getComputedStyle(next).paddingTop)) : null,
      sectionPaddingBottom: section ? px(parseFloat(getComputedStyle(section).paddingBottom)) : null,
      focals: [...document.querySelectorAll(".fleet-rail img")].map((img) => ({
        alt: img.alt.split(" — ")[0],
        natural: `${img.naturalWidth}×${img.naturalHeight}`,
        objectPosition: getComputedStyle(img).objectPosition,
      })),
    };
  });
}

async function capture(page, name, { index = null } = {}) {
  if (index !== null) {
    await page.evaluate((i) => {
      const track = document.querySelector(".fleet-rail");
      const slide = track.children[i];
      const tr = track.getBoundingClientRect();
      const sr = slide.getBoundingClientRect();
      track.scrollBy({ left: sr.left + sr.width / 2 - (tr.left + tr.width / 2), behavior: "instant" });
    }, index);
    await new Promise((r) => setTimeout(r, 1400));
  }
  await shootSection(page, `${OUT}/${name}.png`);
  return measureTweaks(page);
}

const browser = await launchBrowser();
const fleet = await demoFleetWithPhotos();
console.log(`Flotte : ${fleet.filter((v) => v.status === "available").length} véhicules disponibles (${BASE_URL}).`);

const report = { phase: PHASE, generatedAt: new Date().toISOString(), captures: [] };

for (const rtl of [false, true]) {
  const tag = rtl ? "ar" : "fr";
  const page = await newPage(browser, { width: 375, height: 812, dpr: 2, rtl, fleet });
  await gotoFleet(page, { path: "/fleet-test?source=real" });
  await focusSection(page);

  // 1. Vue de chargement (2e véhicule centré = Clio 5).
  const load = await capture(page, `375-${tag}-chargement`);
  report.captures.push({ file: `375-${tag}-chargement.png`, tag, view: "chargement", ...load });
  console.log(`\n── 375 px ${tag.toUpperCase()} — chargement`);
  console.log(JSON.stringify(load, null, 1));

  if (!rtl) {
    // 2. Peugeot 208 (index 3) : le cas signalé (calandre + plaque).
    const p208 = await capture(page, "375-fr-peugeot-208", { index: 3 });
    report.captures.push({ file: "375-fr-peugeot-208.png", tag, view: "peugeot-208", ...p208 });
    console.log(`\n── 375 px FR — Peugeot 208 (index 3)`);
    console.log(JSON.stringify(p208.focals[3], null, 1));

    // 3. Un cliché par véhicule : contrôle du cadrage, un par un.
    const total = p208.focals.length;
    for (let i = 0; i < total; i += 1) {
      const shot = await capture(page, `375-fr-vehicule-${i + 1}`, { index: i });
      report.captures.push({ file: `375-fr-vehicule-${i + 1}.png`, tag, view: `vehicule-${i + 1}`, focal: shot.focals[i] });
      console.log(` · ${i + 1}/${total} ${shot.focals[i].alt} — ${shot.focals[i].natural} — ${shot.focals[i].objectPosition}`);
    }
  }
  await page.closeContext();
}

await browser.close();
writeFileSync(`${args.out}/_mesures-${PHASE}.json`, JSON.stringify(report, null, 2));
console.log(`\nCaptures : ${OUT} — mesures : ${args.out}/_mesures-${PHASE}.json`);
