/**
 * Harnais de vérification — carrousel « Notre flotte » à focus central.
 *
 * Environnement sandbox : seul registry.npmjs.org est joignable, le
 * Chromium est donc celui de @sparticuz/chromium piloté par
 * puppeteer-core (même recette que fleet-carousel-harness.mjs) :
 *
 *   npm i --no-save @sparticuz/chromium puppeteer-core
 *   DEMO_MODE=true FLEET_TEST=on npm run dev
 *   node scripts/test/fleet-focus-shots.mjs --phase before|after
 *
 * Les véhicules viennent du repli démo (src/lib/seed.ts) : leurs photos
 * (`imageUrl`) y sont nulles. Le harnais INTERCEPTE la réponse de
 * /api/public/vehicles — lue par `useLiveVehicles` au montage — pour y
 * injecter de vraies photos du dossier public/ : la mise en scène est
 * ainsi vérifiée sur des photographies réelles (paysage 1376×768 et un
 * portrait 2160×3840) SANS toucher aux données du site.
 */

import { existsSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import chromium, { inflate } from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";

export const BASE_URL = process.env.BASE_URL ?? "http://localhost:3000";

/** Sélecteur de la piste — l'ancienne (Embla) comme la nouvelle.
 *  (Jamais composer `${RAIL} img` : la virgule casserait le sélecteur
 *  descendant — utiliser RAIL_IMG.) */
export const RAIL = `.fleet-rail, .fleet-section [aria-roledescription="carousel"] > div`;
/** Images des slides du nouveau carrousel. */
export const RAIL_IMG = `.fleet-rail img`;

/**
 * PHOTOS DE LA FLOTTE RÉELLE — les mêmes clichés que la base Supabase de
 * production, rapatriés dans `fleet-real/` puis servis depuis
 * `public/fleet-real/` (l'optimiseur d'images de Next ne sert que ce qui
 * vit sous `public/`). La correspondance se fait par IDENTIFIANT de
 * véhicule, jamais par position : une photo ne peut pas glisser d'un
 * véhicule à l'autre.
 */
const PHOTO_BY_VEHICLE_ID = {
  cmtp4mh77000jr0xhmu28bzzo: "/fleet-real/tucson.jpg",            // HYUNDAI Tucson 2026
  cmtp4mh78000lr0xhogjdvejk: "/fleet-real/peugeot-308.jpg",       // Peugeot 308 2024
  cmtp4mh76000hr0xh9oyhttto: "/fleet-real/peugeot-208-2024.jpg",  // PEUGEOT 208 2024
  cmuc375cg0003jt04dsgom8p1: "/fleet-real/peugeot-208-2026.jpg",  // PEUGEOT 208 2026
  cmtp4mh75000fr0xhxvbimgf9: "/fleet-real/seat-ateca-2026.jpg",   // SEAT ATECA 2026
  cmtp4mh7f000xr0xhk814k549: "/fleet-real/seat-ateca-2025.jpg",   // SEAT ATECA 2025
};

async function ensureChromium() {
  const bin = join(tmpdir(), "chromium");
  const libs = join(tmpdir(), "al2023", "lib");
  if (!existsSync(bin)) await chromium.executablePath();
  if (!existsSync(libs)) {
    await inflate(join(process.cwd(), "node_modules/@sparticuz/chromium/bin/al2023.tar.br"));
  }
  return { bin, libs };
}

export async function launchBrowser() {
  const { bin, libs } = await ensureChromium();
  return puppeteer.launch({
    executablePath: bin,
    args: [...chromium.args, "--no-sandbox", "--disable-dev-shm-usage", "--font-render-hinting=none"],
    headless: true,
    env: { ...process.env, LD_LIBRARY_PATH: libs },
  });
}

/**
 * Flotte de démonstration + photos réelles (aucune donnée du site n'est
 * modifiée : c'est la réponse réseau du rafraîchissement live qui est
 * mise en scène).
 */
export async function demoFleetWithPhotos() {
  /* FLOTTE RÉELLE rapatriée dans `fleet-real/` (la base Supabase de
     production n'est pas joignable depuis le bac à sable) : 11 véhicules,
     6 disponibles avec leur photo. La photo est posée par IDENTIFIANT de
     véhicule — jamais par position. */
  const real = JSON.parse(readFileSync(join(process.cwd(), "fleet-real/fleet.json"), "utf8"));
  return real.map((vehicle) => ({
    ...vehicle,
    imageUrl: vehicle.imageUrl ? PHOTO_BY_VEHICLE_ID[vehicle.id] ?? null : null,
  }));
}

/**
 * Nouvelle page : viewport, locale (cookie + localStorage `arc_lang`, la
 * vraie clé lue par I18nProvider), interception de la flotte, relevé des
 * erreurs console et des déplacements de mise en page (CLS).
 */
export async function newPage(browser, { width, height = 900, dpr = 1, rtl = false, fleet }) {
  const page = await browser.newPage();
  /* Isolement de la locale : toutes les pages partagent le profil du
     navigateur, or `arc_lang` (localStorage + cookie) est la vraie clé de
     langue du site — une page arabe ne doit pas fuir vers la suivante.
     On repart donc d'un stockage vierge à chaque document. */
  await page.deleteCookie({ name: "arc_lang", url: BASE_URL }).catch(() => {});
  await page.goto(BASE_URL, { waitUntil: "domcontentloaded" }).catch(() => {});
  await page.evaluate(() => {
    try {
      window.localStorage.removeItem("arc_lang");
    } catch {
      /* stockage indisponible */
    }
  });
  await page.deleteCookie({ name: "arc_lang", url: BASE_URL }).catch(() => {});
  try {
    await page.deleteCookie({ name: "arc_lang", url: BASE_URL });
  } catch {
    /* pas de cookie à retirer */
  }
  await page.setViewport({ width, height, deviceScaleFactor: dpr, isMobile: width < 900, hasTouch: width < 900 });
  if (rtl) {
    await page.evaluateOnNewDocument(() => {
      try {
        window.localStorage.setItem("arc_lang", "ar");
      } catch {
        /* stockage indisponible */
      }
    });
    await page.setCookie({ name: "arc_lang", value: "ar", url: BASE_URL });
  }


  const consoleErrors = [];
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  page.on("pageerror", (error) => consoleErrors.push(`pageerror: ${error.message}`));
  page.on("requestfailed", (request) => {
    consoleErrors.push(`requestfailed: ${request.url()} — ${request.failure()?.errorText}`);
  });

  await page.setRequestInterception(true);
  page.on("request", (request) => {
    if (request.url().includes("/api/public/vehicles")) {
      request.respond({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(fleet),
      });
      return;
    }
    request.continue();
  });

  page.closeContext = () => page.close();

  // CLS : somme des déplacements imprévus, mesurée dans la page.
  await page.evaluateOnNewDocument(() => {
    window.__cls = 0;
    window.__shifts = [];
    try {
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (entry.hadRecentInput) continue;
          window.__cls += entry.value;
          window.__shifts.push(
            `${entry.value.toFixed(4)} @${Math.round(entry.startTime)}ms`,
          );
        }
      }).observe({ type: "layout-shift", buffered: true });
    } catch {
      /* PerformanceObserver indisponible */
    }
  });

  page.__consoleErrors = consoleErrors;
  return page;
}

export async function gotoFleet(page, { path = "/", settle = 1400 } = {}) {
  await page.goto(`${BASE_URL}${path}`, { waitUntil: "networkidle2", timeout: 120_000 });
  await page.waitForFunction(
    (rail) => document.readyState === "complete" && !!document.querySelector(rail),
    { timeout: 60_000 },
    RAIL,
  );
  // Rafraîchissement live : les photos injectées doivent être en place
  // avant toute mesure (sinon on mesure les tuiles de repli).
  await page.waitForFunction(
    (rail) => {
      const slides = document.querySelectorAll(rail);
      return slides.length === 0 || [...slides].some((img) => img.currentSrc !== "");
    },
    { timeout: 30_000 },
    RAIL_IMG,
  ).catch(() => {});
  await new Promise((resolve) => setTimeout(resolve, settle));
}

/** Amène la section flotte au centre de l'écran (sans toucher au rail). */
export async function focusSection(page, { block = "center" } = {}) {
  await page.evaluate(
    (b) => {
      document.querySelector(".fleet-section")?.scrollIntoView({ block: b, behavior: "instant" });
    },
    block,
  );
  await new Promise((resolve) => setTimeout(resolve, 500));
}

/** Capture de la section seule (chrome flottante masquée). */
export async function shootSection(page, file) {
  const section = await page.$(".fleet-section");
  await page.evaluate(() => {
    const keep = document.querySelector(".fleet-section");
    document.querySelectorAll("body *").forEach((el) => {
      if (keep && keep.contains(el)) return;
      const position = getComputedStyle(el).position;
      if ((position === "fixed" || position === "sticky") && el.offsetHeight > 0) {
        el.dataset.arcHidden = "1";
        el.style.visibility = "hidden";
      }
    });
    document.querySelectorAll("nextjs-portal").forEach((el) => (el.style.display = "none"));
  });
  await new Promise((resolve) => setTimeout(resolve, 200));
  if (section) await section.screenshot({ path: file, captureBeyondViewport: true });
  else await page.screenshot({ path: file, fullPage: false });
  await page.evaluate(() => {
    document.querySelectorAll("[data-arc-hidden]").forEach((el) => {
      el.style.visibility = "";
      delete el.dataset.arcHidden;
    });
  });
  return file;
}

/** Mesures chiffrées du rail : géométrie, états, débord de page. */
export async function measure(page) {
  return page.evaluate((railSelector) => {
    const rail = document.querySelector(railSelector);
    if (!rail) return null;
    const railRect = rail.getBoundingClientRect();
    const center = railRect.left + railRect.width / 2;
    const slides = [...rail.children];
    const closest = slides
      .map((slide, i) => {
        const r = slide.getBoundingClientRect();
        return { i, delta: Math.abs(r.left + r.width / 2 - center), rect: r };
      })
      .sort((a, b) => a.delta - b.delta)[0];
    const state = (el) => {
      const cs = getComputedStyle(el);
      const scaleOf = () => {
        if (!cs.transform || cs.transform === "none") return 1;
        try {
          return +new DOMMatrixReadOnly(cs.transform).a.toFixed(3);
        } catch {
          return null;
        }
      };
      return {
        dataState: el.dataset.state ?? null,
        scale: scaleOf(),
        opacity: +(+cs.opacity).toFixed(2),
        visibility: cs.visibility,
      };
    };
    return {
      direction: getComputedStyle(rail).direction,
      scrollLeft: +rail.scrollLeft.toFixed(1),
      scrollWidth: rail.scrollWidth,
      clientWidth: rail.clientWidth,
      railRect: { left: +railRect.left.toFixed(1), width: +railRect.width.toFixed(1) },
      paddingInlineStart: getComputedStyle(rail).paddingInlineStart,
      gap: getComputedStyle(rail).columnGap,
      snapType: getComputedStyle(rail).scrollSnapType,
      snapAlign: slides[0] ? getComputedStyle(slides[0]).scrollSnapAlign : null,
      count: slides.length,
      centeredIndex: closest ? closest.i : null,
      centeredDelta: closest ? +closest.delta.toFixed(2) : null,
      slides: slides.map((slide, i) => ({
        i,
        width: +slide.getBoundingClientRect().width.toFixed(1),
        height: +slide.getBoundingClientRect().height.toFixed(1),
        left: +slide.getBoundingClientRect().left.toFixed(1),
        snapAlign: getComputedStyle(slide).scrollSnapAlign,
        ...state(slide),
      })),
      layoutHeights: slides.map((slide) => slide.offsetHeight),
      layoutWidths: slides.map((slide) => slide.offsetWidth),
      pageHorizontalOverflow:
        document.documentElement.scrollWidth - document.documentElement.clientWidth,
      bodyOverflow: document.body.scrollWidth - document.body.clientWidth,
      cls: window.__cls ?? null,
      shifts: window.__shifts ?? [],
    };
  }, RAIL);
}

/** Éléments d'interface du carrousel (compteur, pastilles, flèches). */
export async function measureChrome(page) {
  return page.evaluate(() => {
    const section = document.querySelector(".fleet-section");
    if (!section) return null;
    const text = (selector) => section.querySelector(selector)?.textContent?.trim() ?? null;
    const dots = [...section.querySelectorAll(".fleet-rail-dot")];
    const arrows = [...section.querySelectorAll(".fleet-rail-arrow")];
    const active = section.querySelector('.fleet-slide[data-state="active"]');
    const cta = active?.querySelector(".fleet-slide__cta");
    const hiddenCtas = [...section.querySelectorAll('.fleet-slide:not([data-state="active"]) .fleet-slide__cta')];
    const img = active?.querySelector("img");
    return {
      label: text(".fleet-rail-head__label"),
      counter: text(".fleet-rail-head__count"),
      counterDir: section.querySelector(".fleet-rail-head__count")?.getAttribute("dir") ?? null,
      live: text(".fleet-rail-live"),
      dots: dots.map((dot) => ({
        label: dot.getAttribute("aria-label"),
        active: dot.dataset.active === "true" || dot.getAttribute("aria-current") === "true",
        pill: (() => {
          const pill = dot.querySelector(".fleet-rail-dot__pill") ?? dot;
          const r = pill.getBoundingClientRect();
          return { w: +r.width.toFixed(1), h: +r.height.toFixed(1), bg: getComputedStyle(pill).backgroundColor };
        })(),
      })),
      progress: (() => {
        const el = section.querySelector(".fleet-rail-progress__fill");
        if (!el) return null;
        const track = section.querySelector(".fleet-rail-progress");
        return {
          trackWidth: +track.getBoundingClientRect().width.toFixed(1),
          fillWidth: +el.getBoundingClientRect().width.toFixed(1),
          bg: getComputedStyle(el).backgroundColor,
        };
      })(),
      arrows: arrows.map((arrow) => {
        const r = arrow.getBoundingClientRect();
        const cs = getComputedStyle(arrow);
        return {
          label: arrow.getAttribute("aria-label"),
          disabled: arrow.disabled,
          opacity: +(+cs.opacity).toFixed(2),
          size: [+r.width.toFixed(1), +r.height.toFixed(1)],
          center: [+r.left.toFixed(1) + +r.width.toFixed(1) / 2, +r.top.toFixed(1) + +r.height.toFixed(1) / 2],
          left: +r.left.toFixed(1),
          right: +r.right.toFixed(1),
          bg: cs.backgroundColor,
          backdrop: cs.backdropFilter || cs.webkitBackdropFilter,
          shadow: cs.boxShadow,
        };
      }),
      activeIndex: active ? [...active.parentElement.children].indexOf(active) : null,
      activeName: `${active?.querySelector(".fleet-slide__brand")?.textContent ?? ""} ${active?.querySelector(".fleet-slide__model")?.textContent ?? ""}`.trim(),
      cta: cta
        ? {
            href: cta.getAttribute("href"),
            text: cta.textContent.trim(),
            tabIndex: cta.tabIndex,
            ariaHidden: cta.closest(".fleet-slide__details")?.getAttribute("aria-hidden"),
            box: (() => {
              const r = cta.getBoundingClientRect();
              const cs2 = getComputedStyle(cta);
              return {
                w: +r.width.toFixed(1),
                h: +r.height.toFixed(1),
                bg: cs2.backgroundColor,
                color: cs2.color,
                radius: cs2.borderRadius,
              };
            })(),
          }
        : null,
      hiddenCtasFocusable: hiddenCtas.filter((el) => el.tabIndex >= 0).length,
      img: img
        ? {
            currentSrc: img.currentSrc,
            srcset: (img.getAttribute("srcset") ?? "").split(",").map((s) => s.trim().split(" ").pop()),
            sizes: img.getAttribute("sizes"),
            width: img.getAttribute("width"),
            height: img.getAttribute("height"),
            loading: img.getAttribute("loading"),
            fetchpriority: img.getAttribute("fetchpriority"),
            natural: [img.naturalWidth, img.naturalHeight],
            objectFit: getComputedStyle(img).objectFit,
            objectPosition: getComputedStyle(img).objectPosition,
          }
        : null,
      media: (() => {
        const media = active?.querySelector(".fleet-slide__media");
        if (!media) return null;
        const r = media.getBoundingClientRect();
        const cs = getComputedStyle(media);
        return {
          w: +r.width.toFixed(1),
          h: +r.height.toFixed(1),
          ratio: +(r.width / r.height).toFixed(3),
          radius: cs.borderRadius,
        };
      })(),
    };
  });
}
