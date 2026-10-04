/**
 * VÉRIFICATION E2E — carrousel « Notre flotte à la une » (FleetShowroom).
 *
 *   node scripts/test/fleet-carousel-e2e.mjs --phase before   → état initial
 *   node scripts/test/fleet-carousel-e2e.mjs --phase after    → carrousel lg
 *
 * Prérequis : DEMO_MODE=true FLEET_TEST=on npm run dev (port 3000).
 * Sortie : captures réelles + rapport JSON dans --out (défaut
 * /home/user/verification-captures).
 *
 * Chaque exigence est vérifiée par des mesures DOM chiffrées ; les
 * captures PNG en sont la preuve visuelle. Les scénarios d'interaction
 * (flèches, clavier) tournent sous prefers-reduced-motion pour que
 * l'avance automatique de 3 s ne s'intercale pas entre deux clics —
 * l'avance automatique elle-même est vérifiée à part, sans émulation.
 */

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import {
  launchBrowser,
  newPage,
  goto,
  waitForReveals,
  waitForRailRest,
  railScrollLeft,
  measureRail,
  shootSection,
  BASE_URL,
} from "./fleet-carousel-harness.mjs";

const { values: args } = parseArgs({
  options: { phase: { type: "string" }, out: { type: "string" } },
});
const PHASE = args.phase ?? "after";
const OUT = args.out ?? "/home/user/verification-captures";
mkdirSync(OUT, { recursive: true });

const results = [];
const shot = (name) => `${OUT}/${name}.png`;

function check(name, ok, details = "") {
  results.push({ phase: PHASE, name, ok: !!ok, details });
  console.log(`${ok ? "✅" : "❌"} ${name}${details ? ` — ${details}` : ""}`);
}

async function scrollSectionIntoView(page) {
  await page.evaluate(() => {
    document.querySelector(".snap-rail")?.closest("section")?.scrollIntoView({ block: "center" });
  });
  await new Promise((r) => setTimeout(r, 300));
}

/** Indices des cartes entièrement visibles dans la fenêtre du rail. */
async function visibleCardIndices(page) {
  return page.evaluate(() => {
    const rail = document.querySelector(".snap-rail");
    const rr = rail.getBoundingClientRect();
    return [...rail.children]
      .map((c, i) => {
        const r = c.getBoundingClientRect();
        return { i, ok: r.left >= rr.left - 0.5 && r.right <= rr.right + 0.5 };
      })
      .filter((c) => c.ok)
      .map((c) => c.i);
  });
}

/**
 * Repositionne le rail à son point de départ (carte 1 à l'amorce).
 * `behavior: "instant"` est explicite : le CSS du rail (`scroll-behavior:
 * smooth`) animerait sinon le retour, et le défilement résultant vaut
 * « geste manuel » pour le hook → 4,5 s de calme avant la reprise de
 * l'avance automatique (comptés dans les délais d'observation).
 */
async function resetRail(page) {
  await page.evaluate(() => {
    document.querySelector(".snap-rail")?.scrollTo({ left: 0, behavior: "instant" });
  });
  await waitForRailRest(page, { stable: 300 });
}

/**
 * Suite des positions de repos de l'avance automatique. Retourne repos et
 * union des cartes vues. `expect` = nombre de crans à observer.
 */
async function autoAdvanceRests(page, { steps = 6, shotPrefix = null, moveTimeout = 8000 } = {}) {
  const rests = [await railScrollLeft(page)];
  const seen = new Set(await visibleCardIndices(page));
  const deadline = Date.now() + (steps + 4) * 7000;
  while (rests.length < steps + 1 && Date.now() < deadline) {
    const previous = rests[rests.length - 1];
    const moved = await page
      .waitForFunction(
        (prev) => {
          const rail = document.querySelector(".snap-rail");
          return rail && Math.abs(rail.scrollLeft - prev) > 1;
        },
        { timeout: moveTimeout, polling: 120 },
        previous,
      )
      .then(() => true)
      .catch(() => false);
    if (!moved) break;
    const rest = await waitForRailRest(page);
    rests.push(rest);
    for (const i of await visibleCardIndices(page)) seen.add(i);
    if (shotPrefix) {
      await shootSection(page, shot(`${shotPrefix}-${rests.length - 1}`));
    }
  }
  return { rests, seen: [...seen].sort((a, b) => a - b) };
}

/**
 * Vérifie qu'une suite de positions suit les arrêts DANS L'ORDRE, un cran
 * par cran, avec rebouclage : indices d'arrêts consécutifs modulo N.
 */
function stopSequenceOk(rests) {
  const stops = [...new Set(rests.map((r) => Math.round(r)))].sort((a, b) => a - b);
  if (stops.length < 2) return { ok: false, stops, reason: "moins de 2 arrêts" };
  const idx = (v) => {
    let best = 0;
    let d = Infinity;
    stops.forEach((s, i) => {
      const dd = Math.abs(s - v);
      if (dd < d) {
        d = dd;
        best = i;
      }
    });
    return d <= 2 ? best : -1;
  };
  const seq = rests.map(idx);
  if (seq.some((i) => i < 0)) return { ok: false, stops, reason: "position hors arrêts" };
  for (let i = 1; i < seq.length; i++) {
    if (seq[i] !== (seq[i - 1] + 1) % stops.length) {
      return { ok: false, stops, seq, reason: `cran ${i} : ${seq[i - 1]} → ${seq[i]} (attendu ${(seq[i - 1] + 1) % stops.length})` };
    }
  }
  const wrapped = seq.some((v, i) => i > 0 && v === 0 && seq[i - 1] === stops.length - 1);
  return { ok: true, stops, seq, wrapped };
}

// ============================================================
// PHASE « BEFORE » — page d'accueil réelle (véhicules de démo)
// ============================================================
async function runBefore(browser) {
  {
    const page = await newPage(browser, { width: 1280 });
    await goto(page, "/");
    await waitForReveals(page);
    const m = await measureRail(page);
    check("avant/desktop: rail en grille (display grid)", m.railDisplay === "grid", `display=${m.railDisplay}`);
    check("avant/desktop: aucun défilement horizontal", m.scrollable === false, `scrollWidth−client=${m.scrollWidth - m.clientWidth}`);
    check("avant/desktop: tous les véhicules visibles (grille multi-rangées)", m.fullyVisibleCount === m.cardCount, `${m.fullyVisibleCount}/${m.cardCount}`);
    check("avant/desktop: aucune flèche", m.arrows.length === 0, `${m.arrows.length} bouton(s)`);
    check("avant/desktop: barre de progression masquée (lg:hidden)", m.progressBarHidden === true);
    await shootSection(page, shot("avant-home-1280-grille-statique"));
    await page.close();
  }
  {
    const page = await newPage(browser, { width: 390, height: 844 });
    await goto(page, "/");
    await scrollSectionIntoView(page);
    await waitForReveals(page);
    await resetRail(page);
    const m = await measureRail(page);
    check("avant/mobile: rail défilable", m.scrollable === true, `scrollWidth−client=${m.scrollWidth - m.clientWidth}`);
    check("avant/mobile: aucune flèche", m.arrows.length === 0);
    const baseline = {
      cardWidth: m.cards[0].width,
      railWidth: m.railWidth,
      scrollWidth: m.scrollWidth,
      clientWidth: m.clientWidth,
    };
    await shootSection(page, shot("avant-home-390-rail"));
    const { rests } = await autoAdvanceRests(page, { steps: 2 });
    check("avant/mobile: auto-défilement actif", rests.length >= 3, `repos=${JSON.stringify(rests)}`);
    if (rests.length >= 3) {
      baseline.pitch = Math.abs(rests[2] - rests[1]);
      await shootSection(page, shot("avant-home-390-auto-1-cran"));
    }
    writeFileSync(`${OUT}/avant-baseline-mobile.json`, JSON.stringify(baseline, null, 2));
    await page.close();
  }
}

// ============================================================
// PHASE « AFTER »
// ============================================================
async function runMatrix(browser) {
  const widths = [1024, 1280, 1536, 1920];
  const counts = [2, 3, 4, 7];
  for (const width of widths) {
    for (const n of counts) {
      // reduced-motion : captures déterministes (pas d'avance automatique
      // pendant les mesures), la géométrie n'en dépend pas.
      const page = await newPage(browser, {
        width,
        reducedMotion: true,
        deviceScaleFactor: width >= 1536 ? 1 : 2,
      });
      await goto(page, `/fleet-test?n=${n}`);
      await scrollSectionIntoView(page);
      await waitForReveals(page);
      const m = await measureRail(page);
      const tag = `${width}px-${n}-vehicules`;
      const expectedVisible = Math.min(n, 3);

      check(
        `a/${tag}: exactement ${expectedVisible} carte(s) entièrement visible(s), aucune coupée`,
        m.fullyVisibleCount === expectedVisible && m.intersectingCount === expectedVisible,
        `entières=${m.fullyVisibleCount}, coupées=${m.intersectingCount - m.fullyVisibleCount}`,
      );
      const gap = 24;
      const expectedCard = (m.railWidth - 2 * gap) / 3;
      const widthsOk = m.cards.length > 0 && m.cards.every((c) => Math.abs(c.width - expectedCard) <= 1);
      check(
        `a/${tag}: largeur carte = (rail − 2×24px)/3`,
        widthsOk,
        `mesurée=${m.cards[0]?.width}px, attendue≈${expectedCard.toFixed(1)}px`,
      );
      check(
        `a/${tag}: rail ${n > 3 ? "défilable (carrousel)" : "non défilable (pas de carrousel)"}`,
        m.scrollable === (n > 3),
        `débord=${m.scrollWidth - m.clientWidth}px, display=${m.railDisplay}`,
      );
      check(`a/${tag}: le rail reste un rail (flex, pas de grille)`, m.railDisplay === "flex", m.railDisplay);
      check(
        `a/${tag}: flèches ${n > 3 ? "visibles et libellées" : "absentes"}`,
        n > 3
          ? m.arrows.length === 2 &&
              m.arrows.every((a) => a.visible) &&
              m.arrows.some((a) => a.label === "Véhicule précédent") &&
              m.arrows.some((a) => a.label === "Véhicule suivant")
          : m.arrows.length === 0,
        m.arrows.map((a) => `${a.label ?? "?"}:${a.visible ? "vue" : "masquée"}`).join(", ") || "aucune",
      );
      check(`a/${tag}: barre de progression + pastilles visibles`, m.progressBarHidden === false);
      check(
        `a/${tag}: aucun débord horizontal de page`,
        m.horizontalPageScroll <= 1,
        `débord page=${m.horizontalPageScroll}px`,
      );
      check(`a/${tag}: aucun texte coupé`, m.textOverflow === false);

      if (n <= 3) {
        const centered = await page.evaluate(() => {
          const rail = document.querySelector(".snap-rail");
          const rr = rail.getBoundingClientRect();
          const first = rail.firstElementChild.getBoundingClientRect();
          const last = rail.lastElementChild.getBoundingClientRect();
          return { left: first.left - rr.left, right: rr.right - last.right };
        });
        check(
          `a/${tag}: cartes centrées`,
          Math.abs(centered.left - centered.right) <= 2,
          `gauche=${centered.left.toFixed(1)}px, droite=${centered.right.toFixed(1)}px`,
        );
      }
      await shootSection(page, shot(`apres-${tag}`));
      await page.close();
    }
  }
}

async function runAutoAdvance(browser) {
  const page = await newPage(browser, { width: 1280, deviceScaleFactor: 1 });
  // Chronomètre in-page du DÉBUT de chaque défilement : la cadence réelle
  // de l'avance (3 s) sinon se trouverait gonflée par le temps des mesures
  // et des captures, prises ENTRE les crans. Le journal des CIBLES scrollTo
  // prouve de son côté qu'un tic = exactement un cran (chaque défilement
  // de l'avance vise l'arrêt suivant), sans dépendre de l'échantillonnage.
  await page.evaluateOnNewDocument(() => {
    window.__scrollBursts = [];
    let last = 0;
    window.addEventListener(
      "scroll",
      () => {
        const now = Date.now();
        if (now - last > 600) window.__scrollBursts.push(now);
        last = now;
      },
      { capture: true, passive: true },
    );
    window.__railScrollTos = [];
    const origScrollTo = Element.prototype.scrollTo;
    Element.prototype.scrollTo = function (...args) {
      if (String(this.className).includes("snap-rail")) {
        window.__railScrollTos.push(typeof args[0] === "number" ? args[0] : args[0]?.left);
      }
      return origScrollTo.apply(this, args);
    };
  });
  await goto(page, "/fleet-test?n=7");
  await scrollSectionIntoView(page);
  await waitForReveals(page);
  await resetRail(page);
  await page.evaluate(() => {
    window.__railScrollTos = [];
    window.__scrollBursts = [];
  });

  const { rests, seen } = await autoAdvanceRests(page, {
    steps: 6,
    shotPrefix: "apres-auto-7-seq",
  });
  // Chaque tic de l'avance = UN scrollTo vers l'arrêt suivant : la suite
  // des cibles doit suivre les arrêts dans l'ordre, un par un, avec
  // rebouclage après la dernière.
  const targets = await page.evaluate(() => window.__railScrollTos ?? []);
  const tseq = stopSequenceOk(targets);
  check(
    "b/auto: un cran par tic, la DERNIÈRE position puis RETOUR à la première",
    tseq.ok && tseq.wrapped && tseq.stops.length === 5 && targets.length >= 6,
    tseq.ok
      ? `cibles scrollTo=${JSON.stringify(targets)} (suite des arrêts ${JSON.stringify(tseq.seq)})`
      : `${tseq.reason} — cibles=${JSON.stringify(targets)}`,
  );
  check(
    "b/auto: chaque véhicule est passé à l'écran (7/7 cartes vues)",
    seen.length === 7,
    `cartes vues=${JSON.stringify(seen)} (repos échantillonnés=${JSON.stringify(rests)})`,
  );
  // Cadence : intervalles entre DÉBUTS de défilements, mesurés dans la
  // page. Le premier suit le reset (geste manuel → 4,5 s de calme par
  // construction) : on juge sur les suivants.
  const bursts = await page.evaluate(() => window.__scrollBursts ?? []);
  const burstGaps = bursts.slice(1).map((t, i) => t - bursts[i]);
  const steady = burstGaps.slice(1);
  const avg = steady.length ? steady.reduce((a, b) => a + b, 0) / steady.length : 0;
  check(
    "b/auto: cadence ~3 s entre les crans",
    steady.length >= 3 && avg >= 2400 && avg <= 4200,
    `départs de défilement ms d'écart=${JSON.stringify(burstGaps)} (moyenne hors reset ${Math.round(avg)})`,
  );

  // — Suspension au survol (pointeur souris, sans appui) —
  // Pas de reset ici : le rail est déjà en rythme de croisière, on fige
  // et on compare. Sans suspension, il avancerait 1 à 2 fois en 7,5 s.
  {
    await waitForRailRest(page);
    const before = await railScrollLeft(page);
    const railCenter = await page.evaluate(() => {
      const r = document.querySelector(".snap-rail").getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    });
    await page.mouse.move(railCenter.x, railCenter.y);
    await new Promise((r) => setTimeout(r, 7500));
    const during = await railScrollLeft(page);
    check(
      "b/survol: avance suspendue pendant le survol du rail",
      Math.abs(during - before) <= 1,
      `scrollLeft ${before} → ${during}`,
    );
    await page.mouse.move(300, 15);
    const resumed = await page
      .waitForFunction(
        (prev) => {
          const rail = document.querySelector(".snap-rail");
          return rail && Math.abs(rail.scrollLeft - prev) > 1;
        },
        { timeout: 12000, polling: 150 },
        during,
      )
      .then(() => true)
      .catch(() => false);
    check("b/survol: reprise après la sortie du pointeur", resumed);
    await waitForRailRest(page);
  }

  // — Suspension au focus clavier (une carte du rail, focus réel par Tab) —
  {
    let focusedCard = false;
    for (let i = 0; i < 50 && !focusedCard; i++) {
      await page.keyboard.press("Tab");
      focusedCard = await page.evaluate(() => {
        const el = document.activeElement;
        return !!el?.closest?.(".snap-rail");
      });
    }
    check("b/focus: une carte du rail reçoit le focus clavier (Tab)", focusedCard);
    await waitForRailRest(page);
    const before = await railScrollLeft(page);
    await new Promise((r) => setTimeout(r, 7000));
    const during = await railScrollLeft(page);
    check(
      "b/focus: avance suspendue pendant le focus clavier",
      Math.abs(during - before) <= 1,
      `scrollLeft ${before} → ${during}`,
    );
    await page.evaluate(() => document.activeElement?.blur());
    const resumed = await page
      .waitForFunction(
        (prev) => {
          const rail = document.querySelector(".snap-rail");
          return rail && Math.abs(rail.scrollLeft - prev) > 1;
        },
        { timeout: 12000, polling: 150 },
        during,
      )
      .then(() => true)
      .catch(() => false);
    check("b/focus: reprise après la sortie du focus", resumed);
    await waitForRailRest(page);
  }
  await page.close();

  // — prefers-reduced-motion : aucun mouvement autonome —
  {
    const page = await newPage(browser, { width: 1280, reducedMotion: true });
    await goto(page, "/fleet-test?n=7");
    await scrollSectionIntoView(page);
    await waitForReveals(page);
    const before = await railScrollLeft(page);
    await new Promise((r) => setTimeout(r, 9000));
    const after = await railScrollLeft(page);
    check(
      "b/reduced-motion: aucun défilement automatique",
      Math.abs(after - before) <= 1,
      `scrollLeft ${before} → ${after}`,
    );
    await shootSection(page, shot("apres-reduced-motion-1280-7"));
    await page.close();
  }
}

async function runArrows(browser) {
  // Sous reduced-motion : pas d'interférence de l'avance automatique.
  const page = await newPage(browser, { width: 1280, reducedMotion: true, deviceScaleFactor: 2 });
  await goto(page, "/fleet-test?n=7");
  await scrollSectionIntoView(page);
  await waitForReveals(page);

  const getArrow = (needle) =>
    page.evaluateHandle(
      (n) => [...document.querySelectorAll("section button")].find((b) => b.getAttribute("aria-label")?.includes(n)),
      needle,
    );
  const nextEl = (await getArrow("suivant")).asElement();
  const prevEl = (await getArrow("précédent")).asElement();
  const labels = await page.evaluate(() =>
    [...document.querySelectorAll("section button")].map((b) => b.getAttribute("aria-label")),
  );
  check(
    "b/fleches: aria-labels FR (Véhicule précédent / Véhicule suivant)",
    !!prevEl && !!nextEl && labels.includes("Véhicule précédent") && labels.includes("Véhicule suivant"),
    labels.join(" / "),
  );

  const steps = [await railScrollLeft(page)];
  const seen = new Set(await visibleCardIndices(page));
  await shootSection(page, shot("apres-fleches-0-depart"));
  for (let i = 1; i <= 6; i++) {
    await nextEl.click();
    steps.push(await waitForRailRest(page));
    for (const idx of await visibleCardIndices(page)) seen.add(idx);
    await shootSection(page, shot(`apres-fleches-${i}`));
  }
  const seq = stopSequenceOk(steps);
  check(
    "b/fleches: « suivant » atteint la DERNIÈRE puis REVIENT à la première (boucle)",
    seq.ok && seq.wrapped && seq.stops.length === 5,
    seq.ok ? `positions=${JSON.stringify(steps)} suite arrêts=${JSON.stringify(seq.seq)}` : seq.reason,
  );
  check(
    "b/fleches: chaque véhicule vu au fil des clics (7/7)",
    seen.size === 7,
    `cartes vues=${JSON.stringify([...seen].sort((a, b) => a - b))}`,
  );

  // Précédent depuis la PREMIÈRE position (reset) → boucle vers la dernière.
  await resetRail(page);
  await prevEl.click();
  const back = await waitForRailRest(page);
  const maxScroll = await page.evaluate(() => {
    const rail = document.querySelector(".snap-rail");
    return rail.scrollWidth - rail.clientWidth;
  });
  check(
    "b/fleches: « précédent » depuis la première boucle vers la dernière",
    Math.abs(Math.abs(back) - maxScroll) <= 1,
    `scrollLeft=${back}, fin de rail=±${maxScroll}`,
  );
  await shootSection(page, shot("apres-fleches-prev-boucle"));
  await page.close();

  // Les flèches n'existent pas sous 1024 px.
  {
    const pageM = await newPage(browser, { width: 390, height: 844 });
    await goto(pageM, "/fleet-test?n=7");
    const m = await measureRail(pageM);
    check(
      "b/fleches: masquées sous 1024 px (mobile intact)",
      m.arrows.length === 2 && m.arrows.every((a) => !a.visible),
      m.arrows.map((a) => `${a.label}:${a.visible ? "vue" : "masquée"}`).join(", "),
    );
    await pageM.close();
  }
}

async function runKeyboard(browser) {
  const page = await newPage(browser, { width: 1280, reducedMotion: true, deviceScaleFactor: 2 });
  await goto(page, "/fleet-test?n=7");
  await scrollSectionIntoView(page);
  await waitForReveals(page);

  let found = null;
  for (let i = 0; i < 60 && !found; i++) {
    await page.keyboard.press("Tab");
    const label = await page.evaluate(() => document.activeElement?.getAttribute("aria-label"));
    if (label === "Véhicule précédent" || label === "Véhicule suivant") found = label;
  }
  check("c/clavier: Tab atteint une flèche", !!found, `focus sur « ${found} »`);
  const ring = await page.evaluate(() => {
    const el = document.activeElement;
    const s = getComputedStyle(el);
    return s.boxShadow !== "none" || s.outlineWidth !== "0px" || s.outlineStyle !== "none";
  });
  check("c/clavier: focus visible sur la flèche (anneau/contour)", ring === true);
  await shootSection(page, shot("apres-clavier-focus-visible"));

  // Le rail peut avoir défilé pendant les Tab (focus de cartes hors champ) :
  // on repart d'un arrêt connu pour juger le SENS de chaque Entrée.
  await resetRail(page);
  const before = await railScrollLeft(page);
  await page.keyboard.press("Enter");
  await waitForRailRest(page);
  const after = await railScrollLeft(page);
  check(
    `c/clavier: Entrée sur « ${found} » fait défiler d'un cran`,
    Math.abs(after - before) > 1,
    `scrollLeft ${before} → ${after}`,
  );

  let found2 = null;
  for (let i = 0; i < 60 && !found2; i++) {
    await page.keyboard.press("Tab");
    const label = await page.evaluate(() => document.activeElement?.getAttribute("aria-label"));
    if (label && label !== found && (label === "Véhicule précédent" || label === "Véhicule suivant")) found2 = label;
  }
  check("c/clavier: Tab atteint la seconde flèche", !!found2, `focus sur « ${found2} »`);
  await page.keyboard.press("Enter");
  await waitForRailRest(page);
  const after2 = await railScrollLeft(page);
  const dir1 = Math.sign(after - before);
  const dir2 = Math.sign(after2 - after);
  check(
    "c/clavier: Entrée sur la seconde flèche défile en sens INVERSE",
    Math.abs(after2 - after) > 1 && dir1 === -dir2,
    `scrollLeft ${before} → ${after} → ${after2}`,
  );
  await shootSection(page, shot("apres-clavier-entree"));
  await page.close();
}

async function runRtl(browser) {
  const page = await newPage(browser, { width: 1280, rtl: true, deviceScaleFactor: 2 });
  await goto(page, "/fleet-test?n=7");
  await page.waitForFunction(() => document.documentElement.dir === "rtl", { timeout: 15000 });
  await scrollSectionIntoView(page);
  await waitForReveals(page);

  const m = await measureRail(page);
  check("d/rtl: direction RTL appliquée", m.dir === "rtl", m.dir);
  const nextBtn = m.arrows.find((a) => a.label === "المركبة التالية");
  const prevBtn = m.arrows.find((a) => a.label === "المركبة السابقة");
  check("d/rtl: aria-labels en arabe", !!nextBtn && !!prevBtn, m.arrows.map((a) => a.label).join(" | "));
  check(
    "d/rtl: flèche « suivante » à GAUCHE, « précédente » à droite (sens inversé)",
    !!nextBtn && !!prevBtn && nextBtn.rect.left < prevBtn.rect.left,
    `suivante x=${nextBtn?.rect.left}, précédente x=${prevBtn?.rect.left}`,
  );
  check("d/rtl: aucun débord horizontal de page", m.horizontalPageScroll <= 1, `débord=${m.horizontalPageScroll}px`);
  await shootSection(page, shot("apres-rtl-1280-7-depart"));

  // Auto-défilement RTL : scrollLeft négatif, un cran par tic.
  await resetRail(page);
  const { rests } = await autoAdvanceRests(page, { steps: 1, moveTimeout: 12000 });
  check(
    "d/rtl: l'avance automatique va vers la gauche (scrollLeft négatif, ordre de lecture)",
    rests.length >= 2 && rests[1] < -1,
    `repos=${JSON.stringify(rests)}`,
  );
  const visible = await visibleCardIndices(page);
  check(
    "d/rtl: un cran montre les cartes SUIVANTES (2, 3, 4)",
    JSON.stringify(visible) === JSON.stringify([1, 2, 3]),
    `indices visibles=${JSON.stringify(visible)}`,
  );
  await shootSection(page, shot("apres-rtl-1280-7-un-cran"));

  // Flèche « suivante » (à gauche en RTL) : avance encore dans l'ordre.
  const before = await railScrollLeft(page);
  await page.evaluate(() => {
    [...document.querySelectorAll("section button")].find((b) => b.getAttribute("aria-label") === "المركبة التالية")?.click();
  });
  await waitForRailRest(page);
  const after = await railScrollLeft(page);
  check(
    "d/rtl: la flèche « suivante » avance dans l'ordre de lecture",
    after < before - 1,
    `scrollLeft ${before} → ${after}`,
  );
  await page.close();
}

async function runHomeNonRegression(browser) {
  {
    const page = await newPage(browser, { width: 1280, reducedMotion: true });
    await goto(page, "/");
    await scrollSectionIntoView(page);
    await waitForReveals(page);
    const m = await measureRail(page);
    check(
      "accueil/desktop: carrousel à 3 cartes sur la flotte réelle",
      m.fullyVisibleCount === 3 && m.scrollable === true,
      `véhicules=${m.cardCount}, entières=${m.fullyVisibleCount}, débord=${m.scrollWidth - m.clientWidth}px`,
    );
    check(
      "accueil/desktop: flèches présentes et libellées",
      m.arrows.length === 2 && m.arrows.every((a) => a.visible),
      m.arrows.map((a) => a.label).join(", "),
    );
    await shootSection(page, shot("apres-home-1280-flotte-reelle"));
    await page.close();
  }
  {
    const page = await newPage(browser, { width: 390, height: 844 });
    await goto(page, "/");
    await scrollSectionIntoView(page);
    await waitForReveals(page);
    await resetRail(page);
    const m = await measureRail(page);
    check("accueil/mobile: rail défilable inchangé", m.scrollable === true, `débord=${m.scrollWidth - m.clientWidth}px`);
    check("accueil/mobile: aucune flèche visible", m.arrows.length === 0 || m.arrows.every((a) => !a.visible));
    check("accueil/mobile: barre + pastilles visibles (comme avant)", m.progressBarHidden === false);
    let baseline = null;
    try {
      baseline = JSON.parse(readFileSync(`${OUT}/avant-baseline-mobile.json`, "utf8"));
    } catch {}
    if (baseline) {
      check(
        "accueil/mobile: largeur de carte identique à l'état initial",
        Math.abs(m.cards[0].width - baseline.cardWidth) <= 1,
        `avant=${baseline.cardWidth}px, après=${m.cards[0].width}px`,
      );
      check(
        "accueil/mobile: géométrie du rail identique à l'état initial",
        Math.abs(m.scrollWidth - baseline.scrollWidth) <= 1 && Math.abs(m.clientWidth - baseline.clientWidth) <= 1,
        `scrollWidth avant=${baseline.scrollWidth}/après=${m.scrollWidth}, client avant=${baseline.clientWidth}/après=${m.clientWidth}`,
      );
    }
    const { rests } = await autoAdvanceRests(page, { steps: 2 });
    check("accueil/mobile: auto-défilement toujours actif", rests.length >= 3, `repos=${JSON.stringify(rests)}`);
    if (baseline?.pitch && rests.length >= 3) {
      const pitch = Math.abs(rests[2] - rests[1]);
      check(
        "accueil/mobile: même pas de carte en avant qu'avant",
        Math.abs(pitch - baseline.pitch) <= 1,
        `avant=${baseline.pitch}px, après=${pitch}px`,
      );
    }
    await shootSection(page, shot("apres-home-390-rail"));
    await page.close();
  }
}

// ============================================================
const browser = await launchBrowser();
try {
  if (PHASE === "before") {
    await runBefore(browser);
  } else if (PHASE === "after") {
    await runMatrix(browser);
    await runAutoAdvance(browser);
    await runArrows(browser);
    await runKeyboard(browser);
    await runRtl(browser);
    await runHomeNonRegression(browser);
  } else {
    throw new Error(`phase inconnue : ${PHASE}`);
  }
} finally {
  await browser.close();
}

const failed = results.filter((r) => !r.ok);
writeFileSync(
  `${OUT}/rapport-${PHASE}.json`,
  JSON.stringify({ phase: PHASE, base: BASE_URL, date: new Date().toISOString(), results }, null, 2),
);
console.log(`\n=== ${PHASE.toUpperCase()} : ${results.length - failed.length}/${results.length} contrôles OK ===`);
if (failed.length) {
  console.log("ÉCHECS :");
  for (const f of failed) console.log(`  ❌ ${f.name} — ${f.details}`);
  process.exit(1);
}
