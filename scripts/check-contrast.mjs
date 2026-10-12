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
  // Marque — rouge bordeaux satiné (rôles)
  red: "#801222",
  "red-deep": "#5e0c18",
  "red-lift": "#f0a3ad",
  "red-photo": "#ef4555",
  "red-true": "#801222",
  "red-soft": "#f6eaec",

  // Signature fine (touches ponctuelles) — alias de `red` / `red-photo`,
  // repris ici à la valeur exacte de `globals.css` (#8B1224) pour vérifier
  // les usages ajoutés : filet d'en-tête, mot « Red », prix d'appel,
  // pastille active du carrousel, anneau de focus des boutons noirs.
  brand: "#8B1224",
  "brand-night": "#ef4555",

  // Or champagne — décor (gold) et les deux seules valeurs qui écrivent
  gold: "#c9a44c",
  "gold-deep": "#7a5e1e",
  "gold-lift": "#e7cf9e",
  "gold-soft": "#f7f1e0",

  // Fonds clairs — un seul registre
  background: "#ffffff",
  surface: "#ffffff",
  "surface-muted": "#f4f4f5",
  "warm-white": "#fafafa",

  // Fonds d'encre — en-tête et bannière uniquement
  ink: "#08080a",
  graphite: "#101014",
  charcoal: "#1a1a1f",

  // Encre des BOUTONS — valeur exacte de `--color-ink` / `--color-ink-hover`
  // et de `--btn-solid` / `--btn-solid-hover` dans `globals.css` (#0A0A0A,
  // #262626). Volontairement distincts de `ink` ci-dessus (#08080a), qui est
  // le noir littéral des surfaces d'en-tête : la géométrie des boutons ne
  // doit jamais être vérifiée contre une valeur approchée.
  "ink-solid": "#0A0A0A",
  "ink-solid-hover": "#262626",

  // Texte
  foreground: "#16151a",
  "foreground-soft": "#4e4b53",
  "foreground-faint": "#625e68",
  ivory: "#fafafa",
  "on-night-soft": "#bfbdb9",
  "on-night-faint": "#a5a29e",
  border: "#e4e4e7",
  "border-strong": "#d4d4d8",

  // États
  ok: "#1f7449",
  "ok-bg": "#e8f2ec",
  amber: "#8a6012",
  "amber-bg": "#f7efdd",
  danger: "#b3121f",
  "danger-bg": "#f7e9e7",
  info: "#33556b",
  "info-bg": "#ebf1f5",
  violet: "#54508a",
  "violet-bg": "#efeff6",
  white: "#ffffff",
};

/** paires [texte, fond, seuil, usage] */
const PAIRS = [
  // Accent bordeaux
  ["white", "red", 4.5, "bouton CTA : blanc sur bordeaux"],
  ["red", "background", 4.5, "lien / total TTC : bordeaux sur blanc"],
  ["red", "surface-muted", 4.5, "lien : bordeaux sur gris très clair"],
  ["red", "red-soft", 4.5, "texte accent sur teinte bordeaux"],
  ["red-deep", "background", 4.5, "survol de lien / eyebrow : bordeaux profond sur blanc"],
  ["red-lift", "ink", 4.5, "accent levé sur encre (sections sombres)"],
  ["red-lift", "charcoal", 4.5, "accent levé sur carte d'encre"],
  // La signature de marque sur photographie / encre : le rouge du thème
  // monté en clarté. Même teinte que `red` (20,2° contre 20,3° en OKLCH),
  // ce que `red-lift` ne fait PAS (10,8° — il vire au rose).
  ["red-photo", "ink", 4.5, "signature Ahmed Red Cars sur photo / encre"],
  ["red-photo", "charcoal", 4.5, "signature Ahmed Red Cars sur carton d'encre"],

  // Touches de signature fine (réintroduction du rouge, sans surface)
  ["brand", "background", 4.5, "mot « Red » / prix d'appel « 300 MAD » : texte sur blanc"],
  ["brand", "surface-muted", 3, "pastille active du carrousel flotte sur fond clair"],
  ["brand-night", "ink", 3, "filet de marque sous l'en-tête (élément d'interface) sur encre"],
  ["brand-night", "charcoal", 3, "eyebrow nuit (bannière « La flotte ») sur carte d'encre"],
  // L'anneau de focus des boutons noirs (`--color-brand`) se lit sur la
  // page claire qui les entoure : même paire que le prix d'appel ci-dessus.

  // Encre sur clair
  ["foreground", "background", 4.5, "texte principal sur fond de page"],
  ["foreground-soft", "background", 4.5, "texte secondaire sur fond de page"],
  ["foreground-faint", "background", 4.5, "mentions / libellés sur fond de page"],
  ["foreground-soft", "surface-muted", 4.5, "texte secondaire sur pastille"],
  ["foreground-faint", "surface-muted", 4.5, "mention sur pastille"],
  ["foreground", "warm-white", 4.5, "texte sur encart gris"],

  // Ivoire sur encre
  ["ivory", "ink", 4.5, "texte sur en-tête / bannière"],
  ["on-night-soft", "ink", 4.5, "texte secondaire sur encre"],
  ["on-night-faint", "ink", 4.5, "mention sur encre"],
  ["ivory", "charcoal", 4.5, "texte sur carte sombre"],
  ["on-night-soft", "charcoal", 4.5, "texte secondaire sur carte sombre"],
  ["on-night-faint", "charcoal", 4.5, "mention sur carte sombre"],
  ["white", "ink", 4.5, "blanc sur encre"],

  // Hiérarchie des boutons — plein (action principale) / contour (secondaire).
  // Quatre paires, une par état réellement rendu par `src/app/buttons.css` :
  //   · plein   : blanc sur #0A0A0A, survol blanc sur #262626 ;
  //   · contour : texte et bordure #0A0A0A sur blanc — la bordure porte
  //     l'identification du composant (WCAG 1.4.11), elle est donc testée
  //     au seuil d'interface de 3:1, pas à celui du texte.
  ["white", "ink-solid", 4.5, "bouton principal plein : blanc sur encre #0A0A0A"],
  ["white", "ink-solid-hover", 4.5, "survol du bouton plein : blanc sur #262626"],
  ["ink-solid", "background", 4.5, "bouton secondaire contour : texte encre sur blanc"],
  ["ink-solid", "background", 3, "bouton secondaire contour : bordure encre sur blanc (1.4.11)"],

  // États
  ["ok", "background", 4.5, "statut disponible"],
  ["amber", "background", 4.5, "caution / avertissement"],
  ["danger", "background", 4.5, "erreur de saisie"],
  ["white", "red-deep", 4.5, "bouton au survol"],

  // Pastilles d'état (texte sur sa propre teinte de fond)
  ["ok", "ok-bg", 4.5, "badge disponible"],
  ["amber", "amber-bg", 4.5, "encart caution"],
  ["danger", "danger-bg", 4.5, "encart erreur"],
  ["info", "info-bg", 4.5, "badge info / en location"],
  ["violet", "violet-bg", 4.5, "badge réservé"],
  ["red-deep", "red-soft", 4.5, "badge accent"],

  // Or champagne — les deux seules valeurs d'or autorisées à porter du texte
  ["gold-deep", "background", 4.5, "texte/étiquette or sur blanc"],
  ["gold-deep", "gold-soft", 4.5, "texte or sur encart champagne"],
  ["gold-lift", "ink", 4.5, "accent or sur encre"],
  ["gold-lift", "charcoal", 4.5, "accent or sur carte d'encre"],

  // `gold` pur (#C9A44C, 2,36:1 sur blanc) n'est JAMAIS testé ici : il ne
  // porte ni texte ni état. Il n'apparaît que comme liseré de SURVOL, en
  // complément d'une bordure neutre qui, elle, identifie déjà le composant
  // (WCAG 1.4.11 ne s'applique donc pas). Toute information écrite en or
  // doit passer par `gold-deep` ou `gold-lift`.
];

function channel(v) {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function luminance(hex) {
  const h = hex.replace("#", "");
  const n = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const r = parseInt(n.slice(0, 2), 16);
  const g = parseInt(n.slice(2, 4), 16);
  const b = parseInt(n.slice(4, 6), 16);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function ratio(a, b) {
  const la = luminance(a);
  const lb = luminance(b);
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
