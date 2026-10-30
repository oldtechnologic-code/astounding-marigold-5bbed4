#!/usr/bin/env node
/**
 * Vérification WCAG 2.1 du système de couleurs Ahmed Red Cars.
 *
 *   node scripts/check-contrast.mjs
 *
 * Le script ne lit PAS le CSS : il porte la même table de tokens que
 * `src/app/globals.css` (@theme) et vérifie chaque couple texte/fond
 * réellement utilisé sur le site. C'est l'outil qui a servi à choisir le
 * rouge bordeaux et le fond unique — à relancer après toute modification
 * de la palette.
 *
 * Seuils : 4,5:1 texte normal, 3:1 texte « large » (>= 24px, ou >= 18,66px
 * en gras) et éléments d'interface.
 */

const TOKENS = {
  // Marque — système de tokens unique (globals.css `:root`)
  "brand-fill": "#D92332",
  "brand-fill-hover": "#BB1E2B",
  "brand-fill-active": "#9A1923",
  "brand-on-fill": "#FFFFFF",
  "brand-text-on-dark": "#B7A17D",
  "brand-text-on-light": "#B01C28",
  "brand-deep": "#9A1923",
  "brand-soft": "rgba(217,35,50,.14)",
  "brand-ring-light": "#D92332",
  "brand-ring-dark": "#B7A17D",

  // Alias sémantiques alignés sur globals.css
  red: "#D92332",
  "red-deep": "#B01C28",
  "red-lift": "#B7A17D",
  "red-photo": "#D92332",
  "red-true": "#D92332",
  "red-soft": "rgba(217,35,50,.14)",
  brand: "#D92332",
  "brand-night": "#B7A17D",
  "brand-red": "#D92332",
  "brand-red-soft": "rgba(217,35,50,.14)",
  "brand-red-strong": "#B01C28",

  "white-60": "#9d9d9d", // blanc 60 % composé sur encre (#17191B)
  // Pastille « Disponible dès aujourd'hui » : vert hsl(142 70% 28%) sur
  // hsl(142 60% 40% / 0.12) composé sur la carte blanche (#FFFFFF).
  "vdm-ok-text": "#15793a",
  "vdm-ok-bg": "rgba(41,163,86,.12)",
  // Badge d'avis du héros : --surface-dark (charcoal) composé à 77.25 %
  // sur le pixel le plus clair possible de la photo (blanc pur) — pire cas.
  "review-badge-worst": "#515456",
  "review-muted": "rgba(255,255,255,.78)",
  "review-scale": "rgba(255,255,255,.72)",
  "dark-chip": "#1d1d1d",
  // Slide 1 Hero SUV rouge — voile haut sombre teinté par la carrosserie
  "hero-red-suv-scrim": "#1C080A",
  "hero-pill-dark": "#0A0A0C",
  "email-dark-bg": "#0D0D11",

  // Fonds clairs — un seul registre
  background: "#ffffff",
  surface: "#ffffff",
  "surface-muted": "#f5f5f5",
  "warm-white": "#fafafa",

  // Surface « warm » (globals.css : --surface-warm / --surface-warm-border).
  // Variante A — neutre : 0 0% 96% / 0 0% 90%
  "surface-warm-neutral": "#f5f5f5",
  "surface-warm-border-neutral": "#e6e6e6",
  // Variante B — crème : 40 20% 96% / 40 15% 89%
  "surface-warm-cream": "#f7f5f3",
  "surface-warm-border-cream": "#e7e4df",
  stage: "#efefef", // fond showroom + widget de réservation (booking-onboarding.css)

  // Fonds d'encre — en-tête et bannière uniquement
  ink: "#17191B",
  "ink-hover": "#262626", // survol des boutons d'encre (globals.css)
  "white-hover": "#ececec", // survol de la variante blanche (hero, barre du bas)
  graphite: "#17191B",
  charcoal: "#1E2124",

  // Texte — tokens centralisés des titres & sous-titres (globals.css `:root`) :
  "title-on-light": "#17191B",
  "text-muted-on-light": "rgba(23,25,27,.62)",
  "title-on-dark": "#fff",
  "text-muted-on-dark": "rgba(255,255,255,.70)",
  "text-strong": "#17191B",
  "text-body": "#404040",
  "text-strong-on-dark": "#fff",
  "text-body-on-dark": "#e5e5e5",
  foreground: "#171717",
  "foreground-soft": "rgba(23,25,27,.62)",
  "foreground-faint": "rgba(23,25,27,.62)",
  ivory: "#fafafa",
  "on-night-soft": "rgba(255,255,255,.70)",
  "on-night-faint": "rgba(255,255,255,.70)",
  border: "#e5e5e5",
  "border-strong": "#cbd5e1",

  // États (danger séparé en teinte + valeur du rouge de marque)
  ok: "#1f7449",
  "ok-bg": "#e8f2ec",
  amber: "#8a6012",
  "amber-bg": "#f7efdd",
  danger: "#9A2E00",
  "danger-bg": "#FEF4EE",
  info: "#33556b",
  "info-bg": "#ebf1f5",
  violet: "#54508a",
  "violet-bg": "#efeff6",
  white: "#ffffff",
  // Tuiles photographiques du carrousel « Notre sélection » (fleet-focus.css) :
  "tile-scrim": "rgba(16,16,20,.62)",
  "tile-scrim-foot": "rgba(16,16,20,.70)",
  "tile-text-soft": "rgba(255,255,255,.92)",

  "accent-lime": "#D4FF00",
  "step-idle-edge": "#cccccc",

  // Système de boutons unifié (buttons.css `:root`)
  "btn-dark-bg": "#17191B",
  "btn-dark-bg-hover": "#292C2F",
  "btn-dark-text": "#ffffff",
  "step-duration-ink": "#505050",
  "chip-bg": "#F0F0F0",
  "chip-ink": "#4F4F4F",
  "chip-active-bg": "#17191B",
  "chip-active-ink": "#ffffff",
};

/** paires [texte, fond, seuil, usage] */
const PAIRS = [
  // Jetons de marque --brand-* (theme-red)
  ["brand-on-fill", "brand-fill", 4.5, "CTA primaire : texte/icône blanc (#FFFFFF) sur --brand-fill (#D92332)"],
  ["brand-on-fill", "brand-fill-hover", 4.5, "CTA primaire survol : blanc (#FFFFFF) sur --brand-fill-hover (#BB1E2B)"],
  ["brand-on-fill", "brand-fill-active", 4.5, "CTA primaire actif : blanc (#FFFFFF) sur --brand-fill-active (#9A1923)"],
  ["brand-fill", "background", 3, "composant UI --brand-fill (#D92332) sur carte blanche (#FFFFFF)"],
  ["brand-fill", "surface-muted", 3, "composant UI --brand-fill (#D92332) sur surface claire (#F5F5F5)"],
  ["brand-fill", "ink", 3, "pilule / barre de progression --brand-fill (#D92332) sur encre (#17191B)"],
  ["brand-fill", "charcoal", 3, "pilule / puce --brand-fill (#D92332) sur carte sombre (#1A1A1F)"],
  ["brand-text-on-dark", "ink", 4.5, "texte/icône --brand-text-on-dark (#B7A17D) sur encre (#17191B)"],
  ["brand-text-on-dark", "graphite", 4.5, "texte/icône --brand-text-on-dark (#B7A17D) sur graphite (#17191B)"],
  ["brand-text-on-dark", "charcoal", 4.5, "texte/icône --brand-text-on-dark (#B7A17D) sur carte sombre (#1A1A1F)"],
  ["brand-text-on-dark", "hero-pill-dark", 4.5, "prix « 300 » Hero (#B7A17D) sur pastille sombre (#0A0A0C)"],
  ["brand-text-on-dark", "hero-red-suv-scrim", 4.5, "mot accentué Hero Slide 1 SUV rouge (#B7A17D) sur voile sombre (#1C080A)"],
  ["brand-text-on-dark", "email-dark-bg", 4.5, "texte rouge email transactionnel (#B7A17D) sur fond sombre (#0D0D11)"],
  ["brand-text-on-light", "background", 4.5, "liens / icônes / chiffres --brand-text-on-light (#B01C28) sur blanc (#FFFFFF)"],
  ["brand-text-on-light", "surface-muted", 4.5, "petit texte --brand-text-on-light (#B01C28) sur gris clair (#F5F5F5)"],
  ["brand-text-on-light", "surface-warm-neutral", 4.5, "texte --brand-text-on-light (#B01C28) sur warm neutre"],
  ["brand-text-on-light", "surface-warm-cream", 4.5, "texte --brand-text-on-light (#B01C28) sur warm crème"],
  ["brand-text-on-light", "brand-soft", 4.5, "texte --brand-text-on-light (#B01C28) sur fond teinté --brand-soft"],
  ["brand-deep", "background", 4.5, "texte appuyé --brand-deep (#9A1923) sur blanc (#FFFFFF)"],
  ["brand-deep", "brand-soft", 4.5, "badge accent : --brand-deep (#9A1923) sur --brand-soft"],
  ["brand-ring-light", "background", 3, "contour de focus --brand-ring sur fond clair"],
  ["brand-ring-dark", "ink", 3, "contour de focus --brand-ring sur fond sombre"],

  // Jetons de cohérence — texte fort / courant (clair et sombre)
  ["text-strong", "background", 4.5, "titres de section (--text-strong) sur blanc"],
  ["text-strong", "surface-muted", 4.5, "titres sur pastille grise"],
  ["text-body", "background", 4.5, "texte courant (--text-body) sur blanc"],
  ["text-body", "surface-muted", 4.5, "texte courant sur pastille grise"],
  ["text-strong-on-dark", "ink", 4.5, "titres blancs sur encre"],
  ["text-body-on-dark", "ink", 4.5, "courant #e5e5e5 sur encre"],
  ["text-body-on-dark", "charcoal", 4.5, "courant #e5e5e5 sur carte d'encre"],

  // Encre sur clair
  ["foreground", "background", 4.5, "texte principal sur fond de page"],
  ["foreground-soft", "background", 4.5, "texte secondaire sur fond de page"],
  ["foreground-faint", "background", 4.5, "mentions / libellés sur fond de page"],
  ["foreground-soft", "surface-muted", 4.5, "texte secondaire sur pastille"],
  ["foreground-faint", "surface-muted", 4.5, "mention sur pastille"],
  ["foreground", "warm-white", 4.5, "texte sur encart gris"],

  // Surface « warm »
  ["text-muted-on-light", "surface-warm-neutral", 4.5, "texte secondaire (text-muted) sur warm neutre"],
  ["text-muted-on-light", "surface-warm-cream", 4.5, "texte secondaire (text-muted) sur warm crème"],
  ["foreground-soft", "surface-warm-neutral", 4.5, "sous-titre sur warm neutre"],
  ["foreground-soft", "surface-warm-cream", 4.5, "sous-titre sur warm crème"],
  ["foreground", "surface-warm-neutral", 4.5, "texte courant sur warm neutre"],
  ["foreground", "surface-warm-cream", 4.5, "texte courant sur warm crème"],
  ["text-strong", "surface-warm-neutral", 4.5, "titre sur warm neutre"],
  ["text-strong", "surface-warm-cream", 4.5, "titre sur warm crème"],
  ["brand-red-strong", "surface-warm-neutral", 4.5, "petit texte rouge sur warm neutre"],
  ["brand-red-strong", "surface-warm-cream", 4.5, "petit texte rouge sur warm crème"],
  ["foreground-soft", "stage", 4.5, "texte secondaire sur fond showroom / widget (#efefef)"],

  // Ivoire sur encre
  ["ivory", "ink", 4.5, "texte sur en-tête / bannière"],
  ["on-night-soft", "ink", 4.5, "texte secondaire sur encre"],
  ["on-night-faint", "ink", 4.5, "mention sur encre"],
  ["ivory", "charcoal", 4.5, "texte sur carte sombre"],
  ["on-night-soft", "charcoal", 4.5, "texte secondaire sur carte sombre"],
  ["on-night-faint", "charcoal", 4.5, "mention sur carte sombre"],
  ["on-night-soft", "graphite", 4.5, "texte secondaire sur graphite (cartes Process, monogramme)"],
  ["white", "ink", 4.5, "blanc sur encre"],

  // Tuiles du carrousel « Notre sélection »
  ["white", "tile-scrim", 4.5, "nom / prix de la tuile — blanc sur voile 62 %"],
  ["white", "tile-scrim-foot", 4.5, "nom / prix de la tuile — blanc sur voile 70 %"],
  ["tile-text-soft", "tile-scrim", 4.5, "catégorie / caractéristiques — blanc 92 % sur voile 62 %"],

  // États & pastilles d'état
  ["ok", "background", 4.5, "statut disponible"],
  ["amber", "background", 4.5, "caution / avertissement"],
  ["danger", "background", 4.5, "erreur de saisie (--danger #9A2E00 distinct du rouge de marque)"],
  ["ok", "ok-bg", 4.5, "badge disponible"],
  ["amber", "amber-bg", 4.5, "encart caution"],
  ["danger", "danger-bg", 4.5, "encart erreur (--danger sur --danger-bg)"],
  ["info", "info-bg", 4.5, "badge info / en location"],
  ["violet", "violet-bg", 4.5, "badge réservé"],
  ["text-muted-on-dark", "ink", 4.5, "libellé de preuve sociale — blanc 70 % sur l'encre"],

  // Stepper réservation
  ["brand-on-fill", "brand-fill", 4.5, "stepper : numéro/coche blanc sur pastille active/terminée --brand-fill"],
  ["brand-fill", "background", 3, "stepper : filet des étapes parcourues (--brand-fill) sur bandeau blanc"],
  ["ink", "background", 4.5, "stepper : libellé de l'étape active (encre, gras) sur blanc"],
  ["text-muted-on-light", "background", 4.5, "stepper : numéro / libellé des étapes à venir sur blanc"],
  ["on-night-soft", "ink", 4.5, "stepper (fond sombre) : numéro / libellé des étapes à venir sur encre"],

  // Boutons secondaires & tertiaires
  ["btn-dark-text", "btn-dark-bg", 4.5, "bouton secondaire sur blanc & sur noir — #fff sur #17191B"],
  ["btn-dark-text", "btn-dark-bg-hover", 4.5, "bouton secondaire hover — #fff sur #1E1E1E"],
  ["text-strong", "background", 4.5, "bouton secondaire / lien — texte encre sur blanc"],
  ["text-strong", "surface-muted", 4.5, "bouton secondaire au survol — encre sur #f5f5f5"],
  ["white", "ink", 4.5, "barre du bas — « Appeler » / « WhatsApp » (blanc sur encre)"],
  ["on-night-soft", "ink", 4.5, "barre du bas — prix / libellés secondaires sur encre"],

  // Pastilles de caractéristiques & avis
  ["step-duration-ink", "surface-muted", 4.5, "pastille de durée — noir 70 % sur gris clair"],
  ["chip-ink", "chip-bg", 4.5, "pastille de caractéristique au repos — encre 70 % sur #F0F0F0"],
  ["chip-active-ink", "chip-active-bg", 4.5, "pastille de caractéristique retenue — blanc sur encre"],
  ["white-60", "ink", 4.5, "légende de l'indicateur d'étape — blanc composé 8 % sur encre"],
  ["white", "dark-chip", 4.5, "pastille non retenue de la section sombre — blanc sur blanc 8 %"],
  ["vdm-ok-text", "vdm-ok-bg", 4.5, "pastille « disponible » de la Voiture du mois"],
  ["white", "charcoal", 4.5, "sélecteur segmenté Voiture du mois (actif) — texte clair sur --surface-dark"],
  ["foreground", "white", 4.5, "sélecteur segmenté Voiture du mois (inactif) — texte foncé sur fond blanc"],
  ["white", "review-badge-worst", 4.5, "badge d'avis du héros — nom et note blancs sur fond translucide"],
  ["review-muted", "review-badge-worst", 4.5, "badge d'avis du héros — volume d'avis (blanc 78 %)"],
  ["review-scale", "review-badge-worst", 4.5, "badge d'avis du héros — barème « /5 » (blanc 72 %)"],
];

function channel(v) {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function parseColor(value, bgRgb = [255, 255, 255]) {
  const m = value.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/i);
  if (m) {
    const [r, g, b, a = 1] = [Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4] ?? 1)];
    return [
      r * a + bgRgb[0] * (1 - a),
      g * a + bgRgb[1] * (1 - a),
      b * a + bgRgb[2] * (1 - a),
    ];
  }
  const h = value.replace("#", "");
  const n = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  return [
    parseInt(n.slice(0, 2), 16),
    parseInt(n.slice(2, 4), 16),
    parseInt(n.slice(4, 6), 16),
  ];
}

function luminanceRgb([r, g, b]) {
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function ratio(a, b) {
  const bgRgb = parseColor(b);
  const fgRgb = parseColor(a, bgRgb);
  const la = luminanceRgb(fgRgb);
  const lb = luminanceRgb(bgRgb);
  const [hi, lo] = la > lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

let failures = 0;
const rows = [];
for (const [fg, bg, min, usage] of PAIRS) {
  const r = ratio(TOKENS[fg], TOKENS[bg]);
  const pass = r >= min;
  if (!pass) failures += 1;
  rows.push(
    `${pass ? "OK  " : "FAIL"}  ${r.toFixed(2).padStart(6)}:1  (min ${min})  ` +
      `${TOKENS[fg]} sur ${TOKENS[bg]}  ${fg}/${bg} — ${usage}`,
  );
}

console.log(rows.join("\n"));
console.log(`\n${PAIRS.length - failures}/${PAIRS.length} paires conformes WCAG AA.`);
process.exit(failures === 0 ? 0 : 1);
