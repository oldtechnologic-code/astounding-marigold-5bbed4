/**
 * Contrôle de la géométrie du carrousel « Notre flotte à la une » sur
 * GRAND ÉCRAN (≥ 1024 px) — pendant que check-rail-stops.mjs couvre le
 * rail mobile, celui-ci couvre le rail desktop : exactement trois cartes
 * visibles, un arrêt par carte, chaque véhicule montré, retour à la
 * première après la dernière.
 *
 *   node --experimental-strip-types scripts/check-rail-carousel.mjs
 *
 * Le script importe les fonctions RÉELLEMENT utilisées par le hook et les
 * flèches (`railStops`, `nextStopTarget` de
 * src/components/site/use-auto-advance-rail.ts) et les fait tourner sur
 * la géométrie exacte du rail desktop :
 *   · carte = (largeur du rail − 2 × gap-6) / 3        — exactement 3 visibles ;
 *   · `lg:scroll-p-0` → arrêts affleurants (pas de scroll-padding) ;
 *   · `lg:px-0`       → pas de gouttière interne au rail ;
 *   · positions d'aimantation bornées à `scrollWidth − clientWidth`
 *     (les dernières cartes ne peuvent pas être cadrées à l'amorce).
 *
 * Vérifié, pour 4 à 12 véhicules et deux largeurs de rail réelles
 * (1024 px → 960 px de rail, 1280 px et plus → 1216 px) :
 *   1. trois cartes ENTIÈRES visibles à chaque arrêt, jamais quatre ;
 *   2. le nombre d'arrêts uniques (cartes 1 … n−2, fin de rail fusionnée) ;
 *   3. l'ordre des arrêts : un cran par avance, la dernière puis la
 *      première (boucle) ;
 *   4. CHAQUE véhicule entièrement visible à au moins un arrêt.
 */

import {
  nextStopTarget,
  railStops,
} from "../src/components/site/use-auto-advance-rail.ts";

const GAP = 24; // lg:gap-6
const CARD_RATIO = 3; // (rail − 2 × gap) / 3

/** Géométrie desktop du rail pour une largeur de rail et un nombre de cartes. */
function desktopGeometry(railWidth, count) {
  const card = (railWidth - 2 * GAP) / CARD_RATIO;
  const scrollWidth = count * card + (count - 1) * GAP;
  const maxScroll = Math.max(0, scrollWidth - railWidth);
  // lg:scroll-p-0 : cible de la carte i = son bord gauche, borné à la fin.
  const targets = Array.from({ length: count }, (_, i) =>
    Math.min(Math.max(i * (card + GAP), 0), maxScroll),
  );
  return { card, scrollWidth, maxScroll, targets };
}

/** Cartes ENTIÈREMENT visibles dans la fenêtre [stop, stop + railWidth]. */
function fullyVisibleCards(geometry, railWidth, stop) {
  const visible = [];
  for (let i = 0; i < geometry.targets.length; i++) {
    const left = i * (geometry.card + GAP);
    const right = left + geometry.card;
    if (left >= stop - 0.5 && right <= stop + railWidth + 0.5) visible.push(i);
  }
  return visible;
}

let failures = 0;
const railWidths = [
  [960, "viewport 1024 px (rail = 1024 − 2×32)"],
  [1216, "viewport ≥ 1280 px (rail = max-w-7xl − 2×32)"],
];

for (const [railWidth, label] of railWidths) {
  for (let count = 4; count <= 12; count++) {
    const geo = desktopGeometry(railWidth, count);
    const stops = railStops(geo.targets);
    const context = `${label}, ${count} véhicules`;

    // 1. Trois cartes entières visibles à chaque arrêt — jamais quatre
    //    (ce serait une carte coupée), jamais deux.
    for (const stop of stops) {
      const visible = fullyVisibleCards(geo, railWidth, stop);
      if (visible.length !== 3) {
        console.error(`✗ ${context} : ${visible.length} cartes visibles à l'arrêt ${stop}`);
        failures++;
      }
    }

    // 2. Nombre d'arrêts uniques : les n−3 dernières cartes partagent la
    //    fin de rail (cartes n−2 … n visibles ensemble au dernier arrêt).
    const expectedStops = count - 2;
    if (stops.length !== expectedStops) {
      console.error(`✗ ${context} : ${stops.length} arrêts (attendu ${expectedStops})`);
      failures++;
    }

    // 3. Ordre : depuis le premier arrêt, chaque avance passe au suivant,
    //    et la dernière position ramène à la première.
    let travelled = stops[0];
    const sequence = [travelled];
    for (let step = 0; step < stops.length; step++) {
      const next = nextStopTarget(geo.targets, travelled);
      if (next === null) {
        console.error(`✗ ${context} : avance bloquée à ${travelled}`);
        failures++;
        break;
      }
      travelled = next;
      sequence.push(travelled);
    }
    const orderOk =
      sequence.length === stops.length + 1 &&
      sequence.slice(0, -1).every((s, i) => s === stops[i]) &&
      Math.abs(sequence[sequence.length - 1] - stops[0]) < 1;
    if (!orderOk) {
      console.error(`✗ ${context} : suite ${JSON.stringify(sequence)} ≠ arrêts ${JSON.stringify(stops)}`);
      failures++;
    }

    // 4. Chaque véhicule entièrement visible à au moins un arrêt.
    const seen = new Set();
    for (const stop of stops) {
      for (const i of fullyVisibleCards(geo, railWidth, stop)) seen.add(i);
    }
    if (seen.size !== count) {
      console.error(`✗ ${context} : véhicules jamais entiers = ${JSON.stringify([...Array(count).keys()].filter((i) => !seen.has(i)))}`);
      failures++;
    }

    // Sanity : la largeur de carte respecte la formule demandée.
    if (Math.abs(geo.card - (railWidth - 2 * GAP) / 3) > 1e-9) {
      console.error(`✗ ${context} : largeur de carte ${geo.card}`);
      failures++;
    }
  }

  // Cas limites : 2 et 3 véhicules → un seul arrêt, aucun défilement.
  for (const count of [1, 2, 3]) {
    const geo = desktopGeometry(railWidth, count);
    if (geo.maxScroll > 0) {
      console.error(`✗ ${label}, ${count} véhicules : le rail déborde (${geo.maxScroll}px)`);
      failures++;
    }
    if (railStops(geo.targets).length !== 1) {
      console.error(`✗ ${label}, ${count} véhicules : plusieurs arrêts pour un rail non défilable`);
      failures++;
    }
  }
}

if (failures === 0) {
  console.log("✓ Carrousel desktop : 3 cartes exactement visibles à chaque arrêt,");
  console.log("  ordre des arrêts respecté (dernière puis première), chaque véhicule");
  console.log("  montré, et 2-3 véhicules = rail non défilable — pour 4 à 12 véhicules");
  console.log("  sur rail de 960 px (viewport 1024) et 1216 px (viewport ≥ 1280).");
} else {
  console.error(`\n${failures} contrôle(s) en échec.`);
  process.exit(1);
}
