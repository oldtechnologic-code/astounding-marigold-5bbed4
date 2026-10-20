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
  red: "#8B1224",
  "red-deep": "#5e0c18",
  "red-lift": "#f0a3ad",
  "red-photo": "#ef4555",
  "red-true": "#8B1224",
  "red-soft": "#f6eaec",

  // Signature fine (touches ponctuelles) — alias de `red` / `red-photo`,
  // repris ici à la valeur exacte de `globals.css` (#8B1224) pour vérifier
  // les usages ajoutés : filet d'en-tête, mot « Red », prix d'appel,
  // pastille active du carrousel, anneau de focus des boutons noirs.
  brand: "#8B1224",
  "brand-night": "#ef4555",

  // Jetons de marque de l'audit de cohérence (globals.css `:root`) :
  // --brand-red (le bordeaux de la charte, valeur de référence) et
  // --gold (l'or champagne, décor — jamais du texte sur blanc).
  "brand-red": "#8B1224",
  gold: "#C9A44C",

  // Or champagne — décor (gold) et les deux seules valeurs qui écrivent
  "gold-deep": "#7a5e1e",
  "gold-lift": "#e7cf9e",
  "gold-soft": "#f7f1e0",

  // Fonds clairs — un seul registre
  background: "#ffffff",
  surface: "#ffffff",
  "surface-muted": "#f5f5f5",
  "warm-white": "#fafafa",
  stage: "#efefef", // fond showroom + widget de réservation (booking-onboarding.css)

  // Fonds d'encre — en-tête et bannière uniquement
  ink: "#0A0A0A",
  "ink-hover": "#262626", // survol des boutons d'encre (globals.css)
  "white-hover": "#ececec", // survol de la variante blanche (hero, barre du bas)
  graphite: "#101014",
  charcoal: "#1a1a1f",

  // Texte — registres de l'audit de cohérence (globals.css `:root`) :
  // clair → strong #0A0A0A / body #404040 / muted #646462 ;
  // sombre → #ffffff / #e5e5e5 / #969696.
  "text-strong": "#0A0A0A",
  "text-body": "#404040",
  "text-strong-on-dark": "#ffffff",
  "text-body-on-dark": "#e5e5e5",
  foreground: "#171717",
  "foreground-soft": "#646462", // = --text-muted-on-light (globals.css)
  "text-muted-on-light": "#646462", // nom du jeton : gris secondaire sur fond clair
  "foreground-faint": "#646462", // = --text-muted-on-light
  ivory: "#fafafa",
  "on-night-soft": "#969696", // = --text-muted-on-dark
  "on-night-faint": "#969696", // = --text-muted-on-dark
  border: "#e5e5e5",
  "border-strong": "#cbd5e1",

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

  // Lime de l'indicateur d'étapes (globals.css `:root`) — réservé aux
  // pastilles « Lieux / Dates / Vos infos » de la page de réservation.
  // `accent-lime-edge` est le contour rgba(0,0,0,0.85) POSÉ sur le blanc
  // du bandeau sticky (38/255 = #262626) : c'est cette valeur réelle qui
  // dessine le cercle. `accent-lime-line` est le filet des pas parcourus,
  // color-mix(lime 52 %, encre 48 %) = #738905.
  "accent-lime": "#D4FF00",
  "accent-lime-ink": "#0a0a0a",
  "accent-lime-edge": "#262626",
  "accent-lime-line": "#738905",
  "step-idle-edge": "#cccccc", // rgba(0,0,0,0.2) posé sur blanc — décoratif, non testé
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

  // Jetons de cohérence — texte fort / courant (clair et sombre)
  ["text-strong", "background", 4.5, "titres de section (--text-strong) sur blanc"],
  ["text-strong", "surface-muted", 4.5, "titres sur pastille grise"],
  ["text-body", "background", 4.5, "texte courant (--text-body) sur blanc"],
  ["text-body", "surface-muted", 4.5, "texte courant sur pastille grise"],
  ["text-strong-on-dark", "ink", 4.5, "titres blancs sur encre"],
  ["text-body-on-dark", "ink", 4.5, "courant #e5e5e5 sur encre"],
  ["text-body-on-dark", "charcoal", 4.5, "courant #e5e5e5 sur carte d'encre"],
  ["brand-red", "background", 4.5, "rouge de marque (--brand-red) sur blanc"],
  ["gold", "ink", 3, "or champagne (--gold) sur encre — élément d'interface"],

  // Encre sur clair
  ["foreground", "background", 4.5, "texte principal sur fond de page"],
  ["foreground-soft", "background", 4.5, "texte secondaire sur fond de page"],
  ["foreground-faint", "background", 4.5, "mentions / libellés sur fond de page"],
  ["foreground-soft", "surface-muted", 4.5, "texte secondaire sur pastille"],
  ["foreground-faint", "surface-muted", 4.5, "mention sur pastille"],
  ["foreground", "warm-white", 4.5, "texte sur encart gris"],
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

  // ------------------------------------------------------------------
  // Indicateur d'étapes de la page de réservation — pastilles lime
  // (`--accent-lime` et dérivés, globals.css). Le lime PUR (#D4FF00) sur
  // le blanc du bandeau sticky ne fait que 1,16:1 : il n'est donc jamais
  // testé comme couleur autonome et ne porte aucun texte. Ce qui identifie
  // la pastille au sens de WCAG 1.4.11, c'est son contour d'encre de 1 px
  // (`--accent-lime-edge`), et le filet des pas parcourus passe par la
  // nuance assombrie `--accent-lime-line` (le lime pur à 1 px serait
  // invisible). Le gris de la bordure des pas à venir
  // (`--step-idle-edge`, rgba(0,0,0,0.2)) est décoratif : la pastille est
  // déjà identifiée par son numéro et son libellé gris, testés ci-dessous.
  ["accent-lime-ink", "accent-lime", 4.5, "stepper : numéro / coche noire sur pastille lime"],
  ["accent-lime-edge", "background", 3, "stepper : contour 1 px de la pastille lime sur bandeau blanc"],
  ["accent-lime-line", "background", 3, "stepper : filet des étapes parcourues sur bandeau blanc"],
  ["ink", "background", 4.5, "stepper : libellé de l'étape active (encre, gras) sur blanc"],
  ["text-muted-on-light", "background", 4.5, "stepper : numéro / libellé des étapes à venir sur blanc"],

  // ------------------------------------------------------------------
  // Boutons (lot B) — variante PRINCIPALE : encre pleine + texte blanc,
  // et son inverse sur fond sombre (barre du bas, hero) : fond blanc,
  // texte encre. Les deux états de survol sont vérifiés aussi.
  ["white", "ink", 4.5, "bouton principal — texte blanc sur #0A0A0A"],
  ["white", "ink-hover", 4.5, "bouton principal au survol — blanc sur #262626"],
  ["ink", "white", 4.5, "bouton principal sur fond sombre — encre sur blanc"],
  ["ink", "white-hover", 4.5, "bouton principal sur fond sombre au survol — encre sur #ececec"],

  // Variante SECONDAIRE : pilule blanche, texte encre, filet navy 14 %
  // (décoratif, non testé au seuil 3:1 : c'est l'ombre + le texte qui
  // portent le bouton). Le survol reste sur un gris très clair.
  ["text-strong", "background", 4.5, "bouton secondaire — texte encre sur pilule blanche"],
  ["text-strong", "surface-muted", 4.5, "bouton secondaire au survol — encre sur #f5f5f5"],

  // Variante LIEN (sans fond) : encre sur blanc.
  ["text-strong", "background", 4.5, "bouton lien — texte encre sur page blanche"],

  // BARRE FIXE DU BAS (mobile-booking-bar) : pilule sombre + CTA blanc.
  ["white", "ink", 4.5, "barre du bas — « Appeler » / « WhatsApp » (blanc sur encre)"],
  ["ink", "white", 4.5, "barre du bas — « Réserver » (encre sur pilule blanche)"],
  ["text-muted-on-light", "white", 4.5, "barre du bas — prix d'appel 12 px sur pilule blanche"],
  ["on-night-soft", "ink", 4.5, "barre du bas — prix / libellés secondaires sur encre"],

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
