import type { PublicVehicle, VehiclePhoto } from "@/lib/types";
import { modelPhoto } from "@/lib/model-photo";
import { fleetPhotos } from "@/generated/fleet-photos";

/**
 * PHOTOS D'UN VÉHICULE — 1 à N, sans base de données
 * ------------------------------------------------------------
 * Les photos supplémentaires vivent dans le dépôt :
 *
 *   public/fleet-real/<identifiant-véhicule>/01-avant.webp
 *   public/fleet-real/<identifiant-véhicule>/02-profil.webp
 *   …
 *
 * `scripts/build-fleet-photos.mjs` lit ces dossiers au build (predev /
 * prebuild) et écrit `src/generated/fleet-photos.ts`. Ce module ne fait
 * ensuite que résoudre, dans cet ordre :
 *
 *   1. photos du dossier — la 01 devient l'image principale et REMPLACE
 *      `imageUrl` (qui reste stocké en base comme photo de secours) ;
 *   2. `imageUrl` — la photo gérée par l'app de gestion ;
 *   3. photo de MODÈLE (`public/fleet-real/*.jpg` à la racine) pour les
 *      trois modèles dont le fichier existe — d'où la mention
 *      « Photo non contractuelle » affichée par la fiche.
 *
 * Aucune image n'est inventée : sans rien, la liste est vide et l'interface
 * affiche une plaque typographique.
 */
export type PhotoSource = "folder" | "vehicle" | "model";

export interface GalleryPhoto extends VehiclePhoto {
  source: PhotoSource;
}

type PhotoInput = PublicVehicle | (Omit<PublicVehicle, "plate"> & { plate?: string });

/** Manifeste généré : identifiant de véhicule → noms de fichiers ordonnés. */
const FOLDERS: Record<string, string[]> = fleetPhotos;

function fileUrl(vehicleId: string, file: string): string {
  return `/fleet-real/${encodeURIComponent(vehicleId)}/${encodeURIComponent(file)}`;
}

function clean(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const url = value.trim();
  if (!url) return null;
  const ok =
    url.startsWith("/") ||
    url.startsWith("http://") ||
    url.startsWith("https://") ||
    url.startsWith("data:");
  return ok ? url : null;
}

/** Photos déposées dans le dossier du véhicule, dans l'ordre des préfixes. */
export function folderPhotos(vehicleId: string | null | undefined): GalleryPhoto[] {
  if (!vehicleId) return [];
  const files = FOLDERS[vehicleId];
  if (!Array.isArray(files) || files.length === 0) return [];
  return files.map((file) => ({
    url: fileUrl(vehicleId, file),
    alt: null,
    source: "folder" as const,
  }));
}

export function vehiclePhotos(vehicle: PhotoInput): GalleryPhoto[] {
  const fromFolder = folderPhotos(vehicle.id);
  if (fromFolder.length > 0) return fromFolder;

  const primary = clean(vehicle.imageUrl);
  if (primary) {
    return [
      {
        url: primary,
        width: vehicle.imageWidth ?? null,
        height: vehicle.imageHeight ?? null,
        alt: null,
        source: "vehicle",
      },
    ];
  }

  const fallback = modelPhoto(vehicle);
  if (fallback) {
    return [
      {
        url: fallback.src,
        width: fallback.width,
        height: fallback.height,
        alt: null,
        source: "model",
      },
    ];
  }

  return [];
}

/** La photo affichée sur les cartes : la principale, quelle qu'en soit la source. */
export function primaryPhoto(vehicle: PhotoInput): GalleryPhoto | null {
  return vehiclePhotos(vehicle)[0] ?? null;
}

/** Vrai si au moins une photo n'est qu'un visuel de modèle. */
export function hasModelPhotoOnly(vehicle: PhotoInput): boolean {
  return vehiclePhotos(vehicle).some((photo) => photo.source === "model");
}
