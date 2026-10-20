// ============================================================
// « NOTRE SÉLECTION » — la SEULE constante à modifier pour changer
// le véhicule mis en avant sur l'accueil.
// ------------------------------------------------------------
// La carte ne contient plus AUCUN texte de véhicule : titre, prix
// (« À partir de X MAD / jour »), lien vers la fiche et texte
// alternatif viennent des données de la flotte (`getVehicles`).
// Changer `FEATURED_VEHICLE.id` suffit donc à changer la voiture.
//
// GARDE-FOU : si le véhicule choisi est celui de « Voiture du mois »
// (lib/car-of-month.ts), le suivant est pris — un SUV différent,
// jamais la même voiture deux fois de suite sur la page.
// ============================================================

import { carOfMonth } from "@/lib/car-of-month";
import type { PublicVehicle } from "@/lib/types";

export const FEATURED_VEHICLE = {
  /** ID du véhicule dans la flotte (Hyundai Tucson, SUV). */
  id: "cmtp4mh77000jr0xhmu28bzzo",
  /**
   * Photo de la flotte déjà présente dans le projet (même cliché que
   * `public/fleet-real/tucson.jpg`, converti en WebP). Sert quand la
   * base n'expose pas d'image (`imageUrl` nul, hors production) ; en
   * production, la photo du véhicule choisi est servie par l'API.
   */
  photo: "/fleet-real/tucson.webp",
} as const;

const norm = (s: string) => s.trim().toLowerCase();

/** Vrai si le véhicule est celui de « Voiture du mois ». */
function isCarOfMonth(v: PublicVehicle): boolean {
  const { brand, model, year } = carOfMonth.fleetMatch;
  return (
    norm(v.brand) === norm(brand) &&
    norm(v.model) === norm(model) &&
    (year === undefined || v.year === year)
  );
}

const isSuv = (v: PublicVehicle) => /suv/i.test(v.category?.name ?? "");

/**
 * Véhicule de la carte « Notre sélection », lu dans la flotte :
 *   1. celui désigné par `FEATURED_VEHICLE.id` ;
 *   2. sinon un SUV (même famille que le choix par défaut) ;
 *   3. sinon le premier véhicule disponible.
 * Dans tous les cas, la « Voiture du mois » est exclue.
 */
export function selectFeaturedVehicle(vehicles: PublicVehicle[]): PublicVehicle | null {
  const candidates = vehicles.filter((v) => !isCarOfMonth(v));
  if (candidates.length === 0) return null;

  const chosen = candidates.find((v) => v.id === FEATURED_VEHICLE.id);
  if (chosen) return chosen;

  const suv = candidates.find(isSuv);
  return suv ?? candidates[0] ?? null;
}
