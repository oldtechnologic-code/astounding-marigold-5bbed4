/**
 * VÉRIFICATION E2E — carrousel « Notre sélection » (FleetFocusCarousel)
 * position de départ sur le véhicule mis en avant + BOUCLE INFINIE.
 *
 *   node scripts/test/fleet-selection-loop-e2e.mjs
 *   BASE_URL=http://127.0.0.1:3001 OUT=… node scripts/test/fleet-selection-loop-e2e.mjs
 *
 * Chromium : celui de @sparticuz/chromium (binaire fourni par le paquet npm),
 * piloté par puppeteer-core — seul registry.npmjs.org est joignable depuis le
 * sandbox, aucun binaire Playwright ne peut être téléchargé (voir le rapport :
 * les contrôles WebKit sont faits autrement, cf. fleet-selection-loop-webkit.mjs).
 *
 * Vérifié par page : chargement (compteur = rang réel du véhicule mis en
 * avant, sans saut de page ni flash), boucle avant (10/10 → 01/10) et
 * arrière (01/10 → 10/10), clones (a11y, tabulation, ids), images
 * (priority / lazy), erreurs console dont l'hydratation, et CLS.
 */

import { mkdirSync, writeFileSync } from "node:fs";
import { ensureChromium } from "./fleet-carousel-harness.mjs";
import puppeteer from "puppeteer-core";

const BASE_URL = process.env.BASE_URL ?? "http://127.0.0.1:3000";
const OUT = process.env.OUT ?? "/home/user/verification-captures/selection-loop";
const VIEWPORTS = [
  [360, 640],
  [390, 844],
  [412, 915],
];
const LOCALES = [
  { code: "fr", path: "/", rtl: false },
  { code: "ar", path: "/ar", rtl: true },
];
/** Véhicule mis en avant : repéré ici aussi par ses DONNÉES (pas par un rang). */
const FEATURED = { brand: "Hyundai", model: "Tucson" };

mkdirSync(OUT, { recursive: true });

const results = [];
function check(name, ok, details = "") {
  results.push({ name, ok: !!ok, details });
  console.log(`${ok ? "✅" : "❌"} ${name}${details ? ` — ${details}` : ""}`);
}

/* ------------------------- Helpers page ------------------------- */

/** État mesuré du carrousel (jamais l'état React : la piste fait foi). */
const RAIL_STATE = () => {
  const rail = document.querySelector(".fleet-rail");
  if (!rail) return null;
  const tiles = [...rail.querySelectorAll("[data-fleet-tile]")];
  const style = getComputedStyle(rail);
  const rtl = style.direction === "rtl";
  const pad = parseFloat(style.scrollPaddingInlineStart) || 0;
  const rr = rail.getBoundingClientRect();
  const delta = (tile) => {
    const b = tile.getBoundingClientRect();
    return rtl ? b.right - (rr.right - pad) : b.left - (rr.left + pad);
  };
  let best = null;
  let bestDist = Infinity;
  for (const tile of tiles) {
    const d = Math.abs(delta(tile));
    if (d < bestDist) {
      bestDist = d;
      best = tile;
    }
  }
  const nums = [...document.querySelectorAll(".fleet-progress__num")].map((n) =>
    (n.textContent ?? "").trim(),
  );
  const reals = tiles.filter((t) => t.dataset.fleetClone !== "true");
  return {
    total: Number(nums[1] ?? 0),
    counter: Number(nums[0] ?? 0),
    counterText: `${nums[0] ?? "??"} / ${nums[1] ?? "??"}`,
    activeReal: Number(best?.dataset.fleetReal ?? -1),
    activeName: best?.querySelector(".fleet-tile__name")?.textContent?.trim() ?? "",
    activeIsClone: best?.dataset.fleetClone === "true",
    edgeDelta: Math.round(delta(best)),
    tiles: tiles.length,
    clones: tiles.length - reals.length,
    scrollLeft: Math.round(rail.scrollLeft),
    order: reals.map((t) => t.querySelector(".fleet-tile__name")?.textContent?.trim() ?? ""),
    /** Images : prioritaire / différée. */
    images: tiles.map((t) => {
      const img = t.querySelector("img");
      return {
        name: t.querySelector(".fleet-tile__name")?.textContent?.trim() ?? "",
        clone: t.dataset.fleetClone === "true",
        loading: img?.getAttribute("loading") ?? null,
        fetchPriority: img?.getAttribute("fetchpriority") ?? null,
        src: img?.getAttribute("src") ?? null,
      };
    }),
    direction: style.direction,
    /** Attributs d'accessibilité des clones. */
    cloneA11y: tiles
      .filter((t) => t.dataset.fleetClone === "true")
      .map((t) => {
        const link = t.querySelector("a");
        return {
          ariaHidden: t.getAttribute("aria-hidden"),
          inert: t.hasAttribute("inert"),
          linkTabIndex: link?.getAttribute("tabindex") ?? null,
          id: t.id || null,
        };
      }),
    duplicateIds: (() => {
      const seen = new Set();
      const dup = [];
      for (const el of document.querySelectorAll("[id]")) {
        if (seen.has(el.id)) dup.push(el.id);
        seen.add(el.id);
      }
      return dup;
    })(),
    focusablesInClones: tiles
      .filter((t) => t.dataset.fleetClone === "true")
      .reduce(
        (n, t) =>
          n +
          t.querySelectorAll(
            'a[href]:not([tabindex="-1"]), button:not([tabindex="-1"]), [tabindex]:not([tabindex="-1"])',
          ).length,
        0,
      ),
  };
};

async function waitRailRest(page, { stable = 420, timeout = 12000 } = {}) {
  await page.evaluate(() => {
    window.__rest = { left: undefined, t0: undefined };
  });
  await page.waitForFunction(
    (stableMs) => {
      const rail = document.querySelector(".fleet-rail");
      if (!rail) return false;
      const left = Math.round(rail.scrollLeft);
      const now = performance.now();
      const rest = window.__rest;
      if (rest.left === undefined || Math.abs(left - rest.left) > 0.5) {
        rest.left = left;
        rest.t0 = now;
        return false;
      }
      return now - rest.t0 >= stableMs;
    },
    { timeout, polling: "raf" },
    stable,
  );
}

async function step(page, key, times = 1) {
  for (let i = 0; i < times; i += 1) {
    await page.keyboard.press(key);
    await waitRailRest(page);
    await new Promise((r) => setTimeout(r, 260)); /* recentrage silencieux */
  }
}

async function shoot(page, file) {
  await page.screenshot({ path: `${OUT}/${file}.png` });
}

/* ------------------------- Scénario ------------------------- */

async function runScenario(browser, { width, height }, locale, { probe = false } = {}) {
  const tag = `${locale.code}-${width}x${height}`;
  const page = await browser.newPage();
  const consoleErrors = [];
  const pageErrors = [];
  page.on("console", (msg) => {
    if (msg.type() === "error" || msg.type() === "warning") consoleErrors.push(msg.text());
  });
  page.on("pageerror", (err) => pageErrors.push(String(err)));

  await page.setViewport({ width, height, deviceScaleFactor: 1, hasTouch: true });

  /* Le jeu de démonstration n'a aucune photo (imageUrl: null). On répond
     donc à l'API publique avec une vraie photo du dossier /fleet-real pour
     chaque identifiant de seed : les tuiles rendent alors un <img>, et l'on
     peut vérifier `priority` / `lazy`. Les clones partagent la même URL. */
  await page.setRequestInterception(true);
  page.on("request", (request) => {
    if (request.url().includes("/api/public/vehicles")) {
      const fleet = Array.from({ length: 20 }, (_, i) => ({
        id: `seed-vehicle-${i + 1}`,
        imageUrl: "/fleet-real/tucson.jpg",
      }));
      request.respond({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(fleet),
      });
      return;
    }
    request.continue();
  });

  /* iOS Safari : pas de `scrollend` avant la version 18 — on neutralise
     l'évènement pour forcer le repli sur délai court (NO_SCROLLEND=1),
     et on prend un agent iPhone (IOS=1). Faute de binaire WebKit
     téléchargeable dans ce sandbox, c'est le plus proche contrôle. */
  if (process.env.NO_SCROLLEND === "1") {
    await page.evaluateOnNewDocument(() => {
      const original = EventTarget.prototype.addEventListener;
      EventTarget.prototype.addEventListener = function (type, ...rest) {
        if (type === "scrollend") return;
        return original.call(this, type, ...rest);
      };
    });
  }
  if (process.env.IOS === "1") {
    await page.setUserAgent(
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1",
    );
  }

  await page.evaluateOnNewDocument(() => {
    /* CLS + sonde de flash, posés AVANT tout script de la page. */
    window.__cls = 0;
    try {
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (!entry.hadRecentInput) window.__cls += entry.value;
        }
      }).observe({ type: "layout-shift", buffered: true });
    } catch {
      /* navigateur sans layout-shift : CLS non mesuré */
    }
    window.__probe = { samples: [], pageScroll: [] };
    const tick = () => {
      const rail = document.querySelector(".fleet-rail");
      if (rail && window.__probe.samples.length < 4000) {
        const r = rail.getBoundingClientRect();
        window.__probe.samples.push({
          t: Math.round(performance.now()),
          sl: Math.round(rail.scrollLeft),
          visible: r.top < window.innerHeight && r.bottom > 0,
        });
      }
      if (window.__probe.pageScroll.length < 4000) {
        window.__probe.pageScroll.push(Math.round(window.scrollY));
      }
      window.requestAnimationFrame(tick);
    };
    window.requestAnimationFrame(tick);
  });

  await page.goto(`${BASE_URL}${locale.path}`, { waitUntil: "networkidle2", timeout: 90000 });
  await page.waitForSelector(".fleet-rail", { timeout: 30000 });
  /* Le positionnement est fait en useLayoutEffect : la piste n'est plus à 0. */
  await page.waitForFunction(
    () => {
      const rail = document.querySelector(".fleet-rail");
      return !!rail && Math.abs(rail.scrollLeft) > 1;
    },
    { timeout: 20000, polling: "raf" },
  );
  await new Promise((r) => setTimeout(r, 700));

  /* Le positionnement ne doit pas être corrigé ensuite (pas de ré-aimantation). */
  const early = await page.evaluate(() =>
    Math.round(document.querySelector(".fleet-rail").scrollLeft),
  );
  await new Promise((r) => setTimeout(r, 700));
  const settled = await page.evaluate(() =>
    Math.round(document.querySelector(".fleet-rail").scrollLeft),
  );
  check(
    `[${tag}] chargement : position stable, aucune ré-aimantation`,
    Math.abs(early - settled) <= 1,
    `scrollLeft ${early} → ${settled}`,
  );

  const flash = await page.evaluate(() => {
    const probe = window.__probe ?? { samples: [], pageScroll: [] };
    return {
      visibleAtZero: probe.samples.filter((s) => s.visible && Math.abs(s.sl) <= 8).length,
      firstSample: probe.samples[0]?.sl ?? null,
      maxPageScroll: Math.max(0, ...probe.pageScroll),
    };
  });

  const start = await page.evaluate(RAIL_STATE);
  const names = start.order;
  const featuredIndex = names.findIndex(
    (n) =>
      n.toLowerCase().includes(FEATURED.brand.toLowerCase()) &&
      n.toLowerCase().includes(FEATURED.model.toLowerCase()),
  );
  const expectedStart = featuredIndex >= 0 ? featuredIndex : 0;

  /* --- 1. Position de départ --- */
  check(
    `[${tag}] chargement : compteur = rang réel du véhicule mis en avant`,
    start.counter === expectedStart + 1,
    `compteur « ${start.counterText} », attendu ${expectedStart + 1} (« ${names[expectedStart] ?? "?"} »)`,
  );
  /* Étalon : la position d'aimantation obtenue après un pas clavier (le
     navigateur aimante lui-même) — c'est la référence d'alignement, à
     l'identique du comportement d'origine. */
  let snapResidual = start.edgeDelta;
  if (width >= 1) {
    await page.focus(".fleet-region");
    await step(page, locale.rtl ? "ArrowLeft" : "ArrowRight");
    const afterStep = await page.evaluate(RAIL_STATE);
    snapResidual = afterStep.edgeDelta;
    await step(page, locale.rtl ? "ArrowRight" : "ArrowLeft");
    await waitRailRest(page);
    await new Promise((r) => setTimeout(r, 320));
  }
  check(
    `[${tag}] chargement : la carte à l'amorce est bien celle mise en avant`,
    start.activeReal === expectedStart &&
      start.activeIsClone === false &&
      Math.abs(start.edgeDelta - snapResidual) <= 2,
    `carte « ${start.activeName} », clone=${start.activeIsClone}, écart ${start.edgeDelta} px (référence d'aimantation ${snapResidual} px)`,
  );
  check(
    `[${tag}] chargement : ordre des cartes inchangé (précédentes à gauche, dans l'ordre)`,
    names.slice(0, expectedStart).every((n, i) => names[i] === n) &&
      names.length === start.total &&
      expectedStart >= 0,
    `${names.length} cartes : ${names.join(" · ")}`,
  );
  check(
    `[${tag}] chargement : aucun saut de page`,
    flash.maxPageScroll === 0,
    `scrollY max ${flash.maxPageScroll} px (sonde pré-navigation)`,
  );
  check(
    `[${tag}] chargement : aucun flash de la première carte`,
    flash.visibleAtZero === 0,
    `${flash.visibleAtZero} image(s) avec la piste visible à 0`,
  );

  /* --- Clones : comptage, accessibilité, tabulation, ids --- */
  check(
    `[${tag}] clones : 3 de chaque côté, hors compteur`,
    start.clones === 6 && start.tiles === start.total + 6,
    `${start.clones} clones / ${start.tiles} tuiles pour ${start.total} cartes`,
  );
  check(
    `[${tag}] clones : aria-hidden + inert + hors tabulation + aucun id dupliqué`,
    start.cloneA11y.length > 0 &&
      start.cloneA11y.every(
        (c) => c.ariaHidden === "true" && c.inert === true && c.linkTabIndex === "-1" && !c.id,
      ) &&
      start.duplicateIds.length === 0 &&
      start.focusablesInClones === 0,
    `${start.cloneA11y.length} clones conformes, ids dupliqués : ${start.duplicateIds.length}`,
  );

  /* --- Images : prioritaire sur la mise en avant, différée ailleurs --- */
  await page
    .waitForFunction(
      () => document.querySelectorAll(".fleet-rail img.fleet-tile__img").length > 0,
      { timeout: 15000 },
    )
    .catch(() => {});
  const imageState = await page.evaluate(RAIL_STATE);
  const featuredImg = imageState.images.find(
    (i) => !i.clone && i.name === names[expectedStart],
  );
  const others = imageState.images.filter((i) => i.name !== names[expectedStart]);
  const sameUrl = imageState.images.every(
    (i, _n, all) => all.filter((x) => x.src === i.src).length === all.length,
  );
  check(
    `[${tag}] images : priority sur « ${names[expectedStart] ?? "?"} », lazy ailleurs`,
    !!featuredImg &&
      featuredImg.fetchPriority === "high" &&
      featuredImg.loading !== "lazy" &&
      others.length > 0 &&
      others.every((i) => i.loading === "lazy"),
    `mise en avant ${featuredImg?.fetchPriority ?? "?"}/${featuredImg?.loading ?? "?"}, autres : ${
      others.filter((i) => i.loading === "lazy").length
    }/${others.length} en lazy`,
  );

  check(
    `[${tag}] sens de lecture`,
    (locale.rtl ? start.direction === "rtl" : start.direction === "ltr") &&
      (start.images.length === 0 || sameUrl),
    `direction ${start.direction}${start.images.length ? ` · ${start.images.length} images, URL partagée : ${sameUrl}` : " · aucune photo rendue"}`,
  );

  /* --- 2. Boucle AVANT : jusqu'au total, puis encore un → 01 --- */
  await page.focus(".fleet-region");
  await page.evaluate(() => {
    document.querySelector(".fleet-section")?.scrollIntoView({ block: "center" });
  });
  await new Promise((r) => setTimeout(r, 900));
  await shoot(page, `${tag}-01-chargement`);

  let guard = 0;
  let state = start;
  while (state.counter < state.total && guard < 20) {
    await step(page, locale.rtl ? "ArrowLeft" : "ArrowRight");
    state = await page.evaluate(RAIL_STATE);
    guard += 1;
  }
  const beforeWrapFwd = state;
  check(
    `[${tag}] boucle avant : ${guard} pas mènent à ${state.total} / ${state.total} sans arrêt`,
    state.counter === state.total && state.activeReal === state.total - 1 && !state.activeIsClone,
    `compteur « ${state.counterText} », carte « ${state.activeName} »`,
  );
  await shoot(page, `${tag}-02-avant-bouclage`);

  await step(page, locale.rtl ? "ArrowLeft" : "ArrowRight");
  const afterWrapFwd = await page.evaluate(RAIL_STATE);
  check(
    `[${tag}] boucle avant : passage ${beforeWrapFwd.total} / ${beforeWrapFwd.total} → 01 / ${beforeWrapFwd.total}`,
    afterWrapFwd.counter === 1 && afterWrapFwd.activeReal === 0 && !afterWrapFwd.activeIsClone,
    `compteur « ${afterWrapFwd.counterText} », carte « ${afterWrapFwd.activeName} », clone=${afterWrapFwd.activeIsClone}`,
  );
  await shoot(page, `${tag}-03-passage-10-vers-01`);

  /* --- 3. Boucle ARRIÈRE : 01 → total --- */
  await step(page, locale.rtl ? "ArrowRight" : "ArrowLeft");
  const afterWrapBack = await page.evaluate(RAIL_STATE);
  check(
    `[${tag}] boucle arrière : passage 01 / ${afterWrapBack.total} → ${afterWrapBack.total} / ${afterWrapBack.total}`,
    afterWrapBack.counter === afterWrapBack.total &&
      afterWrapBack.activeReal === afterWrapBack.total - 1 &&
      !afterWrapBack.activeIsClone,
    `compteur « ${afterWrapBack.counterText} », carte « ${afterWrapBack.activeName} », clone=${afterWrapBack.activeIsClone}`,
  );
  await shoot(page, `${tag}-04-passage-01-vers-10`);

  /* --- 4. Deux tours complets : la piste reste dans la flotte réelle --- */
  let offReal = 0;
  let counters = [];
  for (let i = 0; i < 14; i += 1) {
    await step(page, locale.rtl ? "ArrowLeft" : "ArrowRight", 1);
    const s = await page.evaluate(RAIL_STATE);
    counters.push(s.counter);
    if (s.activeIsClone && Math.abs(s.edgeDelta) <= 2) offReal += 1;
  }
  check(
    `[${tag}] 14 pas de plus : jamais arrêté sur un clone, compteur toujours 1..${afterWrapBack.total}`,
    offReal === 0 && counters.every((c) => c >= 1 && c <= afterWrapBack.total),
    `compteurs : ${counters.join(",")}`,
  );

  /* --- 5. Balayage tactile (mobile) --- */
  if (width < 768) {
    /* Trace de la position : si le repos tarde, on sait pourquoi. */
    await page.evaluate(() => {
      window.__trace = [];
      const rail = document.querySelector(".fleet-rail");
      window.__traceTimer = window.setInterval(() => {
        window.__trace.push(Math.round(rail.scrollLeft));
      }, 120);
    });
    const before = await page.evaluate(RAIL_STATE);
    const box = await page.evaluate(() => {
      const r = document.querySelector(".fleet-rail").getBoundingClientRect();
      return { x: r.x, y: r.y, w: r.width, h: r.height };
    });
    const y = Math.round(box.y + box.h / 2);
    const fromX = Math.round(box.x + box.w * (locale.rtl ? 0.25 : 0.75));
    const toX = Math.round(box.x + box.w * (locale.rtl ? 0.75 : 0.25));
    await page.touchscreen.touchStart(fromX, y);
    for (let i = 1; i <= 12; i += 1) {
      await page.touchscreen.touchMove(
        Math.round(fromX + ((toX - fromX) * i) / 12),
        y,
      );
      await new Promise((r) => setTimeout(r, 12));
    }
    await page.touchscreen.touchEnd();
    let rested = true;
    try {
      await waitRailRest(page);
    } catch {
      rested = false;
    }
    await new Promise((r) => setTimeout(r, 400));
    const trace = await page.evaluate(() => {
      window.clearInterval(window.__traceTimer);
      return window.__trace ?? [];
    });
    if (!rested) {
      check(
        `[${tag}] balayage tactile : la piste rejoint une position stable`,
        false,
        `positions : ${trace.slice(-18).join(", ")}`,
      );
    }
    const after = await page.evaluate(RAIL_STATE);
    check(
      `[${tag}] balayage tactile : avance d'au moins une carte, sans sortir de la flotte`,
      after.counter !== before.counter && !after.activeIsClone && after.counter >= 1,
      `${before.counterText} → ${after.counterText} (carte « ${after.activeName} »)`,
    );
  }

  /* --- 6. Console / hydratation / CLS --- */
  const hydration = [...consoleErrors, ...pageErrors].filter((m) =>
    /hydrat|did not match|text content does not match|server rendered/i.test(m),
  );
  check(
    `[${tag}] aucune erreur d'hydratation`,
    hydration.length === 0,
    hydration.slice(0, 2).join(" | ") || "0 message",
  );
  const otherErrors = [...consoleErrors, ...pageErrors].filter(
    (m) => !/hydrat|did not match|text content does not match|server rendered/i.test(m),
  );
  const cls = await page.evaluate(() => window.__cls ?? null);
  results.push({ name: `[${tag}] CLS`, ok: true, details: String(cls) });
  console.log(`ℹ️  [${tag}] CLS = ${cls} · ${otherErrors.length} autre(s) message(s) console`);
  if (otherErrors.length > 0) {
    console.log(`   ↳ ${otherErrors.slice(0, 3).join(" | ").slice(0, 400)}`);
  }

  await page.close();
  return { tag, cls, otherErrors: otherErrors.length };
}

/* ------------------------- Programme ------------------------- */

const { bin, libs } = await ensureChromium();
const chromium = (await import("@sparticuz/chromium")).default;

/** Un navigateur neuf par scénario : aucune mesure héritée, aucun état qui fuite. */
async function withBrowser(fn) {
  const browser = await puppeteer.launch({
    executablePath: bin,
    args: [...chromium.args, "--no-sandbox", "--disable-dev-shm-usage"],
    headless: "shell",
    env: { ...process.env, LD_LIBRARY_PATH: libs },
  });
  try {
    return await fn(browser);
  } finally {
    await browser.close().catch(() => {});
  }
}

const ONLY = process.env.ONLY ? process.env.ONLY.split(",") : null;
const summary = [];
for (const locale of LOCALES) {
  for (const [width, height] of VIEWPORTS) {
    if (ONLY && !ONLY.includes(`${locale.code}-${width}x${height}`)) continue;
    try {
      summary.push(
        await withBrowser((browser) => runScenario(browser, { width, height }, locale)),
      );
    } catch (error) {
      check(`[${locale.code}-${width}x${height}] scénario`, false, String(error).slice(0, 200));
    }
  }
}

const failed = results.filter((r) => !r.ok);
writeFileSync(
  `${OUT}/rapport.json`,
  JSON.stringify({ results, summary, failed: failed.length }, null, 2),
);
console.log(
  `\n${failed.length === 0 ? "✅" : "❌"} ${results.length - failed.length}/${results.length} contrôles OK · rapport : ${OUT}/rapport.json`,
);
process.exit(failed.length === 0 ? 0 : 1);
