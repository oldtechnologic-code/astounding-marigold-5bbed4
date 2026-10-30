import type { StaticImageData } from "next/image";
import peugeot208_2024 from "@public/fleet-real/peugeot-208-2024.jpg";
import peugeot308 from "@public/fleet-real/peugeot-308.jpg";
import tucson from "@public/fleet-real/tucson.jpg";
import type { PublicVehicle } from "@/lib/types";

/**
 * PHOTO DE MODÈLE — dernier recours, jamais un substitut silencieux
 * ------------------------------------------------------------
 * Une fiche véhicule peut ne pas avoir d'`imageUrl` enregistrée. Plutôt
 * que d'afficher un rectangle vide, on utilise la photo du MODÈLE quand
 * elle est déjà dans le dépôt (`public/fleet-real/`), et seulement pour
 * les modèles dont le fichier existe réellement.
 *
 * Ordre de priorité :
 *   1. `vehicle.imageUrl` (photo du véhicule lui-même, gérée par la base) ;
 *   2. photo du modèle ci-dessous, si le fichier est connu ;
 *   3. aucune photo — la tuile devient typographique (voir `HomeTile`).
 *
 * Aucune image n'est générée ni empruntée à un autre modèle. Ces photos
 * sont des visuels de modèle, d'où la mention « photos non
 * contractuelles » sous la grille.
 */
const MODEL_PHOTOS: Record<string, StaticImageData> = {
  "peugeot 208 2024": peugeot208_2024,
  "peugeot 308 2024": peugeot308,
  "hyundai tucson 2024": tucson,
};

function modelKey(vehicle: Pick<PublicVehicle, "brand" | "model" | "year">): string {
  return `${vehicle.brand} ${vehicle.model} ${vehicle.year}`
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export function modelPhoto(
  vehicle: Pick<PublicVehicle, "brand" | "model" | "year" | "imageUrl">,
): StaticImageData | null {
  if (vehicle.imageUrl?.trim()) return null; // la base décide, on n'écrase rien
  return MODEL_PHOTOS[modelKey(vehicle)] ?? null;
}
