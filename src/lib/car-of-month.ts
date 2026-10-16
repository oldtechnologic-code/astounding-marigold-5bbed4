// ============================================================
// VOITURE DU MOIS — la SEULE source à modifier chaque mois.
// ------------------------------------------------------------
// Section « Voiture du mois, la plus demandée » (accueil, juste sous
// « Notre flotte », ancre #voiture-du-mois). Pour changer de voiture :
//   1. déposer deux photos dans public/images/voiture-du-mois/
//      (WebP, ~900 px de large pour l'extérieur, ~740 px pour l'intérieur) ;
//   2. mettre à jour l'objet ci-dessous (nom, critères de la flotte,
//      prix de secours, chemins et dimensions des photos) ;
//   3. adapter les textes alternatifs `carOfMonth.exteriorAlt` /
//      `carOfMonth.interiorAlt` dans lib/messages.ts (FR, AR) et
//      lib/messages-en.ts (EN).
//
// PRIX : lu dans la flotte (même source que le carrousel « Notre
// flotte » : `category.basePriceDay`) pour le premier véhicule qui
// correspond à `fleetMatch`. `fallbackPricePerDay` ne sert que si
// aucun véhicule de la flotte ne correspond (base indisponible…).
// ============================================================

import type { PublicVehicle } from "@/lib/types";

export interface CarOfMonthPhoto {
  src: string;
  width: number;
  height: number;
}

export interface CarOfMonth {
  /** Nom affiché (titre de la carte, message WhatsApp). */
  name: string;
  /** Critères de rapprochement avec la flotte (insensibles à la casse). */
  fleetMatch: { brand: string; model: string; year?: number };
  /** Prix par jour (MAD) utilisé seulement si la flotte ne fournit rien. */
  fallbackPricePerDay: number;
  exterior: CarOfMonthPhoto;
  interior: CarOfMonthPhoto;
  /** Ancre du formulaire de réservation : même cible que le bouton « Réserver » de la barre fixe. */
  bookingHref: string;
}

export const carOfMonth: CarOfMonth = {
  name: "Peugeot 208 2026",
  fleetMatch: { brand: "Peugeot", model: "208", year: 2026 },
  fallbackPricePerDay: 300,
  exterior: { src: "/images/voiture-du-mois/peugeot-208-exterieur.webp", width: 900, height: 1188 },
  interior: { src: "/images/voiture-du-mois/peugeot-208-interieur.webp", width: 736, height: 736 },
  bookingHref: "#reservation",
};

const norm = (s: string) => s.trim().toLowerCase();

/** Véhicule de la flotte correspondant à la voiture du mois (même logique
 *  de rapprochement que le prix) — sert aux pastilles de caractéristiques. */
export function carOfMonthVehicle(vehicles: PublicVehicle[], car: CarOfMonth = carOfMonth): PublicVehicle | null {
  const { brand, model, year } = car.fleetMatch;
  return (
    vehicles.find(
      (v) =>
        norm(v.brand) === norm(brand) &&
        norm(v.model) === norm(model) &&
        (year === undefined || v.year === year) &&
        typeof v.category?.basePriceDay === "number",
    ) ?? null
  );
}

/** Prix par jour de la voiture du mois, lu dans la flotte (même source que « Notre flotte »). */
export function carOfMonthPrice(vehicles: PublicVehicle[], car: CarOfMonth = carOfMonth): number {
  const { brand, model, year } = car.fleetMatch;
  const matches = vehicles.filter(
    (v) =>
      norm(v.brand) === norm(brand) &&
      norm(v.model) === norm(model) &&
      (year === undefined || v.year === year) &&
      typeof v.category?.basePriceDay === "number",
  );
  if (matches.length === 0) return car.fallbackPricePerDay;
  return Math.min(...matches.map((v) => v.category.basePriceDay));
}
