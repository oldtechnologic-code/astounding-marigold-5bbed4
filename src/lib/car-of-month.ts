// ============================================================
// VOITURE DU MOIS — la SEULE source à modifier chaque mois.
// ------------------------------------------------------------
// Section « Voiture du mois, la plus demandée » (accueil, juste sous
// « Notre flotte », ancre #voiture-du-mois). Pour changer de voiture :
//   1. déposer deux photos dans public/images/voiture-du-mois/
//      (WebP, ~900 px de large pour l'extérieur, ~740 px pour l'intérieur) ;
//   2. mettre à jour l'objet ci-dessous (nom, critères de la flotte,
//      caractéristiques de secours, disponibilité, prix de secours,
//      chemins et dimensions des photos) ;
//   3. adapter les textes alternatifs `carOfMonth.exteriorAlt` /
//      `carOfMonth.interiorAlt` dans lib/messages.ts (FR, AR) et
//      lib/messages-en.ts (EN).
//
// PRIX et caractéristiques proviennent uniquement d'un véhicule
// correspondant dans la flotte et réellement réservable. Sans fiche
// correspondante, sans tarif valide ou sans disponibilité, la section
// n'est pas affichée : aucun prix ou véhicule de secours n'est inventé.
// Les caractéristiques de secours restent null tant que l'agence ne les
// renseigne pas; les champs absents ne sont pas montrés. Le nombre de
// bagages n'existe pas dans la base et demeure masqué s'il n'est pas saisi.
//
// DISPONIBILITÉ : toute pastille est dérivée de l'état actuel de la flotte.
// Aucune date de disponibilité statique n'est publiée.
// ============================================================

import type { PublicVehicle } from "@/lib/types";
import { isVehicleBookable } from "@/lib/vehicle-status";

export interface CarOfMonthPhoto {
  src: string;
  width: number;
  height: number;
}

/**
 * Caractéristiques affichées sous le slider. La flotte reste la source
 * prioritaire ; ces champs ne servent que lorsque le véhicule de la
 * flotte ne fournit pas la valeur (base indisponible, modèle absent).
 * `null` = à renseigner par l'agence (affiché « — », jamais inventé).
 */
export interface CarOfMonthSpecs {
  /** Places assises. */
  seats: number | null;
  /** Boîte de vitesses, vocabulaire de la base : « automatique » | « manuelle ». */
  gearbox: string | null;
  /** Carburant, vocabulaire de la base : « essence » | « diesel » | « hybride » | « électrique ». */
  fuel: string | null;
  /** Nombre de bagages — la base ne stocke pas cette donnée. */
  luggage: number | null;
}

export interface CarOfMonth {
  /** Critères de rapprochement avec la flotte (insensibles à la casse). */
  fleetMatch: { brand: string; model: string; year?: number };
  exterior: CarOfMonthPhoto;
  interior: CarOfMonthPhoto;
  /** Agence-supplied optional attributes; null values remain hidden. */
  specs: CarOfMonthSpecs;
}

export const carOfMonth: CarOfMonth = {
  fleetMatch: { brand: "Peugeot", model: "208", year: 2026 },
  exterior: { src: "/images/voiture-du-mois/peugeot-208-exterieur.webp", width: 900, height: 1188 },
  interior: { src: "/images/voiture-du-mois/peugeot-208-interieur.webp", width: 736, height: 736 },
  specs: {
    seats: null,
    gearbox: null,
    fuel: null,
    luggage: null,
  },
};

const norm = (value: string) => value.trim().toLowerCase();

function matchingBookableVehicles(vehicles: PublicVehicle[], car: CarOfMonth): PublicVehicle[] {
  const { brand, model, year } = car.fleetMatch;
  const sameModel = vehicles.filter(
    (vehicle) =>
      isVehicleBookable(vehicle.status) &&
      norm(vehicle.brand) === norm(brand) &&
      norm(vehicle.model) === norm(model),
  );
  if (year === undefined) return sameModel;
  /* L'année est une PRÉFÉRENCE, pas un filtre : le parc change, et une
     voiture du mois qui disparaît parce que le millésime a bougé serait
     une section perdue pour rien. Même marque + même modèle = même
     voiture ; le prix et les caractéristiques restent ceux de la fiche
     réellement réservable. */
  const exact = sameModel.filter((vehicle) => vehicle.year === year);
  return exact.length > 0 ? exact : sameModel;
}

/** The section is shown only for a matching, currently bookable fleet record. */
export function carOfMonthVehicle(
  vehicles: PublicVehicle[],
  car: CarOfMonth = carOfMonth,
): PublicVehicle | null {
  return matchingBookableVehicles(vehicles, car)[0] ?? null;
}

/** Use the minimum published daily rate from the matching bookable fleet records. */
export function carOfMonthPrice(
  vehicles: PublicVehicle[],
  car: CarOfMonth = carOfMonth,
): number | null {
  const prices = matchingBookableVehicles(vehicles, car)
    .map((vehicle) => vehicle.category?.basePriceDay)
    .filter((price): price is number => Number.isFinite(price) && price > 0);
  return prices.length ? Math.min(...prices) : null;
}

/** Fleet facts first; only agency-supplied, non-null values may fill gaps. */
export function carOfMonthSpecs(
  vehicles: PublicVehicle[],
  car: CarOfMonth = carOfMonth,
): CarOfMonthSpecs {
  const matches = matchingBookableVehicles(vehicles, car);
  const fromFleetSeats = matches
    .map((vehicle) => vehicle.seats)
    .find((seats) => typeof seats === "number" && Number.isFinite(seats) && seats > 0);
  const fromFleetGearbox = matches
    .map((vehicle) => (typeof vehicle.transmission === "string" ? vehicle.transmission.trim() : ""))
    .find(Boolean);
  const fromFleetFuel = matches
    .map((vehicle) => (typeof vehicle.fuelType === "string" ? vehicle.fuelType.trim() : ""))
    .find(Boolean);

  return {
    seats: fromFleetSeats ?? car.specs.seats,
    gearbox: fromFleetGearbox ?? car.specs.gearbox,
    fuel: fromFleetFuel ?? car.specs.fuel,
    luggage: car.specs.luggage,
  };
}

export function carOfMonthAvailable(
  vehicles: PublicVehicle[],
  car: CarOfMonth = carOfMonth,
): boolean {
  return carOfMonthVehicle(vehicles, car) !== null;
}
