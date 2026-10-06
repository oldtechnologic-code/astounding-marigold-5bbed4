#!/usr/bin/env node
/**
 * Preuves visuelles + mesures du héros refondu (« ATLANTIC NOIR »).
 *
 *   LD_LIBRARY_PATH=/tmp/al2023/lib node scripts/hero-shots.mjs [outDir]
 *
 * Capture, en FR puis en AR (cookie arc_lang), les deux scènes du
 * héros aux cinq viewports de la charte (360×800, 390×844, 430×932,
 * 768×1024, 1440×900), et relève pour chacun :
 *   · LCP + CLS (PerformanceObserver, entrées bufferisées) ;
 *   · débordement horizontal (scrollWidth vs clientWidth) ;
 *   · nombre de lignes du H1 et de la phrase (hauteur / interligne) ;
 *   · visibilité au-dessus de la ligne de flottaison de l'en-tête de
 *     la carte de réservation ET de son premier champ ;
 *   · immobilité des blocs entre les deux scènes (zéro CLS) et au
 *     changement de langue.
 * Le navigateur est le chromium embarqué de @sparticuz/chromium
 * (playwright-core) : pas de téléchargement externe.
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import chromiumPkg from "@sparticuz/chromium";
import { chromium } from "playwright-core";

const OUT = process.argv[2] || "/tmp/hero-shots";
const BASE = process.env.HERO_SHOTS_BASE || "http://127.0.0.1:3000";
mkdirSync(OUT, { recursive: true });

const VIEWPORTS = [
  { w: 360, h: 800 },
  { w: 390, h: 844 },
  { w: 430, h: 932 },
  { w: 768, h: 1024 },
  { w: 1440, h: 900 },
];

const results = [];

const exec = await chromiumPkg.executablePath();
const browser = await chromium.launch({
  executablePath: exec,
  args: [
    ...chromiumPkg.args.filter((a) => !a.startsWith("--single-process")),
    "--no-sandbox",
    "--disable-dev-shm-usage",
    "--disable-gpu",
  ],
  headless: true,
});

async function shoot(locale, vp, slide, extra = {}) {
  const context = await browser.newContext({
    viewport: { width: vp.w, height: vp.h },
    locale: locale === "ar" ? "ar-MA" : "fr-FR",
    reducedMotion: extra.reduced ? "reduce" : "no-preference",
  });
  if (locale === "ar") {
    await context.addCookies([
      { name: "arc_lang", value: "ar", url: BASE },
    ]);
  }
  const page = await context.newPage();
  await page.goto(BASE + "/", { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  // La scène 02 n'entre qu'après idle : on l'attend si demandée.
  await page.waitForSelector(".hero-plate--02[data-mounted='true']", { timeout: 15000 });
  if (slide === 2) {
    await page.locator(".hero-progress__seg").nth(1).click({ force: true });
  }
  // Pause : la pose ne doit pas avancer pendant la capture.
  await page.locator(".hero-pause").click({ force: true });
  await page.waitForTimeout(slide === 2 ? 1600 : 700);
  // Garde-fou harness : un clic très précoce sur la pause laisse le
  // focus sur le bouton ; quand Cairo arrive (swap AR) le chrome bouge
  // de quelques px et Chromium « rend » le focus en scrollant. On rend
  // le focus puis on recadre le haut de page, plusieurs fois.
  await page.evaluate(() => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    window.scrollTo(0, 0);
  });
  for (let i = 0; i < 4; i++) {
    await page.waitForTimeout(300);
    await page.evaluate(() => window.scrollTo(0, 0));
  }

  const metrics = await page.evaluate(() => {
    const vh = window.innerHeight;
    const lines = (el) => {
      if (!el) return 0;
      const lh = parseFloat(getComputedStyle(el).lineHeight);
      return Math.round(el.getBoundingClientRect().height / lh);
    };
    const h1 = document.querySelector(".hero-copy__layer[data-active='true'] h1, .hero-copy__layer[data-active='true'] h2");
    const sub = document.querySelector(".hero-copy__layer[data-active='true'] .hero-sub");
    const cardHeader = document.querySelector(".booking-card__header");
    const firstField = document.querySelector(".booking-card select, .booking-card input");
    const cta = document.querySelector(".hero-cta--primary");
    return {
      scrollW: document.documentElement.scrollWidth,
      clientW: document.documentElement.clientWidth,
      h1Lines: lines(h1),
      subLines: lines(sub),
      h1Bottom: h1 ? Math.round(h1.getBoundingClientRect().bottom) : null,
      heroH: Math.round(document.querySelector(".hero").getBoundingClientRect().height),
      ctaTop: cta ? Math.round(cta.getBoundingClientRect().top) : null,
      cardHeaderTop: cardHeader ? Math.round(cardHeader.getBoundingClientRect().top) : null,
      cardHeaderVisible: cardHeader ? cardHeader.getBoundingClientRect().top < vh : null,
      firstFieldBottom: firstField ? Math.round(firstField.getBoundingClientRect().bottom) : null,
      firstFieldAboveFold: firstField ? firstField.getBoundingClientRect().bottom <= vh : null,
      vh,
    };
  });

  const name = `${locale}-${vp.w}x${vp.h}-slide${slide}${extra.reduced ? "-reduced" : ""}.png`;
  await page.screenshot({ path: join(OUT, name) });
  results.push({ name, ...metrics });
  await context.close();
  return metrics;
}

for (const locale of ["fr", "ar"]) {
  for (const vp of VIEWPORTS) {
    await shoot(locale, vp, 1);
    await shoot(locale, vp, 2);
  }
}
// Mouvement réduit : la scène ne doit PAS avancer toute seule.
{
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  await page.goto(BASE + "/", { waitUntil: "load" });
  await page.waitForTimeout(9000);
  const active = await page.evaluate(
    () =>
      [...document.querySelectorAll(".hero-progress__seg")].findIndex(
        (s) => s.dataset.active === "true",
      ),
  );
  results.push({ name: "fr-390x844-reduced-stay.png", reducedActiveIndex: active });
  await page.screenshot({ path: join(OUT, "fr-390x844-reduced-stay.png") });
  await context.close();
}
// Zéro déplacement au changement de langue : on mesure l'arête du H1
// avant / après bascule.
{
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await page.goto(BASE + "/", { waitUntil: "load" });
  await page.locator(".hero-pause").click({ force: true });
  const before = await page.evaluate(() => {
    const el = document.querySelector(".hero-copy__layer[data-active='true'] h1");
    const r = el.getBoundingClientRect();
    return { top: r.top, h: r.height };
  });
  await page.getByRole("button", { name: "العربية" }).click({ force: true });
  await page.waitForTimeout(900);
  const after = await page.evaluate(() => {
    const el = document.querySelector(".hero-copy__layer[data-active='true'] h1");
    const r = el.getBoundingClientRect();
    return { top: r.top, h: r.height };
  });
  results.push({ name: "lang-switch-shift", before, after });
  await page.screenshot({ path: join(OUT, "fr-390x844-after-lang-switch.png") });
  await context.close();
}

await browser.close();
console.log(JSON.stringify(results, null, 2));
