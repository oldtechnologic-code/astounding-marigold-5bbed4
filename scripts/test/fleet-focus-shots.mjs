/**
 * VÉRIFICATION VISUELLE + FONCTIONNELLE — carrousel « Notre flotte » à
 * focus central (FleetShowroom / FleetFocusCarousel).
 *
 *   node scripts/test/fleet-focus-shots.mjs --phase before
 *   node scripts/test/fleet-focus-shots.mjs --phase after
 *
 * Prérequis : DEMO_MODE=true FLEET_TEST=on npm run dev  (port 3000)
 * Sorties   : docs/carrousel-focus/{before,after}/*.png + _rapport.json
 *
 * Tout est mesuré dans le DOM (géométrie, états, attributs) ; les captures
 * PNG en sont la preuve visuelle. Aucune donnée du site n'est modifiée :
 * les photos sont injectées dans la réponse réseau du rafraîchissement
 * live (voir fleet-focus-harness.mjs).
 */

import { parseArgs } from "node:util";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import {
  BASE_URL,
  RAIL,
  RAIL_IMG,
  launchBrowser,
  demoFleetWithPhotos,
  newPage,
  gotoFleet,
  focusSection,
  shootSection,
  measure,
  measureChrome,
} from "./fleet-focus-harness.mjs";

const { values: args } = parseArgs({
  options: {
    phase: { type: "string", default: "after" },
    out: { type: "string", default: "docs/carrousel-focus" },
    only: { type: "string" },
  },
});
const PHASE = args.phase;
const OUT = `${args.out}/${PHASE}`;
mkdirSync(OUT, { recursive: true });

/** Erreurs console propres au sandbox (polices Google injoignables,
 *  analytics Vercel, HMR) — sans lien avec le carrousel. */
const IGNORE = [
  /google fonts/i,
  /fonts\.googleapis/i,
  /va\.vercel-scripts/,
  /_vercel\/insights/,
  /favicon/i,
  /react devtools/i,
  /webpack-hmr/,
  /content security policy/i,
  /_rsc=/,
  /Download the React DevTools/i,
];

const results = [];
function check(name, ok, details = "") {
  results.push({ phase: PHASE, name, ok: !!ok, details });
  console.log(`${ok ? "✅" : "❌"} ${name}${details ? ` — ${details}` : ""}`);
}

/** Attend que la slide `index` soit effectivement centrée (≤ 2 px). */
async function waitCentered(page, index, { timeout = 5000 } = {}) {
  await page
    .waitForFunction(
      ({ rail, i }) => {
        const track = document.querySelector(rail);
        const slide = track?.children[i];
        if (!track || !slide) return false;
        const tr = track.getBoundingClientRect();
        const sr = slide.getBoundingClientRect();
        return Math.abs(sr.left + sr.width / 2 - (tr.left + tr.width / 2)) < 2;
      },
      { timeout, polling: 80 },
      { rail: RAIL, i: index },
    )
    .catch(() => {});
  await waitForRest(page, { stable: 300 });
}

/** Attend que la piste soit au repos (position stable pendant `stable` ms). */
async function waitForRest(page, { stable = 520, timeout = 9000 } = {}) {
  await page.waitForFunction(
    ({ rail, stableMs }) => {
      const el = document.querySelector(rail);
      if (!el) return false;
      const left = el.scrollLeft;
      if (window.__restLeft !== left) {
        window.__restLeft = left;
        window.__restAt = Date.now();
        return false;
      }
      return Date.now() - (window.__restAt ?? 0) >= stableMs;
    },
    { timeout, polling: 60 },
    { rail: RAIL, stableMs: stable },
  ).catch(() => {});
  await new Promise((resolve) => setTimeout(resolve, 320));
}

async function scrollToIndex(page, index, { instant = true } = {}) {
  await page.evaluate(
    ({ rail, i, behavior }) => {
      const track = document.querySelector(rail);
      const slide = track?.children[i];
      if (!track || !slide) return;
      const trackRect = track.getBoundingClientRect();
      const slideRect = slide.getBoundingClientRect();
      const delta =
        slideRect.left + slideRect.width / 2 - (trackRect.left + trackRect.width / 2);
      track.scrollBy({ left: delta, behavior });
    },
    { rail: RAIL, i: index, behavior: instant ? "instant" : "smooth" },
  );
  await waitForRest(page);
}

const VIEWPORTS = [
  { name: "375", width: 375, height: 812, dpr: 2 },
  { name: "768", width: 768, height: 1024, dpr: 1.5 },
  { name: "1440", width: 1440, height: 900, dpr: 1 },
];

/** CLS mesuré sur l'état AVANT (_rapport-before.json) : le basculement
 *  FR→RTL après montage déplace toute la page en arabe — c'est un
 *  comportement existant du i18n-provider, pas du carrousel. */
const CLS_BASELINE = (() => {
  const file = `${args.out}/_rapport-before.json`;
  if (!existsSync(file)) return [];
  try {
    return JSON.parse(readFileSync(file, "utf8")).captures ?? [];
  } catch {
    return [];
  }
})();

const report = { phase: PHASE, baseUrl: BASE_URL, generatedAt: new Date().toISOString(), captures: [], checks: results };

async function captureSet(browser, fleet, { rtl, widths = VIEWPORTS, tag }) {
  const shots = [];
  for (const viewport of widths) {
    const page = await newPage(browser, {
      width: viewport.width,
      height: viewport.height,
      dpr: viewport.dpr,
      rtl,
      fleet,
    });
    const errors = [];
    await gotoFleet(page);
    const initialScrollY = await page.evaluate(() => window.scrollY);
    const fresh = await measure(page);
    await focusSection(page);
    const file = `${OUT}/${viewport.name}-${tag}.png`;
    await shootSection(page, file);
    shots.push({ file, viewport: viewport.name, tag, measure: fresh, initialScrollY });
    report.captures.push({
      file,
      viewport: viewport.name,
      lang: rtl ? "ar" : "fr",
      phase: PHASE,
      centeredIndexAtLoad: fresh?.centeredIndex,
      centeredDeltaAtLoad: fresh?.centeredDelta,
      pageHorizontalOverflow: fresh?.pageHorizontalOverflow,
      cls: fresh?.cls,
      initialScrollY,
    });
    const noise = page.__consoleErrors.filter((e) => !IGNORE.some((re) => re.test(e)));
    errors.push(...noise);
    console.log(
      `   · ${viewport.name}px ${tag} → centré sur ${fresh?.centeredIndex} (Δ ${fresh?.centeredDelta}px), ` +
        `débord page ${fresh?.pageHorizontalOverflow}px, CLS ${fresh?.cls?.toFixed?.(4)}, ` +
        `scrollY ${initialScrollY}px, ${noise.length} erreur(s) console`,
    );
    await page.closeContext();
  }
  return shots;
}

const browser = await launchBrowser();
const fleet = await demoFleetWithPhotos();
console.log(`Flotte de démonstration : ${fleet.filter((v) => v.status === "available").length} véhicules disponibles, photos injectées.`);

if (PHASE === "before") {
  await captureSet(browser, fleet, { rtl: false, tag: "fr" });
  await captureSet(browser, fleet, { rtl: true, tag: "ar" });
} else {
  const only = args.only;

  /* ---------- 1. Chargement à froid : 2e véhicule centré ---------- */
  for (const rtl of [false, true]) {
    const shots = await captureSet(browser, fleet, { rtl, tag: rtl ? "ar" : "fr" });
    for (const shot of shots) {
      const expected = Math.min(1, (shot.measure?.count ?? 1) - 1);
      check(
        `Chargement à froid ${shot.viewport}px ${rtl ? "AR" : "FR"} — 2e véhicule centré`,
        shot.measure?.centeredIndex === expected && shot.measure.centeredDelta <= 1.5,
        `index ${shot.measure?.centeredIndex}, Δ ${shot.measure?.centeredDelta}px`,
      );
      check(
        `Chargement à froid ${shot.viewport}px ${rtl ? "AR" : "FR"} — la page ne défile pas verticalement`,
        shot.initialScrollY === 0,
        `scrollY ${shot.initialScrollY}px`,
      );
      check(
        `Chargement à froid ${shot.viewport}px ${rtl ? "AR" : "FR"} — aucun débord horizontal de page`,
        (shot.measure?.pageHorizontalOverflow ?? 0) <= 0,
        `${shot.measure?.pageHorizontalOverflow}px`,
      );
      const baseline = CLS_BASELINE.find(
        (item) => item.viewport === shot.viewport && item.lang === (rtl ? "ar" : "fr"),
      );
      check(
        `Chargement à froid ${shot.viewport}px ${rtl ? "AR" : "FR"} — CLS non dégradé vs avant`,
        (shot.measure?.cls ?? 0) <= (baseline?.cls ?? 0.05) + 0.012,
        `CLS après ${shot.measure?.cls?.toFixed?.(4)} / avant ${baseline?.cls?.toFixed?.(4) ?? "n/d"} (${(shot.measure?.shifts ?? []).join(", ") || "aucun déplacement"})`,
      );
    }
  }

  /* ---------- 2. Compteur, pastilles, flèches, états (375 FR) ---------- */
  if (!only || only === "mobile") {
    const page = await newPage(browser, { width: 375, height: 812, dpr: 2, fleet });
    await gotoFleet(page);
    await focusSection(page);
    let chrome = await measureChrome(page);
    let geo = await measure(page);
    check("En-tête de rail — libellé « Nos véhicules »", chrome.label === "Nos véhicules", chrome.label);
    check("Compteur au chargement — 02/10", chrome.counter === "02/10", chrome.counter);
    check("Compteur — dir=ltr", chrome.counterDir === "ltr", chrome.counterDir);
    check(
      "10 véhicules (> 8) — ligne de progression 120 px au lieu des pastilles",
      chrome.progress !== null && Math.round(chrome.progress.trackWidth) === 120,
      JSON.stringify(chrome.progress),
    );
    check(
      "Flèche précédente ACTIVE au chargement (2e slide centrée)",
      chrome.arrows[0] && chrome.arrows[0].disabled === false && chrome.arrows[0].opacity === 1,
      `disabled=${chrome.arrows[0]?.disabled} opacity=${chrome.arrows[0]?.opacity}`,
    );
    check(
      "États — active scale 1 / opacité 1, voisines scale .82 / opacité .6, lointaines opacité 0",
      geo.slides[1].scale === 1 && geo.slides[1].opacity === 1 &&
        Math.abs(geo.slides[0].scale - 0.82) < 0.01 && geo.slides[0].opacity === 0.6 &&
        geo.slides[3]?.opacity === 0,
      JSON.stringify(geo.slides.slice(0, 4).map((s) => [s.i, s.dataState, s.scale, s.opacity])),
    );
    check(
      "Photo — portrait 3:4, rayon 22 px, object-fit cover",
      Math.abs(chrome.media.ratio - 0.75) < 0.01 && parseFloat(chrome.media.radius) === 22 &&
        chrome.img.objectFit === "cover",
      `ratio ${chrome.media.ratio}, rayon ${chrome.media.radius}, fit ${chrome.img.objectFit}`,
    );
    check(
      "Bouton Réserver — pleine largeur, fond #0a0a0a, rayon 14 px, href fiche véhicule",
      Math.abs(chrome.cta.box.w - geo.slides[1].width) < 1.5 &&
        chrome.cta.box.bg === "rgb(10, 10, 10)" && parseFloat(chrome.cta.box.radius) === 14 &&
        /^\/vehicules\//.test(chrome.cta.href),
      `${chrome.cta.box.w}px vs slide ${geo.slides[1].width}px, ${chrome.cta.box.bg}, r=${chrome.cta.box.radius}, ${chrome.cta.href}`,
    );
    const heightsAtLoad = [...geo.layoutHeights];
    check(
      "Slides non actives — CTA hors active non focusables (tabindex -1)",
      chrome.hiddenCtasFocusable === 0,
      `CTA focusables hors active : ${chrome.hiddenCtasFocusable}`,
    );
    check(
      "Images — srcset/sizes, width/height définis, 3 premières eager, fetchpriority high sur la 2e",
      !!chrome.img.width && !!chrome.img.height && chrome.img.srcset.length > 1 && !!chrome.img.sizes,
      `w=${chrome.img.width} h=${chrome.img.height} srcset=${chrome.img.srcset.join("|")} loading=${chrome.img.loading}`,
    );
    const loadingAttrs = await page.evaluate(
      (rail) =>
        [...document.querySelectorAll(rail)].map((img) => ({
          loading: img.getAttribute("loading"),
          fetchpriority: img.getAttribute("fetchpriority"),
          srcsetW: (img.getAttribute("srcset") ?? "")
            .split(",")
            .map((part) => part.trim().split(/\s+/).pop()),
        })),
      RAIL_IMG,
    );
    check(
      "Chargement des images — 3 premières eager (2e en fetchpriority high), autres lazy",
      loadingAttrs[0]?.loading === "eager" &&
        loadingAttrs[1]?.loading === "eager" && loadingAttrs[1]?.fetchpriority === "high" &&
        loadingAttrs[2]?.loading === "eager" &&
        loadingAttrs.slice(3).every((img) => img.loading === "lazy"),
      JSON.stringify(loadingAttrs.slice(0, 4)),
    );
    const downloaded = await page.evaluate(() =>
      performance
        .getEntriesByType("resource")
        .filter((entry) => entry.name.includes("/_next/image"))
        .map((entry) => ({
          url: entry.name.replace(/^.*\/_next\/image\?/, ""),
          bytes: entry.transferSize,
          type: entry.initiatorType,
        })),
    );
    report.imageRequests = downloaded;
    check(
      "Piste — scroll-snap x mandatory / align center, barre de défilement masquée",
      geo.snapType.includes("x") && geo.snapType.includes("mandatory") && geo.snapAlign === "center",
      `${geo.snapType} / ${geo.snapAlign}`,
    );

    /* --- flèches --- */
    const arrowNext = await page.$(".fleet-rail-arrow--next");
    await arrowNext.click();
    await waitForRest(page);
    geo = await measure(page);
    chrome = await measureChrome(page);
    check("Flèche suivante — avance d'une slide et recentre", geo.centeredIndex === 2 && chrome.counter === "03/10", `index ${geo.centeredIndex}, compteur ${chrome.counter}`);
    check("Ligne de progression — le remplissage suit (≈ 2/9 de 120 px)", chrome.progress !== null && Math.abs(chrome.progress.fillWidth - (2 / 9) * 120) <= 2, JSON.stringify(chrome.progress));
    check(
      "Hauteurs stables quand l'active change — aucun décalage de mise en page",
      JSON.stringify(geo.layoutHeights) === JSON.stringify(heightsAtLoad),
      `avant ${heightsAtLoad.slice(0, 4).join("/")} → après ${geo.layoutHeights.slice(0, 4).join("/")}`,
    );
    await shootSection(page, `${OUT}/375-fr-fleche-suivante.png`);
    report.captures.push({ file: `${OUT}/375-fr-fleche-suivante.png`, viewport: "375", lang: "fr", phase: PHASE, note: "clic flèche suivante → 03/10" });

    /* --- extrémités : flèches désactivées --- */
    await scrollToIndex(page, 0);
    chrome = await measureChrome(page);
    check("Extrémité début — flèche précédente à opacity .35 (disabled)", chrome.arrows[0]?.disabled === true && chrome.arrows[0]?.opacity === 0.35, `disabled=${chrome.arrows[0]?.disabled} opacity=${chrome.arrows[0]?.opacity}`);
    check("Extrémité début — compteur 01/10", chrome.counter === "01/10", chrome.counter);
    await shootSection(page, `${OUT}/375-fr-premiere.png`);
    report.captures.push({ file: `${OUT}/375-fr-premiere.png`, viewport: "375", lang: "fr", phase: PHASE, note: "première slide centrée (01/10)" });
    await scrollToIndex(page, 9);
    chrome = await measureChrome(page);
    geo = await measure(page);
    check("Extrémité fin — flèche suivante désactivée, compteur 10/10", chrome.arrows[1]?.disabled === true && chrome.counter === "10/10", `disabled=${chrome.arrows[1]?.disabled}, ${chrome.counter}`);
    check("Extrémité fin — dernière slide centrée, aucune coupure de piste", geo.centeredIndex === 9 && geo.centeredDelta <= 1.5, `index ${geo.centeredIndex}, Δ ${geo.centeredDelta}`);
    await shootSection(page, `${OUT}/375-fr-derniere.png`);
    report.captures.push({ file: `${OUT}/375-fr-derniere.png`, viewport: "375", lang: "fr", phase: PHASE, note: "dernière slide centrée (10/10)" });


    /* --- clic sur une slide voisine --- */
    await scrollToIndex(page, 3);
    const neighbour = await page.evaluate((rail) => {
      const track = document.querySelector(rail);
      const slide = track.children[4];
      const rect = slide.getBoundingClientRect();
      // Partie VISIBLE de la voisine (son centre peut être hors écran),
      // hors des flèches (centrées sur la photo) et de la barre fixe :
      // on touche la zone des détails masqués, portée par la slide elle-même.
      const x = Math.min(Math.max(rect.left + rect.width * 0.75, 20), window.innerWidth - 20);
      return { x, y: rect.top + rect.height * 0.75, href: slide.querySelector(".fleet-slide__hit")?.getAttribute("href") ?? null };
    }, RAIL);
    const before = await page.evaluate(() => ({ url: location.pathname, hash: location.hash }));
    await page.mouse.click(neighbour.x, neighbour.y);
    await waitForRest(page);
    geo = await measure(page);
    const after = await page.evaluate(() => ({ url: location.pathname, hash: location.hash }));
    check(
      "Slide voisine touchée — recentrée, aucun lien ouvert",
      geo.centeredIndex === 4 && after.url === before.url,
      `index ${geo.centeredIndex}, URL ${before.url} → ${after.url} (lien voisin ${neighbour.href})`,
    );

    /* --- glissement au doigt --- */
    await scrollToIndex(page, 4);
    const swipeFrom = await page.evaluate((rail) => {
      const track = document.querySelector(rail);
      const rect = track.getBoundingClientRect();
      return { x: rect.left + rect.width / 2, y: rect.top + 120 };
    }, RAIL);
    /* Geste au doigt : glissement lent d'environ 60 % d'une slide. La
       vélocité résiduelle (fling) dépend de la charge machine : on vérifie
       donc le SENS et la synchronisation du compteur, pas le cran exact. */
    const drag = async (dx) => {
      await page.touchscreen.touchStart(swipeFrom.x, swipeFrom.y);
      const steps = 10;
      for (let step = 1; step <= steps; step += 1) {
        await page.touchscreen.touchMove(swipeFrom.x + (dx / steps) * step, swipeFrom.y);
        await new Promise((resolve) => setTimeout(resolve, 30));
      }
      await page.touchscreen.touchEnd();
      await waitForRest(page);
    };
    const swipeStart = (await measure(page)).centeredIndex;
    await drag(-140);
    geo = await measure(page);
    chrome = await measureChrome(page);
    check(
      "Glissement au doigt (gauche) — avance d'une slide (± fling), compteur synchronisé",
      geo.centeredIndex >= swipeStart + 1 && geo.centeredIndex <= swipeStart + 2 &&
        chrome.counter === `${String(geo.centeredIndex + 1).padStart(2, "0")}/10`,
      `${swipeStart} → ${geo.centeredIndex}, compteur ${chrome.counter}`,
    );
    const afterLeft = geo.centeredIndex;
    await drag(+140);
    geo = await measure(page);
    chrome = await measureChrome(page);
    check(
      "Glissement au doigt (droite) — recule d'une slide (± fling), compteur synchronisé",
      geo.centeredIndex <= afterLeft - 1 && geo.centeredIndex >= afterLeft - 2 &&
        chrome.counter === `${String(geo.centeredIndex + 1).padStart(2, "0")}/10`,
      `${afterLeft} → ${geo.centeredIndex}, compteur ${chrome.counter}`,
    );

    /* --- clavier --- */
    await page.evaluate((rail) => document.querySelector(rail)?.closest('[role="region"]')?.focus(), RAIL);
    const keyStart = (await measure(page)).centeredIndex;
    await page.keyboard.press("ArrowRight");
    await waitCentered(page, Math.min(keyStart + 1, 9));
    geo = await measure(page);
    check("Clavier → — slide suivante", geo.centeredIndex === keyStart + 1, `${keyStart} → ${geo.centeredIndex}`);
    await page.keyboard.press("ArrowLeft");
    await waitCentered(page, keyStart);
    geo = await measure(page);
    check("Clavier ← — slide précédente", geo.centeredIndex === keyStart, `${keyStart + 1} → ${geo.centeredIndex}`);
    await page.keyboard.press("End");
    await waitCentered(page, 9);
    geo = await measure(page);
    chrome = await measureChrome(page);
    check("Clavier End — dernière slide", geo.centeredIndex === 9 && chrome.counter === "10/10", `index ${geo.centeredIndex}`);
    await page.keyboard.press("Home");
    await waitCentered(page, 0);
    geo = await measure(page);
    chrome = await measureChrome(page);
    check("Clavier Home — première slide", geo.centeredIndex === 0 && chrome.counter === "01/10", `index ${geo.centeredIndex}`);

    /* --- focus visible --- */
    await page.keyboard.press("Tab");
    const focusRing = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || !el.closest?.(".fleet-section")) return null;
      const cs = getComputedStyle(el);
      return { tag: el.tagName, cls: String(el.className).slice(0, 40), color: cs.outlineColor, width: cs.outlineWidth, style: cs.outlineStyle };
    });
    report.focusRing = focusRing;
    check(":focus-visible — contour or 2 px", focusRing && /rgb\(201, 162, 75\)/.test(focusRing.color) && parseFloat(focusRing.width) === 2, JSON.stringify(focusRing));

    /* --- bouton Réserver : destination --- */
    const ctaHref = await page.evaluate(() => {
      const active = document.querySelector('.fleet-slide[data-state="active"]');
      return {
        name: `${active?.querySelector(".fleet-slide__brand")?.textContent} ${active?.querySelector(".fleet-slide__model")?.textContent}`.trim(),
        href: active?.querySelector(".fleet-slide__cta")?.getAttribute("href"),
      };
    });
    await page.evaluate((rail) => {
      const track = document.querySelector(rail);
      track.scrollBy({ left: 0, behavior: "instant" });
    }, RAIL);
    await scrollToIndex(page, 0);
    const firstCta = await page.evaluate(() => {
      const active = document.querySelector('.fleet-slide[data-state="active"]');
      return {
        name: `${active?.querySelector(".fleet-slide__brand")?.textContent} ${active?.querySelector(".fleet-slide__model")?.textContent}`.trim(),
        href: active?.querySelector(".fleet-slide__cta")?.getAttribute("href"),
      };
    });
    check("Bouton Réserver — mène à la fiche du véhicule actif", !!firstCta.href && firstCta.href.startsWith("/vehicules/"), `${firstCta.name} → ${firstCta.href}`);
    const resolved = await page.evaluate(async (href) => {
      const response = await fetch(href, { method: "GET" });
      return { status: response.status, title: (await response.text()).match(/<title>([^<]*)<\/title>/)?.[1] ?? null };
    }, firstCta.href);
    check("Fiche véhicule — la destination répond 200 avec le bon véhicule", resolved.status === 200 && (resolved.title ?? "").includes(firstCta.name.split(" ")[0]), `${resolved.status} — ${resolved.title}`);
    report.cta = { active: ctaHref, first: firstCta, resolved };

    const noise = page.__consoleErrors.filter((e) => !IGNORE.some((re) => re.test(e)));
    check("Erreurs console (mobile, parcours complet)", noise.length === 0, noise.slice(0, 6).join(" | ") || "aucune");
    report.consoleErrors = { filtered: noise, raw: page.__consoleErrors.length };
    await page.closeContext();
  }

  /* ---------- 3. Desktop 1440 : géométrie ---------- */
  if (!only || only === "desktop") {
    const page = await newPage(browser, { width: 1440, height: 900, dpr: 1, fleet });
    await gotoFleet(page);
    await focusSection(page);
    const geo = await measure(page);
    const chrome = await measureChrome(page);
    check("Desktop — slide 380 px, conteneur ≤ 1100 px", Math.round(geo.layoutWidths[0]) === 380 && geo.railRect.width <= 1100.5, `slide ${geo.layoutWidths[0]}px, piste ${geo.railRect.width}px`);
    const visible = geo.slides.filter((s) => s.left > geo.railRect.left - s.width && s.left < geo.railRect.left + geo.railRect.width);
    check("Desktop — trois slides visibles", visible.length >= 3, `${visible.length} slides dans le cadre`);
    check("Desktop — flèches à 22 px à l'extérieur du conteneur", chrome.arrows[0] && chrome.arrows[1] && Math.abs(geo.railRect.left - chrome.arrows[0].right - 22) <= 2 && Math.abs(chrome.arrows[1].left - (geo.railRect.left + geo.railRect.width) - 22) <= 2, `prev right ${chrome.arrows[0]?.right} vs piste left ${geo.railRect.left}; next left ${chrome.arrows[1]?.left} vs piste right ${geo.railRect.left + geo.railRect.width}`);
    const mediaBottom = await page.evaluate(() => {
      const media = document.querySelector('.fleet-slide[data-state="active"] .fleet-slide__media').getBoundingClientRect();
      return { top: media.top, bottom: media.bottom, center: (media.top + media.bottom) / 2 };
    });
    check("Flèches — centrées verticalement sur la photo", chrome.arrows.every((arrow) => Math.abs(arrow.center[1] - mediaBottom.center) <= 2), `flèches ${chrome.arrows.map((a) => a.center[1].toFixed(1)).join("/")} vs photo ${mediaBottom.center.toFixed(1)}`);
    check("Desktop — plus de 8 véhicules : ligne de progression 120 px", chrome.progress !== null && Math.round(chrome.progress.trackWidth) === 120, JSON.stringify(chrome.progress));
    check("Desktop — aucun débord horizontal de page", geo.pageHorizontalOverflow <= 0, `${geo.pageHorizontalOverflow}px`);
    await shootSection(page, `${OUT}/1440-fr-detail.png`);
    report.captures.push({ file: `${OUT}/1440-fr-detail.png`, viewport: "1440", lang: "fr", phase: PHASE, note: "desktop, 2e véhicule centré au chargement" });
    const noise = page.__consoleErrors.filter((e) => !IGNORE.some((re) => re.test(e)));
    check("Erreurs console (desktop)", noise.length === 0, noise.slice(0, 4).join(" | ") || "aucune");
    await page.closeContext();
  }

  /* ---------- 4. RTL (768 + 1440) ---------- */
  if (!only || only === "rtl") {
    for (const viewport of [VIEWPORTS[1], VIEWPORTS[2]]) {
      const page = await newPage(browser, { width: viewport.width, height: viewport.height, dpr: viewport.dpr, rtl: true, fleet });
      await gotoFleet(page);
      await page.waitForFunction(() => document.documentElement.dir === "rtl", { timeout: 15_000 });
      await focusSection(page);
      const geo = await measure(page);
      const chrome = await measureChrome(page);
      check(`RTL ${viewport.name}px — 2e véhicule centré au chargement`, geo.centeredIndex === 1 && geo.centeredDelta <= 1.5, `index ${geo.centeredIndex}, Δ ${geo.centeredDelta}px`);
      const order = await page.evaluate((rail) => {
        const track = document.querySelector(rail);
        const rect = track.getBoundingClientRect();
        return [...track.children].slice(0, 3).map((slide) => {
          const r = slide.getBoundingClientRect();
          return { i: [...track.children].indexOf(slide), left: Math.round(r.left - rect.left), state: slide.dataset.state };
        });
      }, RAIL);
      check(`RTL ${viewport.name}px — 1re slide à droite, 2e au centre, 3e à gauche`, order[0].left > order[1].left && order[1].left > order[2].left && order[1].state === "active", JSON.stringify(order));
      check(`RTL ${viewport.name}px — compteur toujours lu 02/10 (dir=ltr)`, chrome.counter === "02/10" && chrome.counterDir === "ltr", `${chrome.counter} dir=${chrome.counterDir}`);
      const headOrder = await page.evaluate(() => {
        const label = document.querySelector(".fleet-rail-head__label").getBoundingClientRect();
        const count = document.querySelector(".fleet-rail-head__count").getBoundingClientRect();
        return { labelLeft: Math.round(label.left), countLeft: Math.round(count.left) };
      });
      check(`RTL ${viewport.name}px — en-tête inversé (libellé à droite, compteur à gauche)`, headOrder.labelLeft > headOrder.countLeft, JSON.stringify(headOrder));
      const chevrons = await page.evaluate(() => {
        const prev = document.querySelector(".fleet-rail-arrow--prev svg");
        const next = document.querySelector(".fleet-rail-arrow--next svg");
        return { prev: getComputedStyle(prev).transform, next: getComputedStyle(next).transform };
      });
      check(`RTL ${viewport.name}px — chevrons inversés`, chevrons.prev.includes("-1") && chevrons.next.includes("-1"), JSON.stringify(chevrons));
      const arrowSide = await page.evaluate((rail) => {
        const track = document.querySelector(rail).getBoundingClientRect();
        const prev = document.querySelector(".fleet-rail-arrow--prev").getBoundingClientRect();
        return { prevIsRight: prev.left > track.left + track.width / 2, trackCenter: track.left + track.width / 2, prevCenter: prev.left + prev.width / 2 };
      }, RAIL);
      check(`RTL ${viewport.name}px — flèche « précédente » à droite`, arrowSide.prevIsRight, JSON.stringify(arrowSide));
      check(`RTL ${viewport.name}px — aucun débord horizontal`, geo.pageHorizontalOverflow <= 0, `${geo.pageHorizontalOverflow}px`);
      await shootSection(page, `${OUT}/${viewport.name}-ar-detail.png`);
      report.captures.push({ file: `${OUT}/${viewport.name}-ar-detail.png`, viewport: viewport.name, lang: "ar", phase: PHASE, note: "RTL, 2e véhicule centré" });
      await page.closeContext();
    }
  }

  /* ---------- 5. Pastilles (≤ 8 véhicules) via /fleet-test ---------- */
  if (!only || only === "dots") {
    for (const count of [7, 3, 1]) {
      const page = await newPage(browser, { width: 375, height: 812, dpr: 2, fleet });
      await gotoFleet(page, { path: `/fleet-test?n=${count}` });
      await focusSection(page);
      const geo = await measure(page);
      const chrome = await measureChrome(page);
      const expected = Math.min(1, count - 1);
      check(`fleet-test n=${count} — centré sur la slide ${expected + 1} au chargement`, geo.centeredIndex === expected && chrome.counter === `${String(expected + 1).padStart(2, "0")}/${String(count).padStart(2, "0")}`, `index ${geo.centeredIndex}, compteur ${chrome.counter}`);
      if (count > 1) {
        check(`fleet-test n=${count} — pastilles (${count}) avec la ${expected + 1} active`, chrome.dots.length === count && chrome.dots[expected]?.active === true, `${chrome.dots.length} pastilles, active index ${chrome.dots.findIndex((d) => d.active)}`);
        check(`fleet-test n=${count} — flèche précédente ${expected === 0 ? "désactivée" : "active"}`, chrome.arrows[0]?.disabled === (expected === 0), `disabled=${chrome.arrows[0]?.disabled}`);
      } else {
        check("fleet-test n=1 — une seule slide : reste sur 0, flèches désactivées", geo.centeredIndex === 0 && chrome.arrows.every((a) => a.disabled), `index ${geo.centeredIndex}`);
      }
      if (count === 7) {
        check("Pastilles (≤ 8) — 14×4 px, rayon 2, #cfcfcf ; aria-label « Véhicule n »",
          chrome.dots.length === 7 &&
            chrome.dots.every((dot, i) => dot.label === `Véhicule ${i + 1}`) &&
            chrome.dots.filter((d) => !d.active).every((dot) => Math.round(dot.pill.w) === 14 && Math.round(dot.pill.h) === 4 && dot.pill.bg === "rgb(207, 207, 207)"),
          `${chrome.dots.length} pastilles, inactive ${JSON.stringify(chrome.dots.find((d) => !d.active)?.pill)}`);
        check("Pastilles (≤ 8) — active 30×4 bordeaux #8b1021",
          Math.round(chrome.dots[expected].pill.w) === 30 && Math.round(chrome.dots[expected].pill.h) === 4 && chrome.dots[expected].pill.bg === "rgb(139, 16, 33)",
          JSON.stringify(chrome.dots[expected]?.pill));
        const pills = await page.$$(".fleet-rail-dot");
        await pills[5].click();
        await waitForRest(page);
        const moved = await measure(page);
        const movedChrome = await measureChrome(page);
        check("Pastille 6 cliquable — recentre la 6e slide, compteur 06/07", moved.centeredIndex === 5 && movedChrome.counter === "06/07", `index ${moved.centeredIndex}, ${movedChrome.counter}`);
        await shootSection(page, `${OUT}/375-fr-7vehicules.png`);
        report.captures.push({ file: `${OUT}/375-fr-7vehicules.png`, viewport: "375", lang: "fr", phase: PHASE, note: "7 véhicules → pastilles 14×4 / active 30×4" });
      }
      await page.closeContext();
    }
  }

  /* ---------- 6. prefers-reduced-motion ---------- */
  if (!only || only === "motion") {
    const page = await newPage(browser, { width: 375, height: 812, dpr: 2, fleet });
    await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
    await gotoFleet(page);
    await focusSection(page);
    const geo = await measure(page);
    const motion = await page.evaluate((rail) => {
      const track = document.querySelector(rail);
      const slide = track.children[0];
      const details = slide.querySelector(".fleet-slide__details");
      return {
        trackBehavior: getComputedStyle(track).scrollBehavior,
        slideTransition: getComputedStyle(slide).transition,
        detailsTransition: details ? getComputedStyle(details).transition : null,
      };
    }, RAIL);
    check("Reduced motion — 2e véhicule toujours centré au chargement", geo.centeredIndex === 1, `index ${geo.centeredIndex}`);
    const noMotion = (value) => value === "none" || !/450ms|0\.45s|260ms|300ms|0\.26s|0\.3s/.test(value);
    check("Reduced motion — scroll-behavior auto, aucune transition", motion.trackBehavior === "auto" && noMotion(motion.slideTransition) && noMotion(motion.detailsTransition), JSON.stringify(motion));
    await page.evaluate((rail) => document.querySelector(rail)?.closest('[role="region"]')?.focus(), RAIL);
    await page.keyboard.press("ArrowRight");
    await waitForRest(page, { stable: 200 });
    const after = await measure(page);
    check("Reduced motion — les commandes fonctionnent sans animation", after.centeredIndex === 2, `index ${after.centeredIndex}`);
    await shootSection(page, `${OUT}/375-fr-reduced-motion.png`);
    report.captures.push({ file: `${OUT}/375-fr-reduced-motion.png`, viewport: "375", lang: "fr", phase: PHASE, note: "prefers-reduced-motion" });
    await page.closeContext();
  }

  /* ---------- 7. Redimensionnement / rotation ---------- */
  if (!only || only === "resize") {
    const phone = await newPage(browser, { width: 375, height: 812, dpr: 2, fleet });
    await gotoFleet(phone);
    await focusSection(phone);
    await scrollToIndex(phone, 5);
    await phone.setViewport({ width: 812, height: 375, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await new Promise((resolve) => setTimeout(resolve, 900));
    let geo = await measure(phone);
    check("Rotation (375×812 → 812×375) — la slide active reste centrée", geo.centeredIndex === 5 && geo.centeredDelta <= 2, `index ${geo.centeredIndex}, Δ ${geo.centeredDelta}px`);
    await phone.closeContext();

    const desktop = await newPage(browser, { width: 1024, height: 900, dpr: 1, fleet });
    await gotoFleet(desktop);
    await focusSection(desktop);
    await scrollToIndex(desktop, 5);
    await desktop.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
    await new Promise((resolve) => setTimeout(resolve, 900));
    geo = await measure(desktop);
    check("Redimensionnement bureau (1024 → 1440) — la slide active reste centrée", geo.centeredIndex === 5 && geo.centeredDelta <= 2, `index ${geo.centeredIndex}, Δ ${geo.centeredDelta}px`);
    check("Redimensionnement — aucun débord horizontal de page", geo.pageHorizontalOverflow <= 0, `${geo.pageHorizontalOverflow}px`);
    await desktop.closeContext();
  }

  /* ---------- 8. Accessibilité (rôles, libellés) ---------- */
  if (!only || only === "a11y") {
    const page = await newPage(browser, { width: 1440, height: 900, dpr: 1, fleet });
    await gotoFleet(page);
    await focusSection(page);
    const a11y = await page.evaluate((rail) => {
      const track = document.querySelector(rail);
      const region = track.closest('[role="region"]');
      return {
        region: region
          ? {
              role: region.getAttribute("role"),
              roledescription: region.getAttribute("aria-roledescription"),
              label: region.getAttribute("aria-label"),
              tabindex: region.getAttribute("tabindex"),
            }
          : null,
        slides: [...track.children].map((slide) => ({
          role: slide.getAttribute("role"),
          roledescription: slide.getAttribute("aria-roledescription"),
          label: slide.getAttribute("aria-label"),
        })),
        live: (() => {
          const live = document.querySelector(".fleet-rail-live");
          return live ? { polite: live.getAttribute("aria-live"), text: live.textContent.trim() } : null;
        })(),
        details: [...track.children].map((slide) => {
          const details = slide.querySelector(".fleet-slide__details");
          const cta = slide.querySelector(".fleet-slide__cta");
          return {
            state: slide.dataset.state,
            ariaHidden: details?.getAttribute("aria-hidden"),
            tabIndex: cta?.tabIndex,
            visibility: details ? getComputedStyle(details).visibility : null,
            opacity: details ? getComputedStyle(details).opacity : null,
          };
        }),
      };
    }, RAIL);
    report.a11y = a11y;
    check("Région — role=region, aria-roledescription=carrousel, aria-label « Notre flotte », focusable", a11y.region?.role === "region" && a11y.region?.roledescription === "carrousel" && a11y.region?.label === "Notre flotte" && a11y.region?.tabindex === "0", JSON.stringify(a11y.region));
    check("Slides — role=group, aria-roledescription=diapositive, aria-label « n sur N »", a11y.slides.every((slide, i) => slide.role === "group" && slide.roledescription === "diapositive" && slide.label === `${i + 1} sur ${a11y.slides.length}`), JSON.stringify(a11y.slides.slice(0, 3)));
    check("Région aria-live=polite — annonce le véhicule actif", a11y.live?.polite === "polite" && (a11y.live?.text ?? "").length > 2, JSON.stringify(a11y.live));
    check("Détails — aria-hidden + tabindex -1 sur les slides non actives, visibles sur l'active", a11y.details.every((d) => (d.state === "active" ? d.ariaHidden === null && d.tabIndex === 0 && d.visibility === "visible" : d.ariaHidden === "true" && d.tabIndex === -1 && d.visibility === "hidden")), JSON.stringify(a11y.details.slice(0, 3)));
    await page.closeContext();
  }
}

await browser.close();
writeFileSync(`${args.out}/_rapport-${PHASE}.json`, JSON.stringify(report, null, 2));
const failed = results.filter((result) => !result.ok);
console.log(`\n${results.length - failed.length}/${results.length} vérifications OK — rapport : ${args.out}/_rapport-${PHASE}.json`);
if (failed.length) {
  console.log("ÉCHECS :");
  for (const item of failed) console.log(` · ${item.name} — ${item.details}`);
}
