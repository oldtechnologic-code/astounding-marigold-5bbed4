import type { PublicVehicle, VehiclePhoto } from "@/lib/types";
import { modelPhoto } from "@/lib/model-photo";

/**
 * PHOTOS D'UN VÉHICULE — 1 à N, dans un ordre stable
 * ------------------------------------------------------------
 * Trois sources, dans cet ordre :
 *   1. `vehicle.photos` — la liste ordonnée fournie par la base (1 à N) ;
 *   2. `vehicle.imageUrl` — la photo historique. Elle reste la PREMIÈRE
 *      photo : une base qui n'a pas encore de liste continue de
 *      fonctionner à l'identique, sans migration ni perte de photo ;
 *   3. photo de MODÈLE (`public/fleet-real/`) pour les trois modèles dont
 *      le fichier existe — marquée `source: "model"` pour que l'interface
 *      puisse rappeler qu'elle n'est pas contractuelle.
 *
 * Aucune image n'est inventée : sans photo du tout, la liste est vide et
 * l'interface affiche une plaque typographique.
 */
export type PhotoSource = "vehicle" | "model";

export interface GalleryPhoto extends VehiclePhoto {
  source: PhotoSource;
}

type PhotoInput = PublicVehicle | (Omit<PublicVehicle, "plate"> & { plate?: string });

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

/** Accepte des URL nues ou des objets complets (tolérant à la source). */
function normalizeList(input: unknown): VehiclePhoto[] {
  if (!Array.isArray(input)) return [];
  const out: VehiclePhoto[] = [];
  for (const entry of input) {
    if (typeof entry === "string") {
      const url = clean(entry);
      if (url) out.push({ url });
      continue;
    }
    if (!entry || typeof entry !== "object") continue;
    const raw = entry as Record<string, unknown>;
    const url = clean(raw.url ?? raw.src ?? raw.path);
    if (!url) continue;
    const width = Number(raw.width);
    const height = Number(raw.height);
    out.push({
      url,
      alt: typeof raw.alt === "string" && raw.alt.trim() ? raw.alt.trim() : null,
      width: Number.isFinite(width) && width > 0 ? width : null,
      height: Number.isFinite(height) && height > 0 ? height : null,
    });
  }
  return out;
}

export function vehiclePhotos(vehicle: PhotoInput): GalleryPhoto[] {
  const listed = normalizeList(vehicle.photos);

  // `imageUrl` devient la première photo si la liste ne la contient pas
  // déjà : c'est la règle de compatibilité, dans les deux sens.
  if (vehicle.imageUrl) {
    const primary = clean(vehicle.imageUrl);
    if (primary && !listed.some((photo) => photo.url === primary)) {
      listed.unshift({
        url: primary,
        width: vehicle.imageWidth ?? null,
        height: vehicle.imageHeight ?? null,
      });
    }
  }

  if (listed.length > 0) {
    return listed.map((photo) => ({ ...photo, source: "vehicle" as const }));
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

/** Vraie photo du véhicule (pas une photo de modèle) : sert aux cartes. */
export function primaryPhoto(vehicle: PhotoInput): GalleryPhoto | null {
  return vehiclePhotos(vehicle)[0] ?? null;
}
