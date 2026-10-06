#!/usr/bin/env node
/**
 * Contraste du héros SUR LE FOND RÉEL COMPOSITÉ.
 *
 *   node scripts/check-hero-contrast.mjs
 *
 * Le voile du héros (.hero-scrim, globals.css) est rejoué ici pixel par
 * pixel sur les JPEG réellement servis (photo + teinte rouge + voiles
 * haut / bas / latéral), puis le contraste de chaque texte du premier
 * écran est calculé sur le PIRE pixel de sa zone (pas sur une moyenne
 * optimiste). Seuils WCAG : 4,5:1 texte normal, 3:1 texte >= 24 px
 * (ou >= 18,66 px gras) et éléments graphiques.
 *
 * Le cadrage (hauteur de boîte + décalage + point de fuite) est celui
 * déclaré dans hero-backdrop.tsx : la zone texte pointée ici est donc
 * exactement celle que voit le visiteur.
 */
import sharp from "sharp";

const INK = [11, 9, 8];
const RED_DEEP = [126, 18, 32];
const IVORY = [247, 242, 234];
const SAND = [201, 166, 107];

const lin = (c) => {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};
const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const ratio = (a, b) => {
  const [hi, lo] = a > b ? [a, b] : [b, a];
  return (hi + 0.05) / (lo + 0.05);
};

/** Interpolation linéaire par morceaux sur des arrêts [pos, alpha]. */
function ramp(stops, t) {
  if (t <= stops[0][0]) return stops[0][1];
  for (let i = 1; i < stops.length; i++) {
    if (t <= stops[i][0]) {
      const [p0, a0] = stops[i - 1];
      const [p1, a1] = stops[i];
      return a0 + ((a1 - a0) * (t - p0)) / (p1 - p0);
    }
  }
  return stops[stops.length - 1][1];
}

const TOP = [
  [0, 0.92],
  [0.24, 0.88],
  [0.4, 0.72],
  [0.5, 0.28],
  [0.58, 0],
];
const BOTTOM = [
  [0, 0.92],
  [0.14, 0.85],
  [0.28, 0.68],
  [0.4, 0.3],
  [0.52, 0],
];
const LATERAL = [
  [0, 0.62],
  [0.5, 0],
];
const TINT = 0.11;

/** Compose le voile sur un pixel photo, dans l'ordre CSS (dernier
    déclaré = peint en premier). */
function composite(px, yFrac, xFrac, desktop, rtl) {
  let [r, g, b] = px;
  const over = (col, a) => {
    r = col[0] * a + r * (1 - a);
    g = col[1] * a + g * (1 - a);
    b = col[2] * a + b * (1 - a);
  };
  over(RED_DEEP, TINT);
  if (desktop) over(INK, ramp(LATERAL, rtl ? 1 - xFrac : xFrac));
  over(INK, ramp(BOTTOM, 1 - yFrac));
  over(INK, ramp(TOP, yFrac));
  return [r, g, b];
}

/** Cadrage déclaré dans hero-backdrop.tsx (boîte image + point de fuite). */
const FRAMES = {
  "01-mobile": { file: "public/hero-bg-01-mobile.jpg", h: 1.3, top: -0.37, fx: 0.75, vw: 390, vh: 844 },
  "02-mobile": { file: "public/hero-bg-02-mobile.jpg", h: 1.18, top: -0.06, fx: 0.5, vw: 390, vh: 844 },
  "01-desktop": { file: "public/hero-bg-01-wide.jpg", h: 1.18, top: -0.22, fx: 0.5, vw: 1440, vh: 900 },
  "02-desktop": { file: "public/hero-bg-02-wide.jpg", h: 1.0, top: 0, fx: 0.62, vw: 1440, vh: 900 },
};

async function loadFrame(key) {
  const f = FRAMES[key];
  const { data, info } = await sharp(f.file).raw().toBuffer({ resolveWithObject: true });
  const boxH = f.h * f.vh;
  const scale = Math.max(f.vw / info.width, boxH / info.height);
  const sw = info.width * scale;
  const sh = info.height * scale;
  const x0 = f.fx * (sw - f.vw);
  const y0 = f.top * f.vh;
  return {
    info,
    data,
    /** pixel photo vu en (x, y) du héros, fractions 0..1 */
    at(xFrac, yFrac) {
      const sx = Math.min(info.width - 1, Math.max(0, Math.round((x0 + xFrac * f.vw) / scale)));
      const sy = Math.min(info.height - 1, Math.max(0, Math.round((y0 + yFrac * f.vh) / scale)));
      const i = (sy * info.width + sx) * info.channels;
      return [data[i], data[i + 1], data[i + 2]];
    },
  };
}

/** Pire luminance de fond d'une zone (rect en fractions du héros). */
function worstBg(frame, zone, desktop, rtl) {
  let worst = -1;
  const steps = 24;
  for (let iy = 0; iy <= steps; iy++) {
    for (let ix = 0; ix <= steps; ix++) {
      const y = zone.y0 + ((zone.y1 - zone.y0) * iy) / steps;
      const x = zone.x0 + ((zone.x1 - zone.x0) * ix) / steps;
      const px = frame.at(x, y);
      const c = composite(px, y, x, desktop, rtl);
      worst = Math.max(worst, lum(c));
    }
  }
  return worst;
}

/** Texte ivory à 88 % posé sur un fond de luminance L. */
const ivory88 = (L) => {
  const t = lum(IVORY);
  // alpha 0.88 : luminance effective = 0.88*t + 0.12*L (approx. sRGB->lin
  // non linéaire, mais conservative car t >> L)
  return 0.88 * t + 0.12 * L;
};

const ZONES = {
  logo: { y0: 0.02, y1: 0.075, x0: 0.05, x1: 0.4, need: 3, label: "logo (blanc, graphique)" },
  eyebrow: { y0: 0.115, y1: 0.145, x0: 0.05, x1: 0.6, need: 4.5, label: "eyebrow sable 12/600" },
  h1: { y0: 0.15, y1: 0.26, x0: 0.05, x1: 0.75, need: 3, label: "H1 ivoire (grand)" },
  sub: { y0: 0.27, y1: 0.365, x0: 0.05, x1: 0.8, need: 4.5, label: "phrase ivory 88 % 16/500" },
  chrome: { y0: 0.385, y1: 0.44, x0: 0.05, x1: 0.5, need: 3, label: "segments/pause (graphique)" },
};

const rows = [];
for (const key of Object.keys(FRAMES)) {
  const desktop = key.includes("desktop");
  const frame = await loadFrame(key);
  for (const [id, z] of Object.entries(ZONES)) {
    const dz = desktop ? { ...z, x0: 0.06, x1: Math.min(z.x1, 0.46) } : z;
    const L = worstBg(frame, dz, desktop, false);
    let text;
    let need = z.need;
    if (id === "eyebrow") text = lum(SAND);
    else if (id === "sub") text = ivory88(L);
    else text = lum(IVORY);
    rows.push({ scene: key, zone: z.label, need, got: ratio(text, L), worstBgL: +L.toFixed(4) });
  }
}
/* Constantes hors photo */
rows.push({ scene: "ui", zone: "blanc sur --red (envoi, 16/700)", need: 4.5, got: ratio(1, lum([217, 31, 42])) });
rows.push({ scene: "ui", zone: "glyph ivoire sur pastille --red", need: 3, got: ratio(lum(IVORY), lum([217, 31, 42])) });
rows.push({ scene: "ui", zone: "encre sur ivoire (CTA principal)", need: 4.5, got: ratio(lum(IVORY), lum([11, 9, 8])) });
rows.push({ scene: "ui", zone: "libellé stepper foreground-soft/ivoire", need: 4.5, got: ratio(lum([78, 75, 83]), lum(IVORY)) });
rows.push({ scene: "ui", zone: "confiance foreground-soft/ivoire", need: 4.5, got: ratio(lum([78, 75, 83]), lum(IVORY)) });

let fail = 0;
for (const r of rows) {
  const ok = r.got >= r.need;
  if (!ok) fail++;
  console.log(
    `${ok ? "PASS" : "FAIL"}  ${r.scene.padEnd(10)} ${r.zone.padEnd(38)} ${r.got.toFixed(2)}:1 (>= ${r.need}:1)`,
  );
}
console.log(fail ? `\n${fail} zone(s) sous le seuil.` : "\nToutes les zones passent sur le fond réel composité.");
process.exit(fail ? 1 : 0);
