/**
 * VÉRIFICATION — commandes du carrousel « Nos véhicules » retouchées :
 * flèches dans l'en-tête, progression « 02 —— 07 » sous la ligne
 * prix + « Réserver », CTA « Voir toute la flotte » en pilule,
 * « Réserver » en pilule, et réassurance retirée de CE carrousel.
 *
 * Prérequis : DEMO_MODE=true FLEET_TEST=on npm run dev   (port 3000)
 *             npm i --no-save @sparticuz/chromium puppeteer-core
 * Usage     : node scripts/test/fleet-controls-check.mjs
 * Sorties   : docs/fleet-controls/after/*.png + _report.json
 *
 * Tout est mesuré dans le DOM (géométrie, couleurs, états, ARIA) sur la
 * page de vérification `/fleet-test` (jamais servie hors développement) :
 *   · ?source=real → la flotte réelle du dépôt (photos de production) ;
 *   · ?n=7         → 7 véhicules fictifs nommés (Alpha 01 … Golf 07).
 * Le périmètre (ce qui ne doit PAS avoir bougé) est, lui, mesuré sur
 * l'accueil. Aucune donnée du site n'est modifiée.
 *
 * Deux limites du bac à sable, contournées explicitement :
 *   · le Chrome headless déclare `hover: none` / `pointer: none` — les
 *     états de SURVOL sont donc vérifiés dans les feuilles de style
 *     (la règle existe-t-elle, dans le bon média ?), et le retour visuel
 *     est mesuré sur l'APPUI (`:active`), qui n'est pas conditionné ;
 *   · `el.focus()` programmé ne coche `:focus-visible` qu'après une
 *     interaction clavier : l'anneau est mesuré après un vrai TAB.
 */

import { mkdirSync, writeFileSync } from "node:fs";
import { launchBrowser, BASE_URL } from "./fleet-focus-harness.mjs";

const OUT = "docs/fleet-controls/after";
mkdirSync(OUT, { recursive: true });

const results = [];
function check(scope, name, ok, details = "") {
  results.push({ scope, name, ok: !!ok, details });
  console.log(`${ok ? "✅" : "❌"} [${scope}] ${name}${details ? ` — ${details}` : ""}`);
}
const near = (a, b, tol = 1) => Math.abs(a - b) <= tol;

/** Erreurs console propres au bac à sable (polices Google, analytics, HMR). */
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

const NAVY = "rgb(15, 27, 45)"; // --surface-navy #0f1b2d
const MUTED = "rgb(100, 100, 98)"; // --text-muted-on-light #646462
const INK = "rgb(10, 10, 10)"; // #0a0a0a
const TAP_BG = "rgb(244, 244, 242)"; // #f4f4f2
const WHITE = "rgb(255, 255, 255)";

async function openPage(browser, { url, locale = "fr", width, height = 1100, dpr = 1, reducedMotion = false }) {
  const page = await browser.newPage();
  const errors = [];
  page.on("console", (msg) => {
    if (msg.type() !== "error") return;
    const text = msg.text();
    if (!IGNORE.some((re) => re.test(text))) errors.push(text);
  });
  page.on("pageerror", (err) => errors.push(String(err)));
  await page.setViewport({ width, height, deviceScaleFactor: dpr, isMobile: width < 900, hasTouch: width < 900 });
  /* Isolement de la langue : `arc_lang` (cookie + localStorage) est la clé
     mémorisée du site — la page arabe ne doit pas fuir vers la suivante
     (même recette que fleet-focus-harness.mjs). */
  await page.evaluateOnNewDocument((lang) => {
    try {
      window.localStorage.setItem("arc_lang", lang);
    } catch {
      /* stockage indisponible */
    }
  }, locale);
  await page.deleteCookie({ name: "arc_lang", url: BASE_URL }).catch(() => {});
  if (reducedMotion) await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  await page.goto(`${BASE_URL}${url}`, { waitUntil: "networkidle2", timeout: 90_000 });
  /* La piste est masquée jusqu'au positionnement initial (data-ready). */
  await page
    .waitForFunction(() => document.querySelector('.fleet-rail[data-ready="true"]') !== null, {
      timeout: 30_000,
      polling: 60,
    })
    .catch(() => {});
  await page.evaluate(() => document.fonts?.ready);
  return { page, errors };
}

/** Une règle CSS existe-t-elle, dans le média indiqué ? */
async function hasMediaRule(page, selectorText, mediaText) {
  return page.evaluate(
    ({ selectorText, mediaText }) => {
      for (const sheet of document.styleSheets) {
        let rules;
        try {
          rules = sheet.cssRules;
        } catch {
          continue;
        }
        for (const rule of rules) {
          if (rule.media && rule.conditionText === mediaText) {
            for (const inner of rule.cssRules) {
              if (inner.selectorText?.split(",").some((s) => s.trim() === selectorText)) return true;
            }
          }
        }
      }
      return false;
    },
    { selectorText, mediaText },
  );
}

/** Amène le focus clavier (TAB) sur `selector` — seul moyen fiable d'obtenir
 *  `:focus-visible` dans le moteur. */
async function tabTo(page, selector, maxTabs = 40) {
  await page.evaluate(() => document.activeElement?.blur?.());
  for (let i = 0; i < maxTabs; i += 1) {
    await page.keyboard.press("Tab");
    if (await page.evaluate((sel) => document.activeElement?.matches?.(sel) ?? false, selector)) return true;
  }
  return false;
}

/** Mesures CSS/DOM des commandes. */
const PROBE = () => {
  const cs = (el) => getComputedStyle(el);
  const box = (el) => {
    const r = el.getBoundingClientRect();
    return { x: r.x, y: r.y, w: r.width, h: r.height, top: r.top, bottom: r.bottom, left: r.left, right: r.right };
  };
  const icon = (el) => {
    const svg = el.querySelector("svg");
    if (!svg) return null;
    return {
      box: box(svg),
      strokeWidth: svg.getAttribute("stroke-width"),
      linecap: svg.getAttribute("stroke-linecap"),
      linejoin: svg.getAttribute("stroke-linejoin"),
      fill: svg.getAttribute("fill"),
      color: cs(svg).color,
      transform: cs(svg).transform,
    };
  };
  /** Largeur UTILE d'un conteneur (padding déduit) : c'est elle que la
   *  pilule pleine largeur doit couvrir. */
  const contentWidth = (el) => {
    const s = cs(el);
    return el.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight);
  };

  const head = document.querySelector(".fleet-rail-head");
  const label = document.querySelector(".fleet-rail-head__label");
  const nav = document.querySelector(".fleet-rail-head__nav");
  const arrows = [...document.querySelectorAll(".fleet-rail-arrow")];
  const info = document.querySelector(".fleet-focus .fleet-slide__info");
  const buy = document.querySelector(".fleet-focus .fleet-slide__buy");
  const progress = document.querySelector(".fleet-progress");
  const now = document.querySelector(".fleet-progress__now");
  const nowNum = document.querySelector(".fleet-progress__now .fleet-progress__num");
  const total = document.querySelector(".fleet-progress__total");
  const track = document.querySelector(".fleet-progress__track");
  const segment = document.querySelector(".fleet-progress__segment");
  const cta = document.querySelector(".fleet-focus .fleet-slide__cta");
  const pill = document.querySelector(".fleet-all-pill");
  const rail = document.querySelector(".fleet-rail");

  return {
    dir: document.documentElement.dir,
    lang: document.documentElement.lang,
    slideCount: rail ? rail.children.length : 0,
    scrollLeft: rail ? rail.scrollLeft : null,
    counters: document.querySelectorAll(".fleet-rail-head__count").length,
    oldNav: document.querySelectorAll(".fleet-rail-nav, .fleet-rail-dots, .fleet-rail-dot, .fleet-rail-progress").length,
    reassureInCarousel: document.querySelectorAll(".fleet-focus .fleet-slide__reassure").length,
    head: head ? box(head) : null,
    label: label ? box(label) : null,
    nav: nav ? { box: box(nav), gap: cs(nav).gap } : null,
    arrows: arrows.map((el) => {
      const after = getComputedStyle(el, "::after");
      return {
        cls: el.className,
        ariaLabel: el.getAttribute("aria-label"),
        disabled: el.disabled,
        box: box(el),
        hitBox: { w: parseFloat(after.width), h: parseFloat(after.height) },
        background: cs(el).backgroundColor,
        border: `${cs(el).borderTopWidth} ${cs(el).borderTopStyle} ${cs(el).borderTopColor}`,
        boxShadow: cs(el).boxShadow,
        borderRadius: cs(el).borderTopLeftRadius,
        color: cs(el).color,
        opacity: cs(el).opacity,
        transition: cs(el).transition,
        inHead: !!el.closest(".fleet-rail-head"),
        icon: icon(el),
      };
    }),
    buy: buy ? box(buy) : null,
    info: info ? box(info) : null,
    progress: progress
      ? {
          box: box(progress),
          gap: cs(progress).gap,
          trackBox: box(track),
          trackBg: cs(track).backgroundColor,
          trackHeight: cs(track).height,
          trackRadius: cs(track).borderTopLeftRadius,
          trackAriaHidden: track.getAttribute("aria-hidden"),
          segBox: box(segment),
          segBg: cs(segment).backgroundColor,
          segWidthStyle: segment.style.width,
          segTransform: cs(segment).transform,
          segTransition: cs(segment).transition,
          nowColor: cs(now).color,
          nowWeight: cs(now).fontWeight,
          nowFontSize: cs(now).fontSize,
          nowNumeric: cs(nowNum).fontVariantNumeric,
          nowText: nowNum.textContent.trim(),
          nowAriaHidden: nowNum.getAttribute("aria-hidden"),
          nowLive: now.getAttribute("aria-live"),
          liveText: now.querySelector(".sr-only")?.textContent.trim() ?? null,
          totalText: total.textContent.trim(),
          totalColor: cs(total).color,
          totalWeight: cs(total).fontWeight,
          totalFontSize: cs(total).fontSize,
          totalNumeric: cs(total).fontVariantNumeric,
          totalAriaHidden: total.getAttribute("aria-hidden"),
        }
      : null,
    cta: cta
      ? {
          href: cta.getAttribute("href"),
          box: box(cta),
          radius: cs(cta).borderTopLeftRadius,
          bg: cs(cta).backgroundColor,
          color: cs(cta).color,
          fontSize: cs(cta).fontSize,
          weight: cs(cta).fontWeight,
          text: cta.textContent.trim(),
        }
      : null,
    pill: pill
      ? {
          href: pill.getAttribute("href"),
          box: box(pill),
          radius: cs(pill).borderTopLeftRadius,
          bg: cs(pill).backgroundColor,
          border: `${cs(pill).borderTopWidth} ${cs(pill).borderTopStyle} ${cs(pill).borderTopColor}`,
          boxShadow: cs(pill).boxShadow,
          color: cs(pill).color,
          fontSize: cs(pill).fontSize,
          weight: cs(pill).fontWeight,
          letterSpacing: cs(pill).letterSpacing,
          textTransform: cs(pill).textTransform,
          gap: cs(pill).gap,
          transition: cs(pill).transitionDuration,
          text: pill.textContent.trim(),
          icon: icon(pill),
          containerContentWidth: contentWidth(pill.parentElement),
        }
      : null,
    /* Repères de stabilité : hauteur de section et position des lignes ne
       doivent pas bouger d'une voiture à l'autre. Les ordonnées sont
       mesurées DEPUIS le haut de la section : un TAB (ou un clic) peut
       faire défiler la page sans rien changer à sa mise en page. */
    layoutMarks: (() => {
      const section = document.querySelector(".fleet-section")?.getBoundingClientRect();
      const from = (el) => (el && section ? Number((el.getBoundingClientRect().top - section.top).toFixed(2)) : null);
      return {
        sectionHeight: section?.height ?? null,
        buyTop: from(buy),
        progressTop: from(progress),
        ctaTop: from(cta),
        infoHeight: info?.getBoundingClientRect().height ?? null,
      };
    })(),
  };
};

/** Distance du segment au bord d'AMORCE de la ligne (gauche en LTR, droite
 *  en RTL) : c'est elle qui doit valoir `index × (100 / n)` de la ligne. */
const segStartOffset = (m) =>
  m.dir === "rtl"
    ? m.progress.trackBox.right - m.progress.segBox.right
    : m.progress.segBox.left - m.progress.trackBox.left;
/** Distance du segment au bord FINAL (atteinte à la dernière voiture). */
const segEndOffset = (m) =>
  m.dir === "rtl"
    ? m.progress.segBox.left - m.progress.trackBox.left
    : m.progress.trackBox.right - m.progress.segBox.right;

/** Attend que la slide `index` soit centrée (≤ 2 px). */
async function waitCentered(page, index, timeout = 8000) {
  await page
    .waitForFunction(
      (i) => {
        const track = document.querySelector(".fleet-rail");
        const slide = track?.children[i];
        if (!track || !slide) return false;
        const tr = track.getBoundingClientRect();
        const sr = slide.getBoundingClientRect();
        return Math.abs(sr.left + sr.width / 2 - (tr.left + tr.width / 2)) < 2;
      },
      { timeout, polling: 60 },
      index,
    )
    .catch(() => {});
}

/** Appui SOURIS maintenu sur un élément, mesure, puis relâchement HORS de
 *  l'élément : `:active` est observable sans déclencher le clic (donc ni
 *  avancée du carrousel, ni navigation). */
async function pressAndMeasure(page, selector, measure) {
  const at = await page.evaluate((sel) => {
    const r = document.querySelector(sel).getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }, selector);
  await page.mouse.move(at.x, at.y);
  await page.mouse.down();
  await new Promise((r) => setTimeout(r, 320));
  const pressed = await page.evaluate(measure, selector);
  await page.mouse.move(at.x + 120, at.y + 120);
  await page.mouse.up();
  await new Promise((r) => setTimeout(r, 250));
  return pressed;
}

const browser = await launchBrowser();
const report = {};

/* ============================================================
   1 · BUREAU FRANÇAIS — 1440 px, flotte réelle
   ============================================================ */
{
  const scope = "bureau-fr";
  const { page, errors } = await openPage(browser, { url: "/fleet-test?source=real", width: 1440 });
  const m = await page.evaluate(PROBE);
  report[scope] = m;
  const count = m.slideCount;
  const [prev, next] = m.arrows;

  check(scope, "compteur « 02 / 07 » retiré de l'en-tête", m.counters === 0);
  check(scope, "tirets (rouge + gris) et ancienne rangée retirés", m.oldNav === 0);
  check(scope, "deux flèches rondes, dans l'en-tête", m.arrows.length === 2 && m.arrows.every((a) => a.inHead));
  check(scope, "flèches : boîte 40 × 40 px",
    [prev, next].every((a) => near(a.box.w, 40, 0.6) && near(a.box.h, 40, 0.6)),
    `${prev.box.w}×${prev.box.h} / ${next.box.w}×${next.box.h}`);
  check(scope, "flèches : écart de 10 px", near(next.box.left - prev.box.right, 10, 0.6), `${(next.box.left - prev.box.right).toFixed(1)} px`);
  check(scope, "flèches : à droite du libellé « Nos véhicules »",
    prev.box.left >= m.label.right - 0.5 && next.box.right <= m.head.right + 0.5,
    `libellé jusqu'à ${m.label.right.toFixed(0)} px, flèches ${prev.box.left.toFixed(0)}…${next.box.right.toFixed(0)} px (en-tête → ${m.head.right.toFixed(0)})`);
  check(scope, "flèches : fond transparent, filet 1 px navy 14 %, aucune ombre, rondes",
    prev.background === "rgba(0, 0, 0, 0)" && prev.border === "1px solid rgba(15, 27, 45, 0.14)" && prev.boxShadow === "none" && parseFloat(prev.borderRadius) >= 20,
    `${prev.background} · ${prev.border} · ombre ${prev.boxShadow} · rayon ${prev.borderRadius}`);
  check(scope, "flèches : icône 18 px, trait 1,5 px, bouts arrondis, navy",
    prev.icon && near(prev.icon.box.w, 18, 0.6) && prev.icon.strokeWidth === "1.5" && prev.icon.linecap === "round" && prev.icon.linejoin === "round" && prev.icon.color === NAVY,
    prev.icon ? `${prev.icon.box.w}px, trait ${prev.icon.strokeWidth}, ${prev.icon.linecap}, ${prev.icon.color}` : "icône absente");
  check(scope, "flèches : transitions de 150 ms", /0\.15s|150ms/.test(prev.transition), prev.transition);
  check(scope, "flèches : zone tactile de 44 px (pseudo-élément 44 × 44)",
    prev.hitBox.w === 44 && prev.hitBox.h === 44 && next.hitBox.w === 44, `${prev.hitBox.w} × ${prev.hitBox.h} px`);

  const hit = await page.evaluate(() => {
    const el = document.querySelector(".fleet-rail-arrow--next");
    const r = el.getBoundingClientRect();
    const probe = (dx, dy) => {
      const hitEl = document.elementFromPoint(r.left + r.width / 2 + dx, r.top + r.height / 2 + dy);
      return hitEl === el || el.contains(hitEl);
    };
    return { dedans21: probe(21, 0), dedans21v: probe(0, 21), dehors23: probe(23, 0) };
  });
  check(scope, "flèches : le doigt touche encore à 21 px du centre, plus à 23 px",
    hit.dedans21 && hit.dedans21v && !hit.dehors23, JSON.stringify(hit));
  check(scope, "flèches : les deux cibles 44 px ne se chevauchent pas (6 px de vide)", next.box.left - prev.box.right >= 4, `${(next.box.left - prev.box.right).toFixed(1)} px`);

  /* Appui : bleu nuit + flèche blanche. */
  const pressed = await pressAndMeasure(page, ".fleet-rail-arrow--next", (sel) => {
    const el = document.querySelector(sel);
    const s = getComputedStyle(el);
    return { actif: el.matches(":active"), bg: s.backgroundColor, color: s.color, border: s.borderTopColor };
  });
  const relache = await page.evaluate(() => ({
    bg: getComputedStyle(document.querySelector(".fleet-rail-arrow--next")).backgroundColor,
    numero: document.querySelector(".fleet-progress__now .fleet-progress__num").textContent.trim(),
  }));
  check(scope, "flèches : appui → fond bleu nuit, flèche blanche ; relâchement → transparent",
    pressed.actif && pressed.bg === NAVY && pressed.color === WHITE && pressed.border === NAVY && relache.bg === "rgba(0, 0, 0, 0)",
    `appui ${pressed.bg} / ${pressed.color} / bord ${pressed.border}, relâché ${relache.bg}`);
  check(scope, "flèches : mesurer l'appui ne fait pas avancer le carrousel", relache.numero === "02", `numéro ${relache.numero}`);
  check(scope, "flèches : règle de SURVOL posée pour un pointeur fin (hover:hover + pointer:fine)",
    await hasMediaRule(page, ".fleet-rail-arrow:not(:disabled):hover", "(hover: hover) and (pointer: fine)"));

  /* Focus clavier (vrai TAB). */
  const reached = await tabTo(page, ".fleet-rail-arrow--prev");
  const focused = await page.evaluate(() => {
    const el = document.activeElement;
    const s = getComputedStyle(el);
    return { sel: el.className, visible: el.matches(":focus-visible"), outline: `${s.outlineWidth} ${s.outlineStyle} ${s.outlineColor}`, offset: s.outlineOffset, radius: s.borderTopLeftRadius };
  });
  check(scope, "flèches : focus-visible (TAB) → anneau 2 px bleu nuit, décalage 2 px",
    reached && focused.visible && focused.outline === `2px solid ${NAVY}` && focused.offset === "2px",
    `${focused.sel} · ${focused.outline} · offset ${focused.offset} · focus-visible ${focused.visible}`);
  await page.evaluate(() => document.activeElement?.blur?.());

  /* Progression. */
  const p = m.progress;
  check(scope, "progression : rangée sous la ligne prix + « Réserver »", !!p && p.box.top > m.buy.bottom);
  check(scope, "progression : 26 px sous la rangée prix + Réserver", p && near(p.box.top - m.buy.bottom, 26, 1.2), p ? `${(p.box.top - m.buy.bottom).toFixed(1)} px` : "");
  check(scope, "progression : écart de 14 px entre numéro · ligne · total", p?.gap === "14px", p?.gap);
  check(scope, "progression : numéros 13 px, chiffres tabulaires",
    p && p.nowFontSize === "13px" && p.totalFontSize === "13px" && /tabular-nums/.test(p.nowNumeric) && /tabular-nums/.test(p.totalNumeric),
    p ? `${p.nowFontSize}/${p.totalFontSize}, ${p.nowNumeric}` : "");
  check(scope, "progression : courant navy 500, total gris #646462",
    p && p.nowColor === NAVY && p.nowWeight === "500" && p.totalColor === MUTED, p ? `${p.nowColor}/${p.nowWeight} · ${p.totalColor}/${p.totalWeight}` : "");
  check(scope, "progression : ligne 2 px, fond navy 10 %, arrondie, longueur flexible",
    p && p.trackHeight === "2px" && p.trackBg === "rgba(15, 27, 45, 0.1)" && parseFloat(p.trackRadius) >= 1 && p.trackBox.w > 100,
    p ? `${p.trackHeight}, ${p.trackBg}, rayon ${p.trackRadius}, ${p.trackBox.w.toFixed(0)} px` : "");
  check(scope, "progression : segment = 100 / n de la ligne, n lu dans les données",
    p && near(p.segBox.w, p.trackBox.w / count, 1) && near(parseFloat(p.segWidthStyle), 100 / count, 0.01),
    p ? `${p.segBox.w.toFixed(1)} px pour ${p.trackBox.w.toFixed(1)} px / ${count} véhicules (style ${p.segWidthStyle})` : "");
  check(scope, "progression : segment bleu nuit", p?.segBg === NAVY, p?.segBg);
  check(scope, "progression : total affiché = nombre de véhicules de la flotte",
    p && p.totalText === String(count).padStart(2, "0") && Number(p.nowText) === 2, `${p?.nowText} / ${p?.totalText} pour ${count} slides`);
  check(scope, "progression : ligne + total décoratifs, numéro courant en aria-live",
    p && p.trackAriaHidden === "true" && p.totalAriaHidden === "true" && p.nowAriaHidden === "true" && p.nowLive === "polite",
    p ? `aria-live=${p.nowLive}, numéro visible aria-hidden=${p.nowAriaHidden}` : "");
  check(scope, "progression : annonce « Véhicule 2 sur 6 » (traduite)", p?.liveText === `Véhicule 2 sur ${count}`, p?.liveText);
  check(scope, "progression : segment à la position de la voiture affichée (index 1)",
    p && near(segStartOffset(m), p.trackBox.w / count, 1.5), `${segStartOffset(m).toFixed(1)} px`);
  check(scope, "progression : suivi en temps réel du défilement (pas de transition)",
    p && !/\d*\.?\d+[1-9]m?s/.test(p.segTransition.replace(/0s/g, "")), p.segTransition);

  /* Suivi continu pendant le défilement : plusieurs positions intermédiaires. */
  await page.click(".fleet-rail-arrow--next");
  const samples = await page.evaluate(
    () =>
      new Promise((resolve) => {
        const seen = [];
        const t0 = performance.now();
        const tick = () => {
          const seg = document.querySelector(".fleet-progress__segment").getBoundingClientRect();
          const tr = document.querySelector(".fleet-progress__track").getBoundingClientRect();
          seen.push(Number((seg.left - tr.left).toFixed(2)));
          if (performance.now() - t0 < 700) requestAnimationFrame(tick);
          else resolve(seen);
        };
        requestAnimationFrame(tick);
      }),
  );
  await waitCentered(page, 2);
  const m2 = await page.evaluate(PROBE);
  report[`${scope}-apres-un-pas`] = m2;
  check(scope, "progression : le segment suit le doigt (positions intermédiaires)", new Set(samples).size > 5, `${new Set(samples).size} positions distinctes sur ${samples.length} frames`);
  check(scope, "progression : numéro et annonce mis à jour (« 03 »)", m2.progress.nowText === "03" && m2.progress.liveText === `Véhicule 3 sur ${count}`, `${m2.progress.nowText} · ${m2.progress.liveText}`);
  check(scope, "progression : segment à 2 × (100 / n) après un pas", near(segStartOffset(m2), (2 * m2.progress.trackBox.w) / count, 1.5), `${segStartOffset(m2).toFixed(1)} px`);
  check(scope, "stabilité : aucune ligne ne bouge quand on change de voiture",
    near(m.layoutMarks.sectionHeight, m2.layoutMarks.sectionHeight, 0.6) &&
      near(m.layoutMarks.buyTop, m2.layoutMarks.buyTop, 0.6) &&
      near(m.layoutMarks.progressTop, m2.layoutMarks.progressTop, 0.6) &&
      near(m.layoutMarks.infoHeight, m2.layoutMarks.infoHeight, 0.6),
    `section ${m.layoutMarks.sectionHeight.toFixed(1)}→${m2.layoutMarks.sectionHeight.toFixed(1)} px, prix+CTA à ${m.layoutMarks.buyTop.toFixed(1)}→${m2.layoutMarks.buyTop.toFixed(1)} px du haut de section, progression ${m.layoutMarks.progressTop.toFixed(1)}→${m2.layoutMarks.progressTop.toFixed(1)}`);

  /* Extrémités (carrousel non infini). */
  await page.evaluate(() => document.querySelector(".fleet-region").focus());
  await page.keyboard.press("Home");
  await waitCentered(page, 0);
  const atStart = await page.evaluate(() => ({
    prevDisabled: document.querySelector(".fleet-rail-arrow--prev").disabled,
    prevOpacity: getComputedStyle(document.querySelector(".fleet-rail-arrow--prev")).opacity,
    nextDisabled: document.querySelector(".fleet-rail-arrow--next").disabled,
    numero: document.querySelector(".fleet-progress__now .fleet-progress__num").textContent.trim(),
  }));
  check(scope, "extrémités : précédent désactivé à 35 % d'opacité au début",
    atStart.prevDisabled && atStart.prevOpacity === "0.35" && !atStart.nextDisabled && atStart.numero === "01", JSON.stringify(atStart));
  await page.keyboard.press("End");
  await waitCentered(page, count - 1);
  const mEnd = await page.evaluate(PROBE);
  const atEnd = await page.evaluate(() => ({
    nextDisabled: document.querySelector(".fleet-rail-arrow--next").disabled,
    nextOpacity: getComputedStyle(document.querySelector(".fleet-rail-arrow--next")).opacity,
    prevDisabled: document.querySelector(".fleet-rail-arrow--prev").disabled,
  }));
  check(scope, "extrémités : suivant désactivé à 35 % d'opacité à la fin",
    atEnd.nextDisabled && atEnd.nextOpacity === "0.35" && !atEnd.prevDisabled, JSON.stringify(atEnd));
  check(scope, "extrémités : segment calé sur le bord final, numéro = total",
    near(segEndOffset(mEnd), 0, 1.5) && mEnd.progress.nowText === String(count).padStart(2, "0"),
    `bord final à ${segEndOffset(mEnd).toFixed(1)} px, numéro ${mEnd.progress.nowText}`);

  /* « Réserver » en pilule (carrousel seul). */
  const c = m2.cta;
  check(scope, "« Réserver » : pilule 999 px, 48 px, fond #0a0a0a, texte blanc 16 px / 500",
    c && parseFloat(c.radius) >= 23 && near(c.box.h, 48, 0.6) && c.bg === INK && c.color === WHITE && c.fontSize === "16px" && c.weight === "500",
    c ? `rayon ${c.radius}, ${c.box.h.toFixed(1)} px, ${c.bg}, ${c.color}, ${c.fontSize}/${c.weight}` : "");
  check(scope, "« Réserver » : même lien vers la fiche du véhicule", /^\/vehicules\/.+/.test(c?.href ?? ""), c?.href);
  check(scope, "réassurance « Annulation gratuite… » retirée de CE carrousel", m2.reassureInCarousel === 0);

  /* « Voir toute la flotte » en pilule. */
  const b = m2.pill;
  check(scope, "CTA flotte : pilule 48 px, pleine largeur du conteneur, fond blanc",
    b && near(b.box.h, 48, 0.6) && parseFloat(b.radius) >= 23 && b.bg === WHITE && near(b.box.w, b.containerContentWidth, 1),
    b ? `${b.box.h.toFixed(1)} px, rayon ${b.radius}, ${b.bg}, ${b.box.w.toFixed(0)} px pour ${b.containerContentWidth.toFixed(0)} px de largeur utile` : "");
  check(scope, "CTA flotte : filet 1 px navy 14 % + ombre 0 1px 2px navy 5 %",
    b && b.border === "1px solid rgba(15, 27, 45, 0.14)" && /rgba\(15, 27, 45, 0\.05\) 0px 1px 2px/.test(b.boxShadow),
    b ? `${b.border} · ${b.boxShadow}` : "");
  check(scope, "CTA flotte : texte #0a0a0a, 16 px / 500, sans majuscules, letter-spacing 0",
    b && b.color === INK && b.fontSize === "16px" && b.weight === "500" && b.textTransform === "none" && ["0px", "normal"].includes(b.letterSpacing),
    b ? `${b.color}, ${b.fontSize}/${b.weight}, ${b.textTransform}, ls ${b.letterSpacing}` : "");
  check(scope, "CTA flotte : flèche fine 18 px / trait 1,5 px, 10 px après le texte",
    b?.icon && near(b.icon.box.w, 18, 0.6) && b.icon.strokeWidth === "1.5" && b.icon.linecap === "round" && b.gap === "10px" && b.icon.box.left > b.box.left,
    b?.icon ? `${b.icon.box.w}px, trait ${b.icon.strokeWidth}, ${b.icon.linecap}, gap ${b.gap}` : "");
  const groupe = await page.evaluate(() => {
    const pill = document.querySelector(".fleet-all-pill");
    const r = pill.getBoundingClientRect();
    const range = document.createRange();
    range.selectNodeContents(pill);
    const c = range.getBoundingClientRect();
    return { gauche: c.left - r.left, droite: r.right - c.right };
  });
  check(scope, "CTA flotte : texte + flèche centrés comme un groupe", near(groupe.gauche, groupe.droite, 1.5), `gauche ${groupe.gauche.toFixed(1)} px / droite ${groupe.droite.toFixed(1)} px`);

  const avant = await page.evaluate(() => document.querySelector(".fleet-all-pill__arrow").getBoundingClientRect().left);
  const pillPress = await pressAndMeasure(page, ".fleet-all-pill", (sel) => {
    const el = document.querySelector(sel);
    return {
      actif: el.matches(":active"),
      bg: getComputedStyle(el).backgroundColor,
      transition: getComputedStyle(el).transitionDuration,
      fleche: el.querySelector("svg").getBoundingClientRect().left,
    };
  });
  const pillApres = await page.evaluate(() => ({
    url: location.pathname,
    bg: getComputedStyle(document.querySelector(".fleet-all-pill")).backgroundColor,
  }));
  check(scope, "CTA flotte : appui → fond #F4F4F2 (150 ms), flèche décalée de 3 px vers la droite",
    pillPress.actif && pillPress.bg === TAP_BG && /0\.15s|150ms/.test(pillPress.transition) && near(pillPress.fleche - avant, 3, 0.6),
    `${pillPress.bg} · ${pillPress.transition} · flèche +${(pillPress.fleche - avant).toFixed(1)} px`);
  check(scope, "CTA flotte : mesurer l'appui ne navigue pas, le fond redevient blanc",
    pillApres.url.startsWith("/fleet-test") && pillApres.bg === WHITE, `${pillApres.url}, ${pillApres.bg}`);
  check(scope, "CTA flotte : règle de SURVOL posée pour un pointeur fin",
    await hasMediaRule(page, ".fleet-all-pill:hover", "(hover: hover) and (pointer: fine)"));

  const pillTab = await tabTo(page, ".fleet-all-pill");
  const pillFocus = await page.evaluate(() => {
    const el = document.activeElement;
    const s = getComputedStyle(el);
    return { visible: el.matches(":focus-visible"), outline: `${s.outlineWidth} ${s.outlineStyle} ${s.outlineColor}`, offset: s.outlineOffset, radius: s.borderTopLeftRadius };
  });
  check(scope, "CTA flotte : focus-visible (TAB) → anneau 2 px bleu nuit, pilule conservée",
    pillTab && pillFocus.visible && pillFocus.outline === `2px solid ${NAVY}` && pillFocus.offset === "2px" && parseFloat(pillFocus.radius) >= 23,
    `${pillFocus.outline} · offset ${pillFocus.offset} · rayon ${pillFocus.radius}`);
  check(scope, "CTA flotte : href inchangé (/vehicules)", b?.href === "/vehicules", b?.href);

  /* Contrastes (AA texte, 3:1 icônes). */
  const contrast = await page.evaluate(() => {
    const lum = (c) => {
      const [r, g, b] = c.match(/\d+/g).map(Number).map((v) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const ratio = (a, b) => {
      const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
      return (x + 0.05) / (y + 0.05);
    };
    const cs = (sel, prop = "color") => getComputedStyle(document.querySelector(sel))[prop];
    return {
      fleche: ratio(cs(".fleet-rail-arrow"), "rgb(255, 255, 255)"),
      numeroCourant: ratio(cs(".fleet-progress__now"), "rgb(255, 255, 255)"),
      total: ratio(cs(".fleet-progress__total"), "rgb(255, 255, 255)"),
      cta: ratio(cs(".fleet-all-pill"), "rgb(255, 255, 255)"),
      reserver: ratio(cs(".fleet-focus .fleet-slide__cta"), cs(".fleet-focus .fleet-slide__cta", "backgroundColor")),
    };
  });
  report[`${scope}-contrastes`] = contrast;
  check(scope, "contrastes : icônes ≥ 3:1, textes ≥ 4,5:1 (AA)",
    contrast.fleche >= 3 && contrast.numeroCourant >= 4.5 && contrast.total >= 4.5 && contrast.cta >= 4.5 && contrast.reserver >= 4.5,
    Object.entries(contrast).map(([k, v]) => `${k} ${v.toFixed(2)}:1`).join(", "));
  check(scope, "console : aucune erreur", errors.length === 0, errors.slice(0, 3).join(" | "));

  /* Captures : retour à l'état initial (2e voiture centrée, aucun appui ni
     anneau de focus ne traîne sur une commande). */
  await page.evaluate(() => {
    document.activeElement?.blur?.();
    document.querySelector(".fleet-region").focus();
  });
  await page.keyboard.press("Home");
  await waitCentered(page, 0);
  await page.keyboard.press("ArrowRight");
  await waitCentered(page, 1);
  await page.evaluate(() => document.activeElement?.blur?.());
  await new Promise((r) => setTimeout(r, 300));
  await page.evaluate(() => document.querySelector(".fleet-section").scrollIntoView({ block: "start" }));
  await new Promise((r) => setTimeout(r, 500));
  await (await page.$(".fleet-section")).screenshot({ path: `${OUT}/1440-fr-section.png` });
  await (await page.$(".fleet-rail-head")).screenshot({ path: `${OUT}/1440-fr-head.png` });
  await (await page.$(".fleet-focus .fleet-slide__info")).screenshot({ path: `${OUT}/1440-fr-progress.png` });
  await (await page.$(".fleet-all-pill")).screenshot({ path: `${OUT}/1440-fr-cta.png` });
  await page.close();
}

/* ============================================================
   2 · MOBILE FRANÇAIS — 375 px, 7 véhicules nommés (« 07 »)
   ============================================================ */
{
  const scope = "mobile-fr";
  const { page, errors } = await openPage(browser, { url: "/fleet-test?n=7", width: 375, height: 812, dpr: 2 });
  const m = await page.evaluate(PROBE);
  report[scope] = m;
  check(scope, "7 véhicules → total « 07 » lu dans les données", m.slideCount === 7 && m.progress.totalText === "07", `${m.slideCount} slides, total ${m.progress.totalText}`);
  check(scope, "mêmes composants qu'au bureau : flèches 40 × 40, écart 10 px",
    near(m.arrows[0].box.w, 40, 0.6) && near(m.arrows[0].box.h, 40, 0.6) && near(m.arrows[1].box.left - m.arrows[0].box.right, 10, 0.6),
    `${m.arrows[0].box.w}×${m.arrows[0].box.h}, écart ${(m.arrows[1].box.left - m.arrows[0].box.right).toFixed(1)} px`);
  check(scope, "flèches dans l'en-tête, à droite du libellé",
    m.arrows.every((a) => a.inHead) && m.arrows[0].box.left >= m.label.right - 0.5,
    `libellé → ${m.label.right.toFixed(0)} px, flèches ${m.arrows[0].box.left.toFixed(0)}…${m.arrows[1].box.right.toFixed(0)} px`);
  check(scope, "zone tactile 44 px conservée au mobile", m.arrows[0].hitBox.w === 44 && m.arrows[0].hitBox.h === 44, `${m.arrows[0].hitBox.w} × ${m.arrows[0].hitBox.h}`);
  check(scope, "progression : 26 px sous prix + « Réserver » (mobile aussi)", near(m.progress.box.top - m.buy.bottom, 26, 1.5), `${(m.progress.box.top - m.buy.bottom).toFixed(1)} px`);
  check(scope, "progression : ligne flexible (longueur adaptée au mobile)", m.progress.trackBox.w > 40 && m.progress.trackBox.w < 340, `${m.progress.trackBox.w.toFixed(0)} px`);
  check(scope, "progression : segment = 100/7 de la ligne", near(m.progress.segBox.w, m.progress.trackBox.w / 7, 1), `${m.progress.segBox.w.toFixed(1)} px sur ${m.progress.trackBox.w.toFixed(1)} px`);
  check(scope, "progression : annonce « Véhicule 2 sur 7 »", m.progress.liveText === "Véhicule 2 sur 7", m.progress.liveText);
  check(scope, "CTA flotte : pilule 48 px pleine largeur, filet + ombre",
    near(m.pill.box.h, 48, 0.6) && parseFloat(m.pill.radius) >= 23 && near(m.pill.box.w, m.pill.containerContentWidth, 1) && m.pill.border === "1px solid rgba(15, 27, 45, 0.14)" && /rgba\(15, 27, 45, 0\.05\) 0px 1px 2px/.test(m.pill.boxShadow),
    `${m.pill.box.h.toFixed(1)} px, ${m.pill.box.w.toFixed(0)}/${m.pill.containerContentWidth.toFixed(0)} px, ${m.pill.border}`);
  check(scope, "« Réserver » : pilule 48 px, 16 px / 500", near(m.cta.box.h, 48, 0.6) && parseFloat(m.cta.radius) >= 23 && m.cta.fontSize === "16px" && m.cta.weight === "500", `${m.cta.box.h.toFixed(1)} px, rayon ${m.cta.radius}`);
  check(scope, "réassurance absente du carrousel (mobile)", m.reassureInCarousel === 0);
  check(scope, "pas de débordement horizontal", await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), `scrollWidth ${await page.evaluate(() => document.documentElement.scrollWidth)} pour ${375} px`);
  check(scope, "console : aucune erreur", errors.length === 0, errors.slice(0, 3).join(" | "));

  await page.evaluate(() => document.querySelector(".fleet-section").scrollIntoView({ block: "start" }));
  await new Promise((r) => setTimeout(r, 500));
  await (await page.$(".fleet-section")).screenshot({ path: `${OUT}/375-fr-section.png` });
  await page.close();
}

/* ============================================================
   3 · ARABE (RTL) — 1440 px
   ============================================================ */
{
  const scope = "rtl-ar";
  const { page, errors } = await openPage(browser, { url: "/ar/fleet-test?source=real", locale: "ar", width: 1440 });
  const m = await page.evaluate(PROBE);
  report[scope] = m;
  const count = m.slideCount;
  const [prev, next] = m.arrows;
  check(scope, "document en arabe, RTL", m.dir === "rtl" && m.lang === "ar", `${m.lang}/${m.dir}`);
  check(scope, "flèches À GAUCHE du titre", m.nav.box.right <= m.label.left + 0.5, `flèches ${m.nav.box.left.toFixed(0)}…${m.nav.box.right.toFixed(0)} px, titre à partir de ${m.label.left.toFixed(0)} px`);
  check(scope, "flèches inversées : précédent → à droite, suivant ← à gauche",
    /matrix\(-1/.test(prev.icon.transform) && /matrix\(-1/.test(next.icon.transform) && prev.box.left > next.box.right,
    `prev x=${prev.box.left.toFixed(0)} (${prev.icon.transform}), next x=${next.box.left.toFixed(0)}`);
  check(scope, "flèches : écart de 10 px et boîte 40 px conservés en RTL", near(prev.box.right - next.box.right - 40, 10, 0.6) && near(next.box.w, 40, 0.6), `écart ${(prev.box.left - next.box.right).toFixed(1)} px`);
  check(scope, "aria-label traduits : المركبة السابقة / المركبة التالية",
    prev.ariaLabel === "المركبة السابقة" && next.ariaLabel === "المركبة التالية", `${prev.ariaLabel} / ${next.ariaLabel}`);
  check(scope, "progression : annonce traduite « السيارة 2 من N »", m.progress.liveText === `السيارة 2 من ${count}`, m.progress.liveText);
  check(scope, "progression : la ligne se remplit de droite à gauche",
    near(segStartOffset(m), m.progress.trackBox.w / count, 1.5),
    `segment à ${segStartOffset(m).toFixed(1)} px du bord droit (index 1, attendu ${(m.progress.trackBox.w / count).toFixed(1)} px)`);
  check(scope, "CTA flotte : flèche À GAUCHE du texte, pointant à gauche",
    m.pill.icon.box.right < m.pill.box.left + m.pill.box.w / 2 && /matrix\(-1/.test(m.pill.icon.transform),
    `flèche ${m.pill.icon.box.left.toFixed(0)}…${m.pill.icon.box.right.toFixed(0)}, bouton ${m.pill.box.left.toFixed(0)}…${m.pill.box.right.toFixed(0)}, ${m.pill.icon.transform}`);
  await page.click(".fleet-rail-arrow--next");
  await waitCentered(page, 2);
  const m2 = await page.evaluate(PROBE);
  check(scope, "RTL : « suivant » déplace le segment vers la gauche et le numéro avance",
    segStartOffset(m2) > segStartOffset(m) + 5 && m2.progress.nowText === "03" && m2.progress.liveText === `السيارة 3 من ${count}`,
    `${segStartOffset(m).toFixed(1)} → ${segStartOffset(m2).toFixed(1)} px du bord droit, numéro ${m2.progress.nowText}`);
  check(scope, "RTL : stabilité de la mise en page au changement de voiture",
    near(m.layoutMarks.sectionHeight, m2.layoutMarks.sectionHeight, 0.6) && near(m.layoutMarks.progressTop, m2.layoutMarks.progressTop, 0.6),
    `section ${m.layoutMarks.sectionHeight.toFixed(1)}→${m2.layoutMarks.sectionHeight.toFixed(1)} px, progression à ${m.layoutMarks.progressTop.toFixed(1)}→${m2.layoutMarks.progressTop.toFixed(1)} px du haut de section`);
  check(scope, "console : aucune erreur", errors.length === 0, errors.slice(0, 3).join(" | "));

  await page.evaluate(() => document.querySelector(".fleet-section").scrollIntoView({ block: "start" }));
  await new Promise((r) => setTimeout(r, 500));
  await (await page.$(".fleet-section")).screenshot({ path: `${OUT}/1440-ar-section.png` });
  await (await page.$(".fleet-rail-head")).screenshot({ path: `${OUT}/1440-ar-head.png` });
  await page.close();
}

/* ============================================================
   4 · MOUVEMENT RÉDUIT
   ============================================================ */
{
  const scope = "mouvement-reduit";
  const { page } = await openPage(browser, { url: "/fleet-test?source=real", width: 1440, reducedMotion: true });
  const m = await page.evaluate(() => {
    const d = (sel, prop) => getComputedStyle(document.querySelector(sel))[prop];
    return {
      fleche: d(".fleet-rail-arrow", "transitionDuration"),
      cta: d(".fleet-all-pill", "transitionDuration"),
      ctaFleche: d(".fleet-all-pill__arrow", "transitionDuration"),
      reserver: d(".fleet-focus .fleet-slide__cta", "transitionDuration"),
      segment: d(".fleet-progress__segment", "transitionDuration"),
      piste: d(".fleet-rail", "scrollBehavior"),
    };
  });
  report[scope] = m;
  const immobile = (v) => v === "0s" || v === "none" || v === "";
  check(scope, "prefers-reduced-motion : transitions supprimées (flèches, CTA, flèche du CTA, Réserver, segment)",
    Object.entries(m).filter(([k]) => k !== "piste").every(([, v]) => immobile(v)), JSON.stringify(m));
  check(scope, "prefers-reduced-motion : défilement de piste instantané", m.piste === "auto", m.piste);
  await page.close();
}

/* ============================================================
   5 · PÉRIMÈTRE — ce qui ne doit PAS avoir bougé (accueil)
   ============================================================ */
{
  const scope = "perimetre";
  const { page, errors } = await openPage(browser, { url: "/", width: 1440 });
  const m = await page.evaluate(() => {
    const cs = (el) => (el ? getComputedStyle(el) : null);
    const pick = (el, props) => (el ? Object.fromEntries(props.map((p) => [p, cs(el)[p]])) : null);
    const vdmCta = document.querySelector(".vdm-section .fleet-slide__cta");
    return {
      lang: document.documentElement.lang,
      dir: document.documentElement.dir,
      vdmCta: vdmCta ? { ...pick(vdmCta, ["borderTopLeftRadius", "fontSize", "fontWeight", "backgroundColor", "minHeight"]), h: vdmCta.getBoundingClientRect().height } : null,
      vdmReassure: document.querySelector(".vdm-section .fleet-slide__reassure")?.textContent.trim() ?? null,
      carouselReassure: document.querySelector(".fleet-focus .fleet-slide__reassure")?.textContent.trim() ?? null,
      familyCta: (() => {
        const el = document.querySelector(".nos-vehicules__cta");
        if (!el) return null;
        return { classes: el.className, h: el.getBoundingClientRect().height, ...pick(el, ["borderTopLeftRadius", "fontSize", "fontWeight", "borderTopWidth", "backgroundColor"]) };
      })(),
      chip: pick(document.querySelector(".fleet-slide__card-spec-pill"), ["borderTopLeftRadius", "fontSize"]),
      mediaRadius: cs(document.querySelector(".fleet-slide__media"))?.borderTopLeftRadius ?? null,
      slideCount: document.querySelector(".fleet-rail")?.children.length ?? 0,
      progress: !!document.querySelector(".fleet-progress"),
      arrowsInHead: document.querySelectorAll(".fleet-rail-head .fleet-rail-arrow").length,
      oldDots: document.querySelectorAll(".fleet-rail-dot, .fleet-rail-nav").length,
    };
  });
  report[scope] = m;
  check(scope, "accueil rendu en français (pas de fuite de langue)", m.lang === "fr" && m.dir === "ltr", `${m.lang}/${m.dir}`);
  check(scope, "« Voiture du mois » : son « Réserver » garde son style d'origine (14 px, 52 px, 15 px / 600)",
    m.vdmCta && m.vdmCta.borderTopLeftRadius === "14px" && near(m.vdmCta.h, 52, 0.6) && m.vdmCta.fontSize === "15px" && m.vdmCta.fontWeight === "600" && m.vdmCta.backgroundColor === INK,
    JSON.stringify(m.vdmCta));
  check(scope, "« Voiture du mois » : SA réassurance est toujours rendue",
    !!m.vdmReassure && /Annulation gratuite|إلغاء مجاني/.test(m.vdmReassure), m.vdmReassure ?? "absente");
  check(scope, "carrousel « Nos véhicules » : réassurance retirée", m.carouselReassure === null, m.carouselReassure ?? "absente");
  check(scope, "« Vos trajets en famille » : son CTA reste .btn-secondary (52 px, rayon 12 px, encre)",
    m.familyCta && /btn-secondary/.test(m.familyCta.classes) && !/fleet-all-pill/.test(m.familyCta.classes) && near(m.familyCta.h, 52, 0.6) && m.familyCta.borderTopLeftRadius === "12px",
    JSON.stringify(m.familyCta));
  check(scope, "pastilles dans les photos et cartes photo inchangées (photo rayon 22 px)",
    m.mediaRadius === "22px" && m.chip !== null, `photo ${m.mediaRadius}, pastille ${JSON.stringify(m.chip)}`);
  check(scope, "carrousel de l'accueil : flèches dans l'en-tête, progression, plus de tirets",
    m.arrowsInHead === 2 && m.progress && m.oldDots === 0 && m.slideCount > 0, `${m.slideCount} véhicules`);
  check(scope, "console : aucune erreur", errors.length === 0, errors.slice(0, 3).join(" | "));
  await page.close();
}

await browser.close();

const passed = results.filter((r) => r.ok).length;
const failed = results.filter((r) => !r.ok);
writeFileSync(`${OUT}/_report.json`, `${JSON.stringify({ passed, failed: failed.length, results, measures: report }, null, 2)}\n`);
console.log(`\n${passed}/${results.length} contrôles OK${failed.length ? ` — ${failed.length} ÉCHEC(S) :` : ""}`);
for (const f of failed) console.log(`   ❌ [${f.scope}] ${f.name} — ${f.details}`);
process.exit(failed.length ? 1 : 0);
