/**
 * VÉRIFICATION E2E — hiérarchie des boutons (plein / contour).
 *
 *   node scripts/test/buttons-hierarchy-e2e.mjs
 *
 * Prérequis (comme le harnais du carrousel) :
 *   DEMO_MODE=true npm run dev            # port 3000
 *   npm i --no-save @sparticuz/chromium puppeteer-core
 *
 * Ce que le script PROUVE, par des mesures DOM réelles :
 *   1. les deux variantes ont la MÊME boîte (hauteur, largeur, padding,
 *      rayon, épaisseur de bordure) — la preuve est faite en échangeant la
 *      classe d'un bouton de carte et en comparant les rectangles ;
 *   2. la zone tactile fait au moins 44 px ;
 *   3. aucune carte ne montre plus d'un bouton plein ;
 *   4. une carte indisponible n'a AUCUN bouton plein (« Voir le détail »
 *      en contour) ;
 *   5. le focus clavier porte l'anneau de marque (2 px --color-brand).
 *
 * Sortie : captures PNG + rapport JSON dans --out
 * (défaut : /home/user/verification-boutons).
 */

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { launchBrowser, goto, waitForReveals, BASE_URL } from "./fleet-carousel-harness.mjs";

const OUT = process.env.OUT_DIR ?? "/home/user/verification-boutons";
mkdirSync(OUT, { recursive: true });

const report = { baseUrl: BASE_URL, dates: new Date().toISOString(), checks: [], failures: [] };

function check(name, ok, detail) {
  report.checks.push({ name, ok, detail });
  if (!ok) report.failures.push({ name, detail });
  console.log(`${ok ? "OK  " : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
}

/** Tous les boutons du système repérés dans la page, avec leur géométrie. */
const COLLECT = `(() => {
  const cardIdx = new Map();
  let cardN = 0;
  const nodes = [...document.querySelectorAll(".btn-primary, .btn-secondary, .btn-card, .btn-main, .btn-satin")]
    // Les boutons masqués à ce palier (le même composant rend deux fois la
    // carte véhicule — téléphone et bureau) ne sont pas mesurés.
    .filter((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    });
  return nodes.map((el, i) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    const card = el.closest(".card-vehicle");
    if (card && !cardIdx.has(card)) cardIdx.set(card, ++cardN);
    return {
      i,
      text: (el.textContent || "").trim().replace(/\\s+/g, " ").slice(0, 42),
      variant: el.classList.contains("btn-primary") && !el.classList.contains("btn-secondary") ? "primary"
        : el.classList.contains("btn-secondary") ? "secondary" : "legacy",
      onDark: el.classList.contains("btn-primary--on-dark") || el.classList.contains("btn-secondary--on-dark") || el.classList.contains("btn-main--on-dark"),
      inset: (cs.boxShadow || "").includes("inset"),
      inCard: !!el.closest(".card-vehicle"),
      cardKey: card ? cardIdx.get(card) : null,
      w: Math.round(r.width * 100) / 100,
      h: Math.round(r.height * 100) / 100,
      top: Math.round(r.top),
      bg: cs.backgroundColor,
      color: cs.color,
      borderWidth: cs.borderTopWidth,
      borderColor: cs.borderTopColor,
      radius: cs.borderTopLeftRadius,
      fontWeight: cs.fontWeight,
      fontSize: cs.fontSize,
      paddingInline: cs.paddingInlineStart,
      display: cs.display,
      lineHeight: cs.lineHeight,
    };
  });
})()`;

const browser = await launchBrowser();
try {
  for (const width of [390, 360]) {
    const page = await browser.newPage();
    await page.setViewport({ width, height: 900, deviceScaleFactor: 2 });
    await page.goto(`${BASE_URL}/`, { waitUntil: "networkidle2", timeout: 120000 });
    await waitForReveals(page);
    await page.screenshot({ path: join(OUT, `accueil-${width}.png`) });

    const buttons = await page.evaluate(COLLECT);

    // Le jeton CSS vaut 1,5 px ; Chromium arrondit l'épaisseur PEAINTE au
    // pixel entier (1,5 px → 1 px). Les deux variantes reçoivent la même
    // bordure, la mesure porte donc sur la cohérence : 1 à 2 px partout.
    const borderOk = (b) => parseFloat(b.borderWidth) >= 1 && parseFloat(b.borderWidth) <= 2;

    // ── 1 · PRIMAIRE = encre pleine, texte blanc ────────────────────────
    const primaries = buttons.filter((b) => b.variant === "primary");
    check(
      `${width}px · primaire : fond #0A0A0A + texte blanc + hauteur 52/48 px`,
      primaries.length > 0 &&
        primaries.every(
          (b) =>
            b.bg === "rgb(10, 10, 10)" &&
            b.color === "rgb(255, 255, 255)" &&
            (b.inCard ? b.h === 48 : b.h === 52) &&
            borderOk(b) &&
            b.radius === "12px" &&
            b.fontWeight === "600",
        ),
      `${primaries.length} bouton(s) plein(s) — ex. « ${primaries[0]?.text} » ${primaries[0]?.w}×${primaries[0]?.h}, bordure ${primaries[0]?.borderWidth}`,
    );

    // ── 2 · SECONDAIRE = contour encre, texte encre (ou blanc sur photo) ─
    const secondaries = buttons.filter((b) => b.variant === "secondary" && !b.onDark);
    const secondariesOnDark = buttons.filter((b) => b.variant === "secondary" && b.onDark);
    check(
      `${width}px · secondaire : contour encre + texte encre + hauteur 52/48 px`,
      secondaries.length > 0 &&
        secondaries.every(
          (b) =>
            borderOk(b) &&
            b.borderColor === "rgb(10, 10, 10)" &&
            b.color === "rgb(10, 10, 10)" &&
            b.bg === "rgba(0, 0, 0, 0)" &&
            (b.inCard ? b.h === 48 : b.h === 52) &&
            b.radius === "12px" &&
            b.fontWeight === "600",
        ),
      `${secondaries.length} bouton(s) contour — ex. « ${secondaries[0]?.text} » ${secondaries[0]?.w}×${secondaries[0]?.h}, bordure ${secondaries[0]?.borderWidth}`,
    );
    check(
      `${width}px · secondaire sur photo : contour et texte blancs`,
      secondariesOnDark.every((b) => b.borderColor === "rgb(255, 255, 255)" && b.color === "rgb(255, 255, 255)"),
      secondariesOnDark.map((b) => `« ${b.text} »`).join(", ") || "aucun",
    );
    const primariesOnDark = buttons.filter((b) => b.variant === "primary" && b.onDark);
    check(
      `${width}px · primaire sur photo : liseré clair de 1 px (box-shadow inset)`,
      primariesOnDark.length > 0 && primariesOnDark.every((b) => b.inset),
      primariesOnDark.map((b) => `« ${b.text} »`).join(", ") || "aucun",
    );

    // ── 3 · ZONE TACTILE ≥ 44 px ────────────────────────────────────────
    check(
      `${width}px · zone tactile ≥ 44 px`,
      buttons.every((b) => b.h >= 44),
      `min ${Math.min(...buttons.map((b) => b.h))} px`,
    );

    // ── 4 · UN SEUL BOUTON PLEIN PAR CARTE ──────────────────────────────
    const byCard = new Map();
    for (const b of buttons.filter((x) => x.inCard && x.cardKey !== null)) {
      byCard.set(b.cardKey, [...(byCard.get(b.cardKey) ?? []), b]);
    }
    const offenders = [...byCard.entries()].filter(
      ([, list]) => list.filter((b) => b.variant === "primary").length > 1,
    );
    check(
      `${width}px · au plus un bouton plein par carte véhicule`,
      offenders.length === 0 && byCard.size > 0,
      offenders.length
        ? offenders.map(([k, l]) => `carte ${k} : ${l.filter((b) => b.variant === "primary").length} pleins`).join(" · ")
        : `${byCard.size} carte(s) mesurée(s) — ${[...byCard.values()].filter((l) => l.some((b) => b.variant === "primary")).length} avec un seul plein`,
    );

    // ── 5 · MÊME BOÎTE EN CHANGEANT DE VARIANTE (aucun saut) ────────────
    const swap = await page.evaluate(`(() => {
      const cardCta = document.querySelector(".vcard__mobile-showroom-cta, .vcard__cta");
      if (!cardCta) return null;
      const before = { w: cardCta.getBoundingClientRect().width, h: cardCta.getBoundingClientRect().height };
      const swapTo = cardCta.classList.contains("btn-primary") ? "btn-secondary" : "btn-primary";
      const from = cardCta.classList.contains("btn-primary") ? "btn-primary" : "btn-secondary";
      cardCta.classList.remove(from);
      cardCta.classList.add(swapTo);
      const after = { w: cardCta.getBoundingClientRect().width, h: cardCta.getBoundingClientRect().height };
      const cs = getComputedStyle(cardCta);
      const style = { radius: cs.borderTopLeftRadius, fontWeight: cs.fontWeight, border: cs.borderTopWidth, paddingInline: cs.paddingInlineStart, fontSize: cs.fontSize };
      cardCta.classList.remove(swapTo);
      cardCta.classList.add(from);
      return { before, after, style, text: (cardCta.textContent||"").trim().slice(0,40) };
    })()`);
    const same =
      swap &&
      Math.abs(swap.before.w - swap.after.w) < 0.5 &&
      Math.abs(swap.before.h - swap.after.h) < 0.5;
    check(
      `${width}px · permuter plein ↔ contour ne change NI la hauteur NI la largeur`,
      !!same,
      swap ? `« ${swap.text} » ${swap.before.w}×${swap.before.h} → ${swap.after.w}×${swap.after.h} (rayon ${swap.style.radius}, graisse ${swap.style.fontWeight}, bordure ${swap.style.border}, padding ${swap.style.paddingInline}, texte ${swap.style.fontSize})` : "aucune carte véhicule trouvée",
    );

    // ── 5 bis · SURVOLS : primaire → #262626, secondaire → encre pleine ─
    //
    // Le navigateur du harnais (headless shell) annonce `(hover: none)` :
    // les règles de survol du site — volontairement enfermées dans
    // `@media (hover: hover) and (pointer: fine)` — ne s'appliquent donc
    // jamais ici, et un simple `mouse.move` ne prouverait rien. La
    // vérification se fait en deux temps, sur la vraie feuille de style :
    //   a. la règle de survol existe bien, derrière la bonne media query,
    //      avec les bonnes déclarations (et ses jetons résolus) ;
    //   b. appliquées hors media query au même bouton, ces déclarations
    //      produisent bien les couleurs attendues.
    const hover = await page.evaluate(`(() => {
      const want = {
        primary: { sel: ".btn-primary:hover", mediaOk: /hover:\s*hover/, expect: { "background-color": "56, 38, 38" } },
        secondary: { sel: ".btn-secondary:hover" },
      };
      const found = {};
      // NB : en Chrome récent, TOUTE CSSStyleRule expose cssRules (liste
      // vide) — on lit donc le sélecteur AVANT de descendre dans les
      // éventuels enfants (media, supports, layer, règles imbriquées).
      const walk = (list, media) => {
        for (const r of list) {
          if (r.selectorText) {
            for (const key of Object.keys(want)) {
              const w = want[key];
              if (r.selectorText.split(",").map((x) => x.trim()).includes(w.sel)) {
                found[key] = { media: media || "", css: r.style.cssText };
              }
            }
          }
          if (r.cssRules && r.cssRules.length) walk(r.cssRules, r.conditionText || media);
        }
      };
      for (const sheet of document.styleSheets) {
        let rules; try { rules = sheet.cssRules; } catch { continue; }
        walk(rules, "");
      }
      const token = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
      // Résolution des jetons utilisés par les règles de survol.
      const resolved = {
        inkHover: token("--color-ink-hover"),
        ink: token("--color-ink"),
        white: "#ffffff",
      };
      // (b) — application directe, hors media query, sur un bouton réel.
      const probe = {};
      for (const [key, cls] of [["primary", "btn-primary"], ["secondary", "btn-secondary"]]) {
        const rule = found[key];
        if (!rule) continue;
        const host = document.createElement("div");
        host.innerHTML = '<button class="' + cls + '">test</button>';
        const btn = host.firstChild;
        document.body.appendChild(btn);
        const style = document.createElement("style");
        style.textContent = "." + cls + " { " + rule.css.replace(/;/g, " !important;") + " }";
        document.head.appendChild(style);
        const cs = getComputedStyle(btn);
        probe[key] = { bg: cs.backgroundColor, col: cs.color, border: cs.borderTopColor };
        style.remove();
        btn.remove();
      }
      return { found, resolved, probe };
    })()`);

    const hoverOk = (key, bg, col) =>
      hover.found[key] &&
      /hover:\s*hover/.test(hover.found[key].media) &&
      /pointer:\s*fine/.test(hover.found[key].media) &&
      hover.resolved.inkHover === "#262626" &&
      hover.probe[key] &&
      hover.probe[key].bg === bg &&
      hover.probe[key].col === col;

    check(
      `${width}px · survol du primaire : fond #262626 + texte blanc`,
      hoverOk("primary", "rgb(38, 38, 38)", "rgb(255, 255, 255)"),
      `règle : ${hover.found.primary?.css ?? "absente"} → ${JSON.stringify(hover.probe.primary)} (jeton --color-ink-hover = ${hover.resolved.inkHover})`,
    );
    check(
      `${width}px · survol du secondaire : fond encre + texte blanc`,
      hoverOk("secondary", "rgb(10, 10, 10)", "rgb(255, 255, 255)"),
      `règle : ${hover.found.secondary?.css ?? "absente"} → ${JSON.stringify(hover.probe.secondary)}`,
    );

    // ── 6 · FOCUS CLAVIER : anneau de marque 2 px, décalé de 2 px ───────
    const focus = await page.evaluate(`(() => {
      const el = [...document.querySelectorAll(".btn-primary, .btn-secondary")].find(
        (n) => !n.classList.contains("btn-primary--on-dark") && !n.classList.contains("btn-secondary--on-dark") && n.getBoundingClientRect().height > 0,
      );
      if (!el) return null;
      el.focus();
      const cs = getComputedStyle(el);
      return { outlineWidth: cs.outlineWidth, outlineStyle: cs.outlineStyle, outlineColor: cs.outlineColor, outlineOffset: cs.outlineOffset };
    })()`);
    check(
      `${width}px · focus clavier : 2 px --color-brand (#8B1224), offset 2 px`,
      !!focus && focus.outlineWidth === "2px" && focus.outlineStyle === "solid" && focus.outlineColor === "rgb(139, 18, 36)" && focus.outlineOffset === "2px",
      focus ? `${focus.outlineWidth} ${focus.outlineStyle} ${focus.outlineColor} offset ${focus.outlineOffset}` : "aucun bouton",
    );

    report[`boutons_${width}`] = buttons;
    await page.close();
  }

  // ── 7 · LA CARTE INDISPONIBLE N'A QUE DU CONTOUR ─────────────────────
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 900, deviceScaleFactor: 2 });
  await page.goto(`${BASE_URL}/vehicules`, { waitUntil: "networkidle2", timeout: 120000 });
  await waitForReveals(page);
  const availability = await page.evaluate(`(() => {
    const cards = [...document.querySelectorAll(".card-vehicle")];
    return cards.map((c) => {
      const cta = c.querySelector(".vcard__cta, .vcard__mobile-showroom-cta");
      const badge = c.querySelector("[class*=bg-white] span, .badge, span");
      return {
        name: (c.querySelector("h3")?.textContent || "").trim().slice(0, 34),
        status: (c.textContent || "").trim().slice(0, 24),
        text: (cta?.textContent || "").trim(),
        variant: cta?.classList.contains("btn-primary") ? "primary" : cta?.classList.contains("btn-secondary") ? "secondary" : "?",
        solids: c.querySelectorAll(".btn-primary").length,
        h: Math.round((cta?.getBoundingClientRect().height ?? 0) * 100) / 100,
      };
    });
  })()`);
  check(
    "carte véhicule : « Réserver » plein si disponible, contour sinon (jamais deux pleins)",
    availability.every(
      (c) => c.solids <= 1 && (c.text.includes("Réserver") ? c.variant === "primary" : c.variant === "secondary"),
    ),
    availability.map((c) => `${c.name}=${c.text}/${c.variant}`).join(" · "),
  );
  check(
    "carte véhicule : les deux variantes mesurent 48 px",
    availability.every((c) => c.h === 48),
    [...new Set(availability.map((c) => c.h))].join(" / "),
  );
  await page.screenshot({ path: join(OUT, "vehicules-390.png"), fullPage: false });
  await page.close();
} finally {
  await browser.close();
}

writeFileSync(join(OUT, "rapport.json"), JSON.stringify(report, null, 2));
console.log(`\n${report.checks.length - report.failures.length}/${report.checks.length} vérifications conformes.`);
console.log(`Captures + rapport : ${OUT}`);
process.exit(report.failures.length === 0 ? 0 : 1);
