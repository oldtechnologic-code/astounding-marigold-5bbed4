/**
 * Harnais de vérification du carrousel « Notre flotte à la une ».
 *
 * Environnement sandbox : seul registry.npmjs.org est joignable — le
 * Chromium est donc celui de @sparticuz/chromium (binaire inclus dans le
 * paquet npm), piloté par puppeteer-core :
 *
 *   npm i --no-save @sparticuz/chromium puppeteer-core
 *   node scripts/test/fleet-carousel-e2e.mjs before|after|all
 *
 * Le serveur de développement doit tourner (voir scripts/test/fleet-test
 * dans le README de vérification) :
 *
 *   DEMO_MODE=true FLEET_TEST=on npm run dev
 */

import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import chromium, { inflate } from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";

export const BASE_URL = process.env.BASE_URL ?? "http://localhost:3000";

/** Binaire Chromium + bibliothèques partagées, extraits une seule fois. */
export async function ensureChromium() {
  const bin = join(tmpdir(), "chromium");
  const libs = join(tmpdir(), "al2023", "lib");
  if (!existsSync(bin)) await chromium.executablePath();
  if (!existsSync(libs)) {
    await inflate(
      join(process.cwd(), "node_modules/@sparticuz/chromium/bin/al2023.tar.br"),
    );
  }
  return { bin, libs };
}

export async function launchBrowser() {
  const { bin, libs } = await ensureChromium();
  return puppeteer.launch({
    executablePath: bin,
    args: [...chromium.args, "--no-sandbox", "--disable-dev-shm-usage"],
    headless: true,
    env: { ...process.env, LD_LIBRARY_PATH: libs },
  });
}

/**
 * Nouvelle page : viewport donné, interception de /api/public/vehicles
 * (réponse vide → les véhicules SSR font foi, aucun rafraîchissement
 * ne vient perturber les mesures), RTL optionnel via la vraie clé de
 * préférence du site (arc_lang, lue par I18nProvider au montage).
 */
export async function newPage(
  browser,
  {
    width,
    height = 900,
    reducedMotion = false,
    rtl = false,
    deviceScaleFactor = 1,
  } = {},
) {
  const page = await browser.newPage();
  await page.setViewport({ width, height, deviceScaleFactor });
  if (reducedMotion) {
    await page.emulateMediaFeatures([
      { name: "prefers-reduced-motion", value: "reduce" },
    ]);
  }
  if (rtl) {
    await page.evaluateOnNewDocument(() => {
      try {
        window.localStorage.setItem("arc_lang", "ar");
      } catch {
        /* stockage indisponible : la page reste en FR */
      }
    });
  }
  await page.setRequestInterception(true);
  page.on("request", (request) => {
    if (request.url().includes("/api/public/vehicles")) {
      request.respond({
        status: 200,
        contentType: "application/json",
        body: "[]",
      });
    } else {
      request.continue();
    }
  });
  return page;
}

export async function goto(page, path) {
  await page.goto(`${BASE_URL}${path}`, {
    waitUntil: "networkidle2",
    timeout: 90_000,
  });
  // Hydratation React + application de la locale stockée.
  await page.waitForFunction(
    () => document.readyState === "complete" && !!document.querySelector(".snap-rail"),
    { timeout: 30_000 },
  );
}

/** Attend que les cartes actuellement dans la fenêtre du rail soient révélées. */
export async function waitForReveals(page, { settle = 1200 } = {}) {
  await page.waitForFunction(() => {
    const cards = [...document.querySelector(".snap-rail")?.children ?? []];
    if (cards.length === 0) return false;
    const rail = document.querySelector(".snap-rail").getBoundingClientRect();
    return cards.every((c) => {
      const r = c.getBoundingClientRect();
      const inWindow = r.left < rail.right + 1 && r.right > rail.left - 1;
      return !inWindow || c.getAttribute("data-visible") === "true";
    });
  }, { timeout: 20_000 }).catch(() => {});
  await new Promise((r) => setTimeout(r, settle));
}

/**
 * Attend que scrollLeft se stabilise (fin d'un défilement animé).
 *
 * Machine à deux phases : (1) « départ » — un défilement fluide ne bouge
 * pas la position SYNCHRONEMENT après scrollTo ; on laisse donc jusqu'à
 * 400 ms pour voir un mouvement (au-delà : le rail était déjà au repos,
 * par exemple défilement refusé) ; (2) « stabilité » — la position ne
 * doit plus changer pendant `stable` ms. L'état est remis à zéro à chaque
 * appel : jamais de résolution immédiate sur une position héritée de
 * l'appel précédent.
 */
export async function waitForRailRest(page, { stable = 500, timeout = 15_000 } = {}) {
  await page.evaluate(() => {
    window.__restPhase = "start";
    window.__restLeft = undefined;
    window.__restT0 = undefined;
  });
  await page.waitForFunction(
    (stableMs) => {
      const rail = document.querySelector(".snap-rail");
      if (!rail) return false;
      const now = Date.now();
      const left = rail.scrollLeft;
      if (window.__restPhase === "start") {
        window.__restLeft = left;
        window.__restT0 = now;
        window.__restPhase = "depart";
        return false;
      }
      if (window.__restPhase === "depart") {
        if (Math.abs(left - window.__restLeft) > 1) {
          window.__restPhase = "stable";
          window.__restLeft = left;
          window.__restT = now;
        } else if (now - window.__restT0 >= 400) {
          window.__restPhase = "stable";
          window.__restT = now;
        }
        return false;
      }
      if (window.__restLeft !== left) {
        window.__restLeft = left;
        window.__restT = now;
        return false;
      }
      return now - window.__restT >= stableMs;
    },
    { timeout, polling: 80 },
    stable,
  );
  return railScrollLeft(page);
}

export async function railScrollLeft(page) {
  return page.evaluate(() => document.querySelector(".snap-rail")?.scrollLeft ?? null);
}

/**
 * Mesure complète du rail (géométrie, cartes visibles, débords de page
 * et de texte). Tout est chiffré : c'est la source de vérité des
 * assertions, les captures n'en sont que la preuve visuelle.
 */
export async function measureRail(page) {
  return page.evaluate(() => {
    const rail = document.querySelector(".snap-rail");
    if (!rail) return null;
    const section = rail.closest("section");
    const rs = getComputedStyle(rail);
    const railRect = rail.getBoundingClientRect();
    const cards = [...rail.children].map((c) => {
      const r = c.getBoundingClientRect();
      const fullyVisible =
        r.left >= railRect.left - 0.5 && r.right <= railRect.right + 0.5 && r.width > 1;
      const intersecting = r.left < railRect.right - 1 && r.right > railRect.left + 1;
      return {
        left: +r.left.toFixed(2),
        right: +r.right.toFixed(2),
        width: +r.width.toFixed(2),
        fullyVisible,
        intersecting,
      };
    });
    // Débord de TEXTE : un élément porteur de texte qui dépasserait son
    // cadre horizontalement. Les décors sans texte sont exclus — le
    // balayage de lumière (.card-vehicle__sheen) déborde volontairement
    // (translateX(-42%) au repos) et ne coupe rien.
    let textOverflow = false;
    let overflowSample = null;
    for (const card of rail.children) {
      const cr = card.getBoundingClientRect();
      for (const el of card.querySelectorAll("*")) {
        if (!el.textContent || el.textContent.trim() === "") continue;
        const er = el.getBoundingClientRect();
        if (er.width === 0) continue;
        if (er.left < cr.left - 1 || er.right > cr.right + 1) {
          textOverflow = true;
          overflowSample = `${el.tagName}.${String(el.className).slice(0, 30)} [${er.left.toFixed(0)},${er.right.toFixed(0)}] hors de la carte [${cr.left.toFixed(0)},${cr.right.toFixed(0)}]`;
        }
      }
    }
    const arrows = [...section.querySelectorAll("button")].map((b) => ({
      label: b.getAttribute("aria-label"),
      visible: getComputedStyle(b).display !== "none",
      rect: (() => {
        const r = b.getBoundingClientRect();
        return { left: +r.left.toFixed(1), right: +r.right.toFixed(1), top: +r.top.toFixed(1) };
      })(),
    }));
    // Bloc « barre de progression + pastilles » : le div[aria-hidden] qui
    // contient la barre .bg-red (les autres div[aria-hidden] sont des
    // décors de cartes). display:none = masqué au palier courant.
    const progressBlocks = [...section.querySelectorAll('div[aria-hidden="true"]')]
      .filter((d) => d.querySelector(".bg-red"))
      .map((d) => getComputedStyle(d).display === "none");
    return {
      dir: rs.direction,
      railDisplay: rs.display,
      railOverflowX: rs.overflowX,
      railWidth: +railRect.width.toFixed(2),
      railLeft: +railRect.left.toFixed(2),
      railRight: +railRect.right.toFixed(2),
      clientWidth: rail.clientWidth,
      scrollWidth: rail.scrollWidth,
      scrollLeft: rail.scrollLeft,
      scrollable: rail.scrollWidth - rail.clientWidth > 1,
      cardCount: cards.length,
      fullyVisibleCount: cards.filter((c) => c.fullyVisible).length,
      intersectingCount: cards.filter((c) => c.intersecting).length,
      cards,
      arrows,
      pageScrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      horizontalPageScroll:
        document.documentElement.scrollWidth - document.documentElement.clientWidth,
      textOverflow,
      overflowSample,
      progressBarHidden: progressBlocks.length > 0 && progressBlocks.every(Boolean),
    };
  });
}

/** Capture la section showroom (pas toute la page). */
export async function shootSection(page, file) {
  const clip = await page.evaluate(() => {
    const rail = document.querySelector(".snap-rail");
    const section = rail.closest("section");
    const r = section.getBoundingClientRect();
    return { x: r.x, y: r.y, width: Math.ceil(r.width), height: Math.ceil(r.height) };
  });
  await page.screenshot({ path: file, clip });
}

/** Formatage d'un rapport ligne par ligne. */
export function report(lines) {
  console.log(lines.join("\n"));
}
