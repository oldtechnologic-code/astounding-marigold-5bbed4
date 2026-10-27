/**
 * Audit de la ZONE D'ACTION DU HERO — 360 / 390 / 768 / 1280, FR + AR.
 *
 * Vérifie :
 *   · l'action principale unique : pilule blanche de 72 px, pleine largeur
 *     de la grille (480 px au maximum sur ordinateur), icône de lieu en
 *     encre, ligne 1 en 500, ligne 2 en encre 62 %, pastille or de 52 px
 *     portant une flèche encre ;
 *   · les suppressions : ligne « Rabat-Salé · Casablanca · … », compteur
 *     « 01 / 03 », flèche « Découvrir » ;
 *   · les remplacements : deux puces → une seule ligne de texte (blanc 85 %,
 *     « 300 » en or, sans contour ni fond) ;
 *   · WhatsApp : rond de 48 px, liseré blanc 24 %, sans fond ;
 *   · « Voir la flotte » : texte blanc, soulignement blanc 40 % ;
 *   · les espacements : pilule → ligne 16 px, ligne → actions 20 px, cibles
 *     tactiles ≥ 48 px ;
 *   · l'absence de rouge comme fond ou contour d'une action, l'absence de
 *     troncature du nom de lieu à 360 px et l'absence de défilement
 *     horizontal.
 *
 * Usage : node scripts/test/hero-action-audit.mjs [ONLY=fr-360x800,...] [OUT=...]
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import chromium from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";
import { ensureChromium } from "./fleet-carousel-harness.mjs";

const VIEWPORTS = [
  { lang: "fr", w: 360, h: 800 },
  { lang: "fr", w: 390, h: 844 },
  { lang: "fr", w: 768, h: 1024 },
  { lang: "fr", w: 1280, h: 900 },
  { lang: "ar", w: 360, h: 800 },
  { lang: "ar", w: 390, h: 844 },
  { lang: "ar", w: 768, h: 1024 },
  { lang: "ar", w: 1280, h: 900 },
];

const BASE_URL = process.env.BASE_URL || "http://127.0.0.1:3000";
const OUT = process.env.OUT || "/home/user/verification-captures/hero-action";
const ONLY = process.env.ONLY ? process.env.ONLY.split(",") : null;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Rouge de marque : r élevé, vert et bleu très bas (ex. 215,38,46). */
const isRed = (value) => {
  const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(value || "");
  if (!m) return false;
  const [r, g, b] = [Number(m[1]), Number(m[2]), Number(m[3])];
  return r > 140 && g < 110 && b < 120 && r - g > 70;
};

async function measure(page) {
  return page.evaluate(() => {
    const slide = document.querySelector('.hero-slide[data-active="true"]');
    const lower = slide?.querySelector(".hero-slide__lower");
    if (!lower) return { error: "zone d'action absente" };
    const pill =
      slide.querySelector(".hero-slide__cta") ||
      slide.querySelector(".hbb-mobile");
    const facts = slide.querySelector(".hero-slide__facts");
    const secondary = slide.querySelector(".hero-slide__secondary-actions");
    const wa = slide.querySelector(".hero-slide__whatsapp");
    const link = slide.querySelector(".hero-slide__link");
    const disc = slide.querySelector(".hero-slide__cta-disc, .hbb-mobile__cta-disc");
    const pin = slide.querySelector(".hero-slide__cta-pin, .hbb-mobile__pin");
    const line1 = slide.querySelector(".hero-slide__cta-line1, .hbb-mobile__location");
    const line2 = slide.querySelector(".hero-slide__cta-line2, .hbb-mobile__dates");
    const arrow = disc?.querySelector("svg");
    const box = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return {
        w: Math.round(r.width),
        h: Math.round(r.height),
        top: Math.round(r.top),
        bottom: Math.round(r.bottom),
      };
    };
    const cs = (el) => (el ? getComputedStyle(el) : null);
    const pillBox = box(pill);
    const factsBox = box(facts);
    const secBox = box(secondary);

    /* Balayage du rouge dans toute la zone d'action. */
    const reds = [];
    [...lower.querySelectorAll("*"), lower].forEach((el) => {
      const s = getComputedStyle(el);
      [s.backgroundColor, s.borderTopColor, s.backgroundImage].forEach((v) => {
        if (/rgb\(1[4-9]\d|rgb\(2[0-5]\d/.test(v) && /rgb\((\d+), (\d+), (\d+)/.test(v)) {
          const m = /rgb\((\d+), (\d+), (\d+)/.exec(v);
          const [r, g, b] = [Number(m[1]), Number(m[2]), Number(m[3])];
          if (r > 140 && g < 110 && b < 120 && r - g > 70) {
            reds.push(`${String(el.className).slice(0, 30)}: ${v.slice(0, 40)}`);
          }
        }
      });
    });

    return {
      pill: pillBox,
      pillStyle: {
        bg: cs(pill)?.backgroundColor,
        image: cs(pill)?.backgroundImage,
        radius: cs(pill)?.borderTopLeftRadius,
        border: cs(pill)?.borderTopWidth,
        shadow: cs(pill)?.boxShadow,
        tag: pill?.tagName,
        href: pill?.getAttribute("href") ?? null,
      },
      pin: { box: box(pin), color: cs(pin)?.color },
      line1: {
        text: line1?.textContent?.trim(),
        weight: cs(line1)?.fontWeight,
        size: cs(line1)?.fontSize,
        color: cs(line1)?.color,
        truncated: line1 ? line1.scrollWidth > line1.clientWidth + 1 : null,
      },
      line2: {
        text: line2?.textContent?.trim() ?? "(absente)",
        color: cs(line2)?.color,
      },
      disc: {
        box: box(disc),
        image: cs(disc)?.backgroundImage,
        color: cs(disc)?.color,
        radius: cs(disc)?.borderTopLeftRadius,
      },
      arrow: { color: cs(arrow)?.color },
      facts: {
        box: factsBox,
        text: facts?.textContent?.replace(/\s+/g, " ").trim(),
        color: cs(facts)?.color,
        border: cs(facts)?.borderTopWidth,
        bg: cs(facts)?.backgroundColor,
        align: cs(facts)?.justifyContent,
      },
      priceDigits: {
        color: cs(slide.querySelector(".hero-slide__price-digits"))?.color,
      },
      secondary: { box: secBox },
      whatsapp: {
        box: box(wa),
        bg: cs(wa)?.backgroundColor,
        border: `${cs(wa)?.borderTopWidth} ${cs(wa)?.borderTopColor}`,
        radius: cs(wa)?.borderTopLeftRadius,
      },
      link: {
        box: box(link),
        color: cs(link)?.color,
        decoration: cs(link)?.textDecorationColor,
        line: cs(link)?.textDecorationLine,
      },
      spacing: {
        pillToFacts: factsBox && pillBox ? factsBox.top - pillBox.bottom : null,
        factsToSecondary: secBox && factsBox ? secBox.top - factsBox.bottom : null,
      },
      removed: {
        location: !document.querySelector(".hero-slide__location"),
        chapter: !document.querySelector(".hero-slide__chapter"),
        scrollCue: !document.querySelector(".hero-scroll"),
        pills: !document.querySelector(".hero-slide__pills"),
      },
      dots: !!document.querySelector(".hero-pills"),
      reds: [...new Set(reds)],
      hScroll:
        document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
      contentWidth: Math.round(lower.getBoundingClientRect().width),
    };
  });
}

const fail = [];
const rows = [];
let browser;

try {
  const { bin, libs } = await ensureChromium();
  browser = await puppeteer.launch({
    executablePath: bin,
    args: [...chromium.args, "--no-sandbox", "--disable-dev-shm-usage", "--font-render-hinting=none"],
    headless: true,
    env: { ...process.env, LD_LIBRARY_PATH: libs },
  });
  mkdirSync(OUT, { recursive: true });

  for (const vp of VIEWPORTS) {
    const tag = `${vp.lang}-${vp.w}x${vp.h}`;
    if (ONLY && !ONLY.includes(tag)) continue;
    const page = await browser.newPage();
    await page.setViewport({ width: vp.w, height: vp.h, deviceScaleFactor: 1 });
    await page.goto(`${BASE_URL}/${vp.lang}`, {
      waitUntil: "networkidle2",
      timeout: 90_000,
    });
    await page.waitForSelector(".hero-slide[data-active=\"true\"] .hero-slide__cta, .hero-slide[data-active=\"true\"] .hbb-mobile", {
      timeout: 30_000,
    });
    await sleep(2200);
    const m = await measure(page);
    rows.push({ tag, ...m });

    const ok = (cond, msg) => {
      if (!cond) fail.push(`${tag}: ${msg}`);
    };
    if (m.error) {
      fail.push(`${tag}: ${m.error}`);
    } else {
      ok(m.removed.location, "ligne « Rabat-Salé · Casablanca » encore présente");
      ok(m.removed.chapter, "compteur « 01 / 03 » encore présent");
      ok(m.removed.scrollCue, "flèche « Découvrir » encore présente");
      ok(m.removed.pills, "les deux puces sont encore là");
      ok(m.dots, "les points du diaporama ont disparu");
      ok(m.pill.h === 72, `pilule ${m.pill.h}px au lieu de 72px`);
      ok(
        m.pill.w <= Math.min(m.contentWidth, 480) + 1,
        `pilule ${m.pill.w}px > plafond ${Math.min(m.contentWidth, 480)}px`,
      );
      ok(
        m.pill.w >= Math.min(m.contentWidth, 480) - 1 || vp.w < 1024,
        `pilule ${m.pill.w}px au lieu de ${Math.min(m.contentWidth, 480)}px`,
      );
      ok(m.pillStyle.bg === "rgb(255, 255, 255)", `fond de pilule ${m.pillStyle.bg}`);
      ok(m.pillStyle.border === "0px", `bordure de pilule ${m.pillStyle.border}`);
      ok(m.pin.color === "rgb(10, 10, 10)", `icône de lieu ${m.pin.color} (attendu encre)`);
      ok(m.line1.weight === "500", `graisse de la ligne 1 : ${m.line1.weight}`);
      ok(m.line1.truncated === false, `nom tronqué : « ${m.line1.text} »`);
      ok(
        m.line2.color === "rgba(10, 10, 10, 0.62)",
        `ligne 2 ${m.line2.color} au lieu de l'encre 62 %`,
      );
      ok(m.disc.box.h === 52 && m.disc.box.w === 52, `pastille ${m.disc.box.w}×${m.disc.box.h} au lieu de 52px`);
      ok(m.disc.image.includes("gradient"), `pastille sans dégradé or (${m.disc.image})`);
      ok(m.disc.color === "rgb(10, 10, 10)", `flèche ${m.disc.color} au lieu de l'encre`);
      ok(m.arrow.color === "rgb(10, 10, 10)", `flèche ${m.arrow.color}`);
      ok(m.facts.border === "0px", `ligne de texte avec contour (${m.facts.border})`);
      ok(m.facts.bg === "rgba(0, 0, 0, 0)", `ligne de texte avec fond (${m.facts.bg})`);
      ok(m.facts.color === "rgba(255, 255, 255, 0.85)", `ligne de texte ${m.facts.color}`);
      ok(
        (m.facts.text || "").includes("·"),
        `séparateur « · » absent : « ${m.facts.text} »`,
      );
      ok(
        m.priceDigits.color === "rgb(255, 158, 61)",
        `« 300 » ${m.priceDigits.color} au lieu de l'or`,
      );
      ok(m.whatsapp.box.h === 48 && m.whatsapp.box.w === 48, `WhatsApp ${m.whatsapp.box.w}×${m.whatsapp.box.h} au lieu de 48px`);
      ok(m.whatsapp.bg === "rgba(0, 0, 0, 0)", `WhatsApp avec fond (${m.whatsapp.bg})`);
      ok(
        /^1px rgba\(255, 255, 255, 0\.24\)$/.test(m.whatsapp.border),
        `contour WhatsApp ${m.whatsapp.border}`,
      );
      ok(m.link.line.includes("underline"), "lien secondaire non souligné");
      ok(
        m.link.decoration === "rgba(255, 255, 255, 0.4)",
        `soulignement ${m.link.decoration} au lieu de blanc 40 %`,
      );
      ok(m.link.color === "rgb(255, 255, 255)", `lien secondaire ${m.link.color}`);
      ok(m.spacing.pillToFacts === 16, `pilule → ligne ${m.spacing.pillToFacts}px au lieu de 16px`);
      ok(
        m.spacing.factsToSecondary === 20,
        `ligne → actions ${m.spacing.factsToSecondary}px au lieu de 20px`,
      );
      ok(m.whatsapp.box.h >= 48 && m.link.box.h >= 48, "cible tactile < 48px");
      ok(!m.hScroll, "défilement horizontal");
      ok(m.reds.length === 0, `rouge dans la zone d'action : ${m.reds.join(" | ")}`);
    }

    const clip = await page.evaluate(() => {
      const r = document.querySelector(".hero-slider").getBoundingClientRect();
      return {
        x: Math.max(0, Math.floor(r.x)),
        y: Math.max(0, Math.floor(r.y)),
        width: Math.ceil(r.width),
        height: Math.ceil(Math.min(r.height, window.innerHeight)),
      };
    });
    await page.screenshot({ path: join(OUT, `${tag}.png`), clip });
    console.log(`  capture ${tag}.png`);
    await page.close();
  }
} catch (e) {
  fail.push(`EXCEPTION: ${e?.stack || e}`);
} finally {
  if (browser) await browser.close();
}

console.log("\n=== Mesures ===");
for (const r of rows) {
  if (r.error) {
    console.log(`${r.tag}: ERREUR ${r.error}`);
    continue;
  }
  console.log(
    `${r.tag.padEnd(13)} pilule ${r.pill.w}×${r.pill.h} (${r.pillStyle.bg}, rayon ${r.pillStyle.radius}) · « ${r.line1.text} » ${r.line1.weight} · « ${r.line2.text} » ${r.line2.color}`,
  );
  console.log(
    `${" ".repeat(13)} pastille ${r.disc.box.w}px ${r.disc.color} · ligne « ${r.facts.text} » ${r.facts.color} · 300 ${r.priceDigits.color}`,
  );
  console.log(
    `${" ".repeat(13)} WhatsApp ${r.whatsapp.box.w}px ${r.whatsapp.border} fond ${r.whatsapp.bg} · lien ${r.link.decoration} · écarts ${r.spacing.pillToFacts}/${r.spacing.factsToSecondary} · rouges ${r.reds.length} · hScroll=${r.hScroll}`,
  );
}

console.log(`\n=== Contrôles : ${fail.length ? "ÉCHEC" : "OK"} ===`);
for (const f of fail) console.log(`  ✗ ${f}`);
process.exit(fail.length ? 1 : 0);
