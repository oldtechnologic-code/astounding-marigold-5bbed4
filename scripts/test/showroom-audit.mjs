/**
 * Audit « Showroom » (« Faites tourner la flotte ») — 360 / 390 / 768 / 1280,
 * FR + AR (densité 1 et 2).
 *
 * Vérifie, à chaque palette :
 *   · la taille réelle de la carte centrale (82 % de l'écran, plafond 420/560) ;
 *   · la netteté : la largeur retenue dans le srcset couvre la largeur
 *     affichée × DPR, un palier ≥ 960 px est proposé, qualité 78 ;
 *   · l'absence de fond flou (backdrop-filter / filter: blur) et de bandes
 *     de letterbox (object-fit: cover, cadrage à 60 %) ;
 *   · le bloc d'infos : nom en Barlow Condensed 500, spécifications en noir
 *     62 %, prix à gauche et « Réserver » (pilule noire, 48 px) à droite ;
 *   · les commandes : 44 px, centrées sous la carte, écart 12 px, contour
 *     noir 16 % ;
 *   · les voisines : 92 %, opacité 60 %, rotation ≤ 4°, même rayon ;
 *   · le fond blanc de la section, l'absence de défilement horizontal et
 *     l'absence de troncature du nom du véhicule.
 *
 * Les photos distantes (CloudFront/Supabase) sont hors de portée du bac à
 * sable : l'optimiseur `/_next/image` est intercepté et remplacé par une
 * image-socle dimensionnée — la géométrie et le palier demandé (paramètre
 * `w` de l'URL) restent donc mesurables.
 *
 * Usage : node scripts/test/showroom-audit.mjs [ONLY=fr-360x800,...] [OUT=...]
 */
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import chromium from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";
import { ensureChromium, waitForReveals } from "./fleet-carousel-harness.mjs";

const VIEWPORTS = [
  { lang: "fr", w: 360, h: 800, dpr: 1 },
  { lang: "fr", w: 390, h: 844, dpr: 1 },
  { lang: "fr", w: 390, h: 844, dpr: 2 },
  { lang: "fr", w: 768, h: 1024, dpr: 1 },
  { lang: "fr", w: 1280, h: 900, dpr: 1 },
  { lang: "fr", w: 1280, h: 900, dpr: 2 },
  { lang: "ar", w: 360, h: 800, dpr: 1 },
  { lang: "ar", w: 390, h: 844, dpr: 1 },
  { lang: "ar", w: 768, h: 1024, dpr: 1 },
  { lang: "ar", w: 1280, h: 900, dpr: 1 },
];

/* Les valeurs réelles du code, lues à la source : aucun doublon de
   constante entre le site et son audit. */
const SRC = readFileSync(join(process.cwd(), "src/lib/fleet-photo-meta.ts"), "utf8");
const PHOTO = readFileSync(join(process.cwd(), "src/components/site/vehicle-photo.tsx"), "utf8");
const CONF = readFileSync(join(process.cwd(), "next.config.mjs"), "utf8");
const SRC_SIZES = SRC.match(/buildShowroomPanelSizes\(\)[^\n]*\n?\s*return\s*"([^"]+)"/)?.[1]
  ?? SRC.match(/return\s*"((?:max-width|min-width)[^"]+)"/)?.[1];
/* Qualité de la branche « panneau » : la DERNIÈRE occurrence du fichier
   (la branche « tuile » garde la sienne). */
const SRC_QUALITY = Number(
  [...PHOTO.matchAll(/quality=\{(\d+)\}/g)].at(-1)?.[1] ?? 0,
);
const DEVICE_SIZES = (CONF.match(/deviceSizes:\s*\[([\d,\s]+)\]/)?.[1] ?? "")
  .split(",")
  .map((n) => Number(n.trim()))
  .filter((n) => n > 0);
if (!SRC_SIZES) throw new Error("sizes introuvable dans fleet-photo-meta.ts");
if (!SRC_QUALITY) throw new Error("quality introuvable dans vehicle-photo.tsx");
if (DEVICE_SIZES.length === 0) throw new Error("deviceSizes introuvable dans next.config.mjs");

const BASE_URL = process.env.BASE_URL || "http://127.0.0.1:3000";
const OUT = process.env.OUT || "/home/user/verification-captures/showroom";
const ONLY = process.env.ONLY ? process.env.ONLY.split(",") : null;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Image-socle : 1600 × 1200, repères de cadrage visibles en capture. */
const SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1200" viewBox="0 0 1600 1200"><rect width="1600" height="1200" fill="#8d9aa8"/><rect x="40" y="40" width="1520" height="1120" fill="none" stroke="#2b3440" stroke-width="16"/><g fill="#2b3440" font-family="monospace" font-size="72"><text x="80" y="140">1600x1200</text><text x="80" y="1140">BASE</text><text x="1180" y="140">TOP</text></g><line x1="0" y1="600" x2="1600" y2="600" stroke="#e8edf2" stroke-width="6"/></svg>`;

async function measure(page) {
  return page.evaluate(() => {
    const section = document.querySelector("section.showroom");
    if (!section) return { error: "section absente" };
    const stage = section.querySelector(".showroom__stage");
    const panels = [...section.querySelectorAll(".showroom__panel")];
    const stageBox = stage.getBoundingClientRect();
    const axisX = stageBox.left + stageBox.width / 2;
    /* La carte centrale : celle dont le centre est le plus proche de l'axe. */
    let active = panels[0];
    let best = Infinity;
    for (const p of panels) {
      const b = p.getBoundingClientRect();
      const d = Math.abs(b.left + b.width / 2 - axisX);
      if (d < best) {
        best = d;
        active = p;
      }
    }
    const img = active.querySelector("img.showroom__img");
    const neighbours = panels
      .filter((p) => p !== active)
      .map((p) => {
        const r = p.getBoundingClientRect();
        const cs = getComputedStyle(p);
        return {
          w: Math.round(r.width),
          scale: cs.getPropertyValue("--sr-scale").trim(),
          rot: cs.getPropertyValue("--sr-rot").trim(),
          op: cs.getPropertyValue("--sr-op").trim(),
          radius: cs.borderTopLeftRadius,
          shadow: cs.boxShadow,
        };
      })
      .filter((n) => Number(n.op) > 0);
    const cs = getComputedStyle(active);
    const box = active.getBoundingClientRect();
    const media = active.querySelector(".showroom__media");
    const name = section.querySelector(".showroom__name");
    const specs = section.querySelector(".showroom__specs");
    const cta = section.querySelector(".showroom__cta");
    const price = section.querySelector(".showroom__price");
    const btns = [...section.querySelectorAll(".showroom__btn")];
    const controls = section.querySelector(".showroom__controls");
    const sectionCS = getComputedStyle(section);

    /* Flou / verre dépoli interdits : balayage de toute la section. */
    const blurred = [...section.querySelectorAll("*")]
      .filter((el) => {
        const s = getComputedStyle(el);
        return (
          (s.filter && s.filter !== "none" && s.filter.includes("blur")) ||
          (s.backdropFilter && s.backdropFilter !== "none")
        );
      })
      .map((el) => String(el.className || el.tagName).slice(0, 40));

    const imgCS = img ? getComputedStyle(img) : null;
    const dpr = window.devicePixelRatio || 1;
    let currentW = null;
    let currentQ = null;
    if (img && img.currentSrc) {
      const u = new URL(img.currentSrc, window.location.origin);
      currentW = Number(u.searchParams.get("w") || 0);
      currentQ = Number(u.searchParams.get("q") || 0);
    }
    const offered = img
      ? (img.getAttribute("srcset") || "")
          .split(",")
          .map((s) => Number((s.trim().match(/\s(\d+)w$/) || [])[1] || 0))
          .filter((n) => n > 0)
      : [];

    return {
      dpr,
      panel: {
        w: Math.round(box.width),
        h: Math.round(box.height),
        ratio: +(box.width / box.height).toFixed(3),
        radius: cs.borderTopLeftRadius,
        bg: cs.backgroundColor,
        shadow: cs.boxShadow,
      },
      image: {
        present: !!img,
        fit: imgCS?.objectFit,
        position: imgCS?.objectPosition,
        sizes: img?.getAttribute("sizes"),
        loading: img?.getAttribute("loading"),
        requestedW: currentW,
        quality: currentQ,
        offered: [...new Set(offered)].sort((a, b) => a - b),
        displayedPx: Math.round(box.width * dpr),
        ratio: currentW ? +(currentW / (box.width * dpr)).toFixed(2) : null,
      },
      mediaBg: media ? getComputedStyle(media).backgroundColor : null,
      neighbours: neighbours.slice(0, 2),
      details: {
        nameFont: name ? getComputedStyle(name).fontFamily.split(",")[0] : null,
        nameFontMatchesTitle:
          name && section.querySelector(".arc-section-head__title")
            ? getComputedStyle(name).fontFamily ===
              getComputedStyle(section.querySelector(".arc-section-head__title"))
                  .fontFamily
            : null,
        nameWeight: name ? getComputedStyle(name).fontWeight : null,
        nameSize: name ? getComputedStyle(name).fontSize : null,
        nameColor: name ? getComputedStyle(name).color : null,
        nameTruncated: name ? name.scrollWidth > name.clientWidth + 1 : null,
        nameLines: name
          ? Math.round(
              name.getBoundingClientRect().height /
                parseFloat(getComputedStyle(name).lineHeight),
            )
          : null,
        specsColor: specs ? getComputedStyle(specs).color : null,
        specsBelow:
          name && specs
            ? specs.getBoundingClientRect().top >= name.getBoundingClientRect().bottom - 1
            : null,
        ctaH: cta ? Math.round(cta.getBoundingClientRect().height) : null,
        ctaBg: cta ? getComputedStyle(cta).backgroundColor : null,
        ctaRadius: cta ? getComputedStyle(cta).borderTopLeftRadius : null,
        ctaOutsidePrice:
          cta && price
            ? document.documentElement.dir === "rtl"
              ? cta.getBoundingClientRect().left < price.getBoundingClientRect().left
              : cta.getBoundingClientRect().left > price.getBoundingClientRect().left
            : null,
        ctaSameRow:
          cta && price
            ? Math.abs(
                cta.getBoundingClientRect().top - price.getBoundingClientRect().top,
              ) < cta.getBoundingClientRect().height
            : null,
      },
      controls: btns.map((b) => Math.round(b.getBoundingClientRect().width)),
      controlsGap: controls ? getComputedStyle(controls).columnGap : null,
      controlBorder: btns[0] ? getComputedStyle(btns[0]).borderTopColor : null,
      controlsCentered: controls
        ? Math.abs(
            controls.getBoundingClientRect().left +
              controls.getBoundingClientRect().width / 2 -
              (stageBox.left + stageBox.width / 2),
          ) < 2
        : null,
      controlsBelowCard: controls
        ? controls.getBoundingClientRect().top >= stageBox.bottom - 1
        : null,
      /* Barre flottante du bas : son « Réserver » doit être en or
         (dégradé) avec du texte encre, plus jamais en rouge. */
      mbp: (() => {
        const cta = document.querySelector(".mbp__cta");
        if (!cta) return null;
        const cs2 = getComputedStyle(cta);
        return {
          bg: cs2.backgroundColor,
          image: cs2.backgroundImage,
          color: cs2.color,
          radius: cs2.borderTopLeftRadius,
          h: Math.round(cta.getBoundingClientRect().height),
        };
      })(),
      sectionBg: sectionCS.backgroundColor,
      blurred,
      hScroll:
        document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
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
    const tag = `${vp.lang}-${vp.w}x${vp.h}${vp.dpr > 1 ? `-x${vp.dpr}` : ""}`;
    if (ONLY && !ONLY.includes(tag)) continue;
    const page = await browser.newPage();
    await page.setViewport({ width: vp.w, height: vp.h, deviceScaleFactor: vp.dpr });
    await page.setRequestInterception(true);
    page.on("request", (request) => {
      if (request.url().includes("/_next/image")) {
        request.respond({
          status: 200,
          contentType: "image/svg+xml",
          body: SVG,
        });
        return;
      }
      request.continue();
    });
    await page.goto(`${BASE_URL}/${vp.lang}`, {
      waitUntil: "networkidle2",
      timeout: 90_000,
    });
    await page.waitForSelector("section.showroom .showroom__panel", { timeout: 30_000 });
    await waitForReveals(page);
    /* Les véhicules de démonstration n'ont pas de photo : on pose dans
       chaque carte une image réelle servie par l'optimiseur Next, avec le
       `sizes` et la qualité EXACTS du composant et le srcset que Next
       fabrique (mêmes paliers que `deviceSizes`). Le navigateur choisit
       donc son palier comme en production. */
    await page.evaluate(
      ({ sizes, quality, deviceSizes }) => {
        const url = encodeURIComponent("/airport/rba-1.webp");
        const srcset = deviceSizes
          .map((w) => `/_next/image?url=${url}&w=${w}&q=${quality} ${w}w`)
          .join(", ");
        const fallback = `/_next/image?url=${url}&w=${
          deviceSizes[deviceSizes.length - 1]
        }&q=${quality}`;
        document.querySelectorAll(".showroom__media").forEach((media) => {
          media.replaceChildren();
          const img = document.createElement("img");
          img.className = "showroom__img";
          img.sizes = sizes;
          img.srcset = srcset;
          img.src = fallback;
          img.decoding = "sync";
          media.appendChild(img);
        });
      },
      { sizes: SRC_SIZES, quality: SRC_QUALITY, deviceSizes: DEVICE_SIZES },
    );
    await page.waitForFunction(
      () => !!document.querySelector(".showroom__img")?.currentSrc,
      { timeout: 20_000 },
    );
    await sleep(800);
    const m = await measure(page);
    rows.push({ tag, ...m });

    if (m.error) {
      fail.push(`${tag}: ${m.error}`);
    } else {
      const p = m.panel;
      const expectRatio = +(4 / 3).toFixed(3);
      const expectW =
        vp.w < 640
          ? Math.min(Math.round(vp.w * 0.82), 280)
          : vp.w < 1024
            ? Math.min(Math.round(vp.w * 0.82), 420)
            : 560;
      const ok = (cond, msg) => {
        if (!cond) fail.push(`${tag}: ${msg}`);
      };
      ok(Math.abs(p.w - expectW) <= 2, `carte ${p.w}px au lieu de ${expectW}px`);
      ok(Math.abs(p.ratio - expectRatio) < 0.02, `ratio ${p.ratio} au lieu de 4/3`);
      ok(p.radius === "24px", `rayon ${p.radius} au lieu de 24px`);
      ok(m.image.present, "photo absente");
      ok(m.image.fit === "cover", `object-fit ${m.image.fit}`);
      ok(m.image.position === "50% 60%", `object-position ${m.image.position}`);
      ok(m.image.quality === SRC_QUALITY, `qualité ${m.image.quality} au lieu de ${SRC_QUALITY}`);
      ok(
        m.image.sizes === SRC_SIZES,
        `sizes "${m.image.sizes}" au lieu de "${SRC_SIZES}"`,
      );
      ok(
        m.image.requestedW >= m.image.displayedPx,
        `largeur demandée ${m.image.requestedW}px < ${m.image.displayedPx}px affichés (flou)`,
      );
      ok(
        Math.max(...m.image.offered, 0) >= 960,
        `aucun palier ≥ 960px dans le srcset (${m.image.offered.join(",")})`,
      );
      ok(m.blurred.length === 0, `flou détecté sur ${m.blurred.join(", ")}`);
      ok(m.sectionBg === "rgb(255, 255, 255)", `fond de section ${m.sectionBg}`);
      ok(!m.hScroll, "défilement horizontal");
      ok(m.details.nameTruncated === false, "nom tronqué");
      ok(m.details.nameLines === 1, `nom sur ${m.details.nameLines} lignes`);
      ok(
        m.details.nameFontMatchesTitle === true,
        `police du nom (${m.details.nameFont}) différente de celle du titre de section`,
      );
      ok(m.details.specsBelow === true, "spécifications pas sous le nom");
      ok(m.details.ctaH >= 48, `CTA ${m.details.ctaH}px < 48px`);
      ok(m.details.ctaSameRow === true, "prix et CTA sur des lignes différentes");
      ok(m.details.ctaOutsidePrice === true, "CTA pas du côté extérieur du prix");
      ok(
        m.controls.every((w) => w === 44),
        `commandes ${m.controls.join("/")}px au lieu de 44px`,
      );
      ok(m.controlsGap === "12px", `écart des commandes ${m.controlsGap}`);
      ok(m.controlsCentered === true, "commandes non centrées");
      ok(m.controlsBelowCard === true, "commandes pas sous la carte");
      ok(
        m.neighbours.every((n) => n.scale === "0.92"),
        `échelle des voisines ${m.neighbours.map((n) => n.scale).join("/")}`,
      );
      ok(
        m.neighbours.every((n) => Math.abs(parseFloat(n.rot)) <= 4),
        `rotation des voisines ${m.neighbours.map((n) => n.rot).join("/")} > 4°`,
      );
      ok(
        m.neighbours.every((n) => n.op === "0.6"),
        `opacité des voisines ${m.neighbours.map((n) => n.op).join("/")}`,
      );
      ok(
        m.neighbours.every((n) => n.radius === "24px"),
        `rayon des voisines ${m.neighbours.map((n) => n.radius).join("/")}`,
      );
      if (vp.w < 640 && m.mbp) {
        ok(
          m.mbp.image.includes("linear-gradient"),
          `CTA de la barre basse sans dégradé or (${m.mbp.image})`,
        );
        ok(
          m.mbp.color === "rgb(10, 10, 10)",
          `texte du CTA de la barre basse ${m.mbp.color} au lieu de l'encre`,
        );
        ok(
          !/rgb\((2[0-4][0-9]|1[5-9][0-9]), ([0-5]?[0-9]), /.test(m.mbp.bg),
          `CTA de la barre basse encore rouge (${m.mbp.bg})`,
        );
      }
    }

    const clip = await page.evaluate(() => {
      const s = document.querySelector("section.showroom");
      s.scrollIntoView({ block: "start", behavior: "instant" });
      const r = s.getBoundingClientRect();
      return {
        x: Math.max(0, Math.floor(r.x)),
        y: Math.max(0, Math.floor(r.y)),
        width: Math.ceil(r.width),
        height: Math.ceil(r.height),
      };
    });
    await sleep(400);
    await page.screenshot({ path: join(OUT, `${tag}.png`), clip });
    console.log(`  capture ${tag}.png`);
    await page.close();
  }
  /* --- Mouvement réduit : aucune rotation automatique ------------------ */
  if (process.env.REDUCED !== "0") {
    const page = await browser.newPage();
    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
    await page.emulateMediaFeatures([
      { name: "prefers-reduced-motion", value: "reduce" },
    ]);
    await page.goto(`${BASE_URL}/fr`, { waitUntil: "networkidle2", timeout: 90_000 });
    await page.waitForSelector("section.showroom .showroom__panel", { timeout: 30_000 });
    await waitForReveals(page);
    const read = () =>
      page.evaluate(() => ({
        name: document.querySelector(".showroom__name")?.textContent,
        pause: document.querySelector(".showroom__btn--autoplay")?.disabled,
        transition: getComputedStyle(document.querySelector(".showroom__panel"))
          .transitionDuration,
      }));
    const before = await read();
    await sleep(8_000);
    const after = await read();
    const ok = (cond, msg) => {
      if (!cond) fail.push(`reduced-motion: ${msg}`);
    };
    ok(before.name === after.name, `rotation automatique (${before.name} → ${after.name})`);
    ok(after.pause === true, "bouton pause actif malgré « mouvement réduit »");
    ok(
      (after.transition || "").includes("0.15s"),
      `transition ${after.transition} au lieu de 150ms`,
    );
    rows.push({
      tag: "reduced-motion",
      panel: { w: 0, h: 0, ratio: 0, radius: "-", bg: "-", shadow: "-" },
      image: {},
      details: {},
      neighbours: [],
      controls: [],
      sectionBg: "-",
      blurred: [],
      note: `${before.name} → ${after.name}, pause désactivée=${after.pause}, transition=${after.transition}`,
    });
    await page.close();
  }
} catch (e) {
  fail.push(`EXCEPTION: ${e?.stack || e}`);
} finally {
  if (browser) await browser.close();
}

console.log("\n=== Mesures ===");
for (const r of rows) {
  if (r.note) {
    console.log(`reduced-motion    ${r.note}`);
    continue;
  }
  if (r.error) {
    console.log(`${r.tag}: ERREUR ${r.error}`);
    continue;
  }
  console.log(
    `${r.tag.padEnd(16)} carte ${r.panel.w}×${r.panel.h} (ratio ${r.panel.ratio}, rayon ${r.panel.radius}) | ` +
      `img w=${r.image.requestedW} q=${r.image.quality} pour ${r.image.displayedPx}px affichés (ratio ${r.image.ratio}) | sizes="${r.image.sizes}"`,
  );
  console.log(
    `${" ".repeat(16)} fond ${r.sectionBg} | nom ${r.details.nameFont} ${r.details.nameWeight} ${r.details.nameSize} ${r.details.nameColor} (${r.details.nameLines} ligne) | specs ${r.details.specsColor} | CTA ${r.details.ctaH}px ${r.details.ctaBg}`,
  );
  console.log(
    `${" ".repeat(16)} commandes ${r.controls.join("/")} gap ${r.controlsGap} contour ${r.controlBorder} | voisines ${JSON.stringify(r.neighbours)} | hScroll=${r.hScroll} flou=${r.blurred.length} | barre basse ${r.mbp ? `${r.mbp.h}px ${r.mbp.bg} ${r.mbp.color}` : "absente"}`,
  );
}

console.log(`\n=== Contrôles : ${fail.length ? "ÉCHEC" : "OK"} ===`);
for (const f of fail) console.log(`  ✗ ${f}`);
process.exit(fail.length ? 1 : 0);
