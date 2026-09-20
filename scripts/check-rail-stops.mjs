/**
 * Contrôle du défilement automatique du rail « Notre flotte à la une ».
 *
 *   node --experimental-strip-types scripts/check-rail-stops.mjs
 *
 * Le script importe la fonction RÉELLEMENT utilisée par le hook
 * (`nextStopTarget` de `src/components/site/use-auto-advance-rail.ts`) et la
 * fait tourner sur la géométrie exacte du rail mobile :
 *   · `w-[80%] max-w-[20rem]` → carte = min(80 % de la zone utile, 320 px)
 *   · `gap-3` = 12 px, `px-4`/`scroll-p-4` = 16 px de gouttière
 *   · positions d'aimantation bornées à `scrollWidth - clientWidth`
 *     (les dernières cartes ne peuvent pas être cadrées à gauche).
 *
 * Vérifié : chaque véhicule est atteint une fois, dans l'ordre, et le retour
 * à la carte 1 n'arrive qu'APRÈS la dernière.
 */

import {
  nextStopTarget,
  railStops,
} from "../src/components/site/use-auto-advance-rail.ts";

const GAP = 12; // gap-3
const PAD = 16; // px-4 / scroll-p-4
const MAX_CARD = 320; // max-w-[20rem]

/** Géométrie du rail pour une largeur d'écran et un nombre de cartes donnés. */
function railGeometry(viewport, count, cardRatio = 0.8) {
  const usable = viewport - PAD * 2;
  const card = Math.min(usable * cardRatio, MAX_CARD);
  const scrollWidth = PAD * 2 + count * card + (count - 1) * GAP;
  const maxScroll = Math.max(0, scrollWidth - viewport);
  const targets = Array.from({ length: count }, (_, i) =>
    Math.min(Math.max(i * (card + GAP), 0), maxScroll),
  );
  return { card, scrollWidth, maxScroll, targets };
}

/**
 * Algorithme AVANT correction (rejoué ici pour mesurer l'écart) : modulo sur
 * l'indice de la carte, puis repli sur la carte 1 dès que la cible suivante
 * est déjà atteinte.
 */
function legacyNext(targets, travelled) {
  let current = 0;
  let closest = Infinity;
  targets.forEach((target, index) => {
    const distance = Math.abs(target - travelled);
    if (distance < closest) {
      closest = distance;
      current = index;
    }
  });
  let next = (current + 1) % targets.length;
  let target = targets[next];
  if (Math.abs(target - travelled) < 1) {
    next = 0;
    target = targets[0];
  }
  const delta = target - travelled;
  if (Math.abs(delta) < 1) return null;
  return target;
}

/** Suit le rail jusqu'au retour à la première position (ou 40 avances max). */
function sequence(next, targets, maxSteps = 40) {
  const visited = [0];
  let travelled = 0;
  for (let step = 0; step < maxSteps; step += 1) {
    const target = next(targets, travelled);
    if (target === null) break;
    travelled = target;
    const index = targets.indexOf(target);
    if (index === 0) break; // boucle bouclée
    visited.push(index);
  }
  return visited;
}

const CASES = [
  { label: "iPhone SE (320 px)", viewport: 320, count: 10 },
  { label: "iPhone 14 (390 px)", viewport: 390, count: 10 },
  { label: "iPhone 15 Pro Max (430 px)", viewport: 430, count: 10 },
  { label: "Tablette portrait (768 px)", viewport: 768, count: 10 },
  { label: "Flotte de 14 véhicules (390 px)", viewport: 390, count: 14 },
  { label: "Flotte de 6 véhicules (390 px)", viewport: 390, count: 6 },
  { label: "Deux véhicules (390 px)", viewport: 390, count: 2 },
];

let failures = 0;
for (const { label, viewport, count } of CASES) {
  const { card, maxScroll, targets } = railGeometry(viewport, count);
  const stops = railStops(targets);
  const visited = sequence(nextStopTarget, targets);
  const legacy = sequence(legacyNext, targets);
  const complete =
    visited.length === stops.length &&
    visited.every((index, i) => index === i);

  if (!complete) failures += 1;
  console.log(
    `${complete ? "OK  " : "ECHEC"} ${label} — ${count} cartes, carte ${card.toFixed(1)} px, ` +
      `fin de rail ${maxScroll.toFixed(1)} px`,
  );
  console.log(`        arrêts distincts : ${stops.length} → ${stops.map((s) => s.toFixed(0)).join(", ")}`);
  console.log(`        parcours corrigé : ${visited.map((i) => i + 1).join(" → ")} → 1`);
  console.log(`        parcours avant   : ${legacy.map((i) => i + 1).join(" → ")} → 1`);
  if (!complete) {
    console.log(`        ATTENDU : les ${stops.length} arrêts, dans l'ordre, avant le retour à 1`);
  }
}

// Un rail qui ne défile pas (grille desktop) n'a qu'un seul arrêt : rien à avancer.
const gridTargets = railStops([0, 0, 0, 0, 0, 0]);
if (gridTargets.length !== 1 || nextStopTarget([0, 0, 0], 0) !== null) {
  failures += 1;
  console.log("ECHEC rail non défilable : aucune avance attendue");
} else {
  console.log("OK   rail non défilable (grille desktop) : aucune avance, aucune boucle");
}

console.log(failures === 0 ? "\nTous les contrôles passent." : `\n${failures} contrôle(s) en échec.`);
process.exit(failures === 0 ? 0 : 1);
