import type { StaticImageData } from "next/image";
import peugeot208_2024 from "@public/fleet-real/peugeot-208-2024.jpg";
import peugeot208_2026 from "@public/fleet-real/peugeot-208-2026.jpg";
import peugeot308 from "@public/fleet-real/peugeot-308.jpg";
import seatAteca2026 from "@public/fleet-real/seat-ateca-2026.jpg";
import tucson from "@public/fleet-real/tucson.jpg";
import mercedesClasseC from "@public/veh-mercedes-classe-c.jpg";
import bmwSerie5 from "@public/veh-bmw-serie-5.jpg";
import type { PublicVehicle } from "@/lib/types";

/**
 * PHOTO DE MODÈLE — dernier recours, jamais un substitut silencieux
 * ------------------------------------------------------------
 * Une fiche véhicule peut ne pas avoir d'`imageUrl` enregistrée. Plutôt
 * que d'afficher un rectangle vide, on utilise la photo du MODÈLE quand
 * elle est déjà dans le dépôt (`public/fleet-real/` et les visuels
 * premium existants à la racine de `public/`), et seulement pour les
 * modèles dont le fichier existe réellement.
 *
 * Ordre de priorité :
 *   1. `vehicle.imageUrl` (photo du véhicule lui-même, gérée par la base) ;
 *   2. photo du modèle ci-dessous, si le fichier est connu — d'abord la
 *      clé exacte (marque + modèle + année), puis la clé marque + modèle
 *      seule quand aucune variante d'année n'est enregistrée ;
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

/** Photos de modèle connues par marque + modèle, sans l'année. */
const MODEL_PHOTOS_BY_MODEL: Record<string, StaticImageData> = {
  "peugeot 208": peugeot208_2026,
  "seat ateca": seatAteca2026,
  "hyundai tucson": tucson,
  "mercedes-benz classe c": mercedesClasseC,
  "mercedes classe c": mercedesClasseC,
  "bmw serie 3": bmwSerie5,
  "bmw serie 5": bmwSerie5,
};

function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function modelKey(vehicle: Pick<PublicVehicle, "brand" | "model" | "year">): string {
  return normalize(`${vehicle.brand} ${vehicle.model} ${vehicle.year}`);
}

function modelOnlyKey(vehicle: Pick<PublicVehicle, "brand" | "model">): string {
  return normalize(`${vehicle.brand} ${vehicle.model}`);
}

export function modelPhoto(
  vehicle: Pick<PublicVehicle, "brand" | "model" | "year" | "imageUrl">,
): StaticImageData | null {
  if (vehicle.imageUrl?.trim()) return null; // la base décide, on n'écrase rien
  return (
    MODEL_PHOTOS[modelKey(vehicle)] ?? MODEL_PHOTOS_BY_MODEL[modelOnlyKey(vehicle)] ?? null
  );
}
