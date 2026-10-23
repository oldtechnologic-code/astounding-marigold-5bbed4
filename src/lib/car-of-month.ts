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
// PRIX : lu dans la flotte (même source que le carrousel « Notre
// flotte » : `category.basePriceDay`) pour le premier véhicule qui
// correspond à `fleetMatch`. `fallbackPricePerDay` ne sert que si
// aucun véhicule de la flotte ne correspond (base indisponible…).
//
// CARACTÉRISTIQUES (sous le slider) : places, boîte, carburant sont
// lus sur le véhicule de la flotte rapproché par `fleetMatch` (mêmes
// règles que le prix — `year` est un filtre : le retirer rapproche
// n'importe quelle année du modèle). Les valeurs de `specs` ne sont
// que des SECOURS, à renseigner par l'agence : `null` = non renseigné,
// la ligne affiche alors « — ». Aucune valeur n'est inventée ici.
// `luggage` n'existe pas dans la base : il se renseigne toujours ici.
//
// DISPONIBILITÉ : `availableFrom` (date ISO « YYYY-MM-DD ») est
// facultatif. S'il est renseigné, il tranche (pastille « Disponible
// dès aujourd'hui » seulement si la date est passée ou du jour) ;
// sinon l'état réel du véhicule dans la flotte fait foi
// (`status === "available"`). Rien de renseigné = aucune pastille.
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
  /** Nom affiché (titre de la carte, message WhatsApp). */
  name: string;
  /** Critères de rapprochement avec la flotte (insensibles à la casse). */
  fleetMatch: { brand: string; model: string; year?: number };
  /** Prix par jour (MAD) utilisé seulement si la flotte ne fournit rien. */
  fallbackPricePerDay: number;
  exterior: CarOfMonthPhoto;
  interior: CarOfMonthPhoto;
  /** Valeurs de secours des 4 caractéristiques (voir l'en-tête du fichier). */
  specs: CarOfMonthSpecs;
  /** Date ISO « YYYY-MM-DD » de disponibilité, ou `null` si non renseignée. */
  availableFrom: string | null;
}

export const carOfMonth: CarOfMonth = {
  name: "Peugeot 208 2026",
  fleetMatch: { brand: "Peugeot", model: "208", year: 2026 },
  fallbackPricePerDay: 300,
  exterior: { src: "/images/voiture-du-mois/peugeot-208-exterieur.webp", width: 900, height: 1188 },
  interior: { src: "/images/voiture-du-mois/peugeot-208-interieur.webp", width: 736, height: 736 },
  /* À RENSEIGNER par l'agence. Les trois premières valeurs sont lues
     dans la flotte dès qu'un véhicule correspond à `fleetMatch` ; elles
     ne servent qu'en secours. `luggage` (bagages) est toujours à saisir. */
  specs: {
    seats: null,
    gearbox: null,
    fuel: null,
    luggage: null,
  },
  /* À RENSEIGNER si la disponibilité ne doit pas être déduite de la
     flotte — exemple : "2026-10-23". `null` = l'état du véhicule dans
     la flotte décide (`status === "available"`). */
  availableFrom: null,
};

const norm = (s: string) => s.trim().toLowerCase();

/** Véhicules de la flotte qui correspondent à la voiture du mois. */
function matchingVehicles(vehicles: PublicVehicle[], car: CarOfMonth): PublicVehicle[] {
  const { brand, model, year } = car.fleetMatch;
  return vehicles.filter(
    (v) =>
      norm(v.brand) === norm(brand) &&
      norm(v.model) === norm(model) &&
      (year === undefined || v.year === year),
  );
}

/** Prix par jour de la voiture du mois, lu dans la flotte (même source que « Notre flotte »). */
export function carOfMonthPrice(vehicles: PublicVehicle[], car: CarOfMonth = carOfMonth): number {
  const matches = matchingVehicles(vehicles, car).filter(
    (v) => typeof v.category?.basePriceDay === "number",
  );
  if (matches.length === 0) return car.fallbackPricePerDay;
  return Math.min(...matches.map((v) => v.category.basePriceDay));
}

/** Caractéristiques résolues : flotte d'abord, valeurs de secours ensuite. */
export function carOfMonthSpecs(
  vehicles: PublicVehicle[],
  car: CarOfMonth = carOfMonth,
): CarOfMonthSpecs {
  const matches = matchingVehicles(vehicles, car);
  const fromFleetSeats = matches
    .map((v) => v.seats)
    .find((seats) => typeof seats === "number" && Number.isFinite(seats) && seats > 0);
  const fromFleetGearbox = matches
    .map((v) => (typeof v.transmission === "string" ? v.transmission.trim() : ""))
    .find(Boolean);
  const fromFleetFuel = matches
    .map((v) => (typeof v.fuelType === "string" ? v.fuelType.trim() : ""))
    .find(Boolean);

  return {
    seats: fromFleetSeats ?? car.specs.seats,
    gearbox: fromFleetGearbox ?? car.specs.gearbox,
    fuel: fromFleetFuel ?? car.specs.fuel,
    // Jamais fourni par la base : uniquement la valeur saisie dans ce fichier.
    luggage: car.specs.luggage,
  };
}

/** Date ISO « YYYY-MM-DD » → minuit local, ou `null` si la date est invalide. */
function parseIsoDay(iso: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!match) return null;
  const [, y, m, d] = match.map(Number);
  const date = new Date(y, m - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) return null;
  return date;
}

/**
 * Vrai si la voiture du mois est disponible aujourd'hui.
 *   1. `availableFrom` renseigné tranche (date passée ou du jour) ;
 *   2. sinon l'état réel du véhicule de la flotte (`status === "available"`) ;
 *   3. aucune donnée = pas de pastille.
 */
export function carOfMonthAvailable(
  vehicles: PublicVehicle[],
  car: CarOfMonth = carOfMonth,
  today: Date = new Date(),
): boolean {
  if (car.availableFrom) {
    const from = parseIsoDay(car.availableFrom);
    if (!from) return false;
    const now = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    return from.getTime() <= now.getTime();
  }
  return matchingVehicles(vehicles, car).some((v) => isVehicleBookable(v.status));
}
