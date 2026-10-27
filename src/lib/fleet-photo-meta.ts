import type { StaticImageData } from "next/image";
import peugeot208_2024 from "@public/fleet-real/peugeot-208-2024.jpg";
import peugeot208_2026 from "@public/fleet-real/peugeot-208-2026.jpg";
import peugeot308 from "@public/fleet-real/peugeot-308.jpg";
import seatAteca2025 from "@public/fleet-real/seat-ateca-2025.jpg";
import seatAteca2026 from "@public/fleet-real/seat-ateca-2026.jpg";
import tucson from "@public/fleet-real/tucson.jpg";
import tucsonWebp from "@public/fleet-real/tucson.webp";
import type { ImageDimensions } from "./image-dimensions";
import type { PublicVehicle } from "./types";

/** Seuil paysage (largeur / hauteur ≥ 1,15) déclenchant le mode « photo entière ». */
export const LANDSCAPE_RATIO_THRESHOLD = 1.15;

/** Imports statiques connus (dimensions calculées à la compilation par Next.js). */
export const STATIC_FLEET_PHOTOS_BY_URL: Record<string, StaticImageData> = {
  "/fleet-real/tucson.jpg": tucson,
  "/fleet-real/tucson.webp": tucsonWebp,
  "/fleet-real/peugeot-308.jpg": peugeot308,
  "/fleet-real/peugeot-208-2024.jpg": peugeot208_2024,
  "/fleet-real/peugeot-208-2026.jpg": peugeot208_2026,
  "/fleet-real/seat-ateca-2025.jpg": seatAteca2025,
  "/fleet-real/seat-ateca-2026.jpg": seatAteca2026,
};

export interface ResolvedVehiclePhotoMeta {
  staticImage: StaticImageData | null;
  width: number | null;
  height: number | null;
  ratio: number | null;
  isLandscape: boolean;
}

export function resolveVehiclePhotoMeta(
  vehicle: Pick<PublicVehicle, "imageUrl" | "imageWidth" | "imageHeight">,
  measured?: ImageDimensions | null,
): ResolvedVehiclePhotoMeta {
  const url = vehicle.imageUrl?.trim() ?? "";
  const staticImage = url ? (STATIC_FLEET_PHOTOS_BY_URL[url] ?? null) : null;

  const width =
    staticImage?.width ??
    (typeof vehicle.imageWidth === "number" && Number.isFinite(vehicle.imageWidth) && vehicle.imageWidth > 0
      ? vehicle.imageWidth
      : measured && measured.width > 0
        ? measured.width
        : null);

  const height =
    staticImage?.height ??
    (typeof vehicle.imageHeight === "number" && Number.isFinite(vehicle.imageHeight) && vehicle.imageHeight > 0
      ? vehicle.imageHeight
      : measured && measured.height > 0
        ? measured.height
        : null);

  const ratio = width && height ? width / height : null;

  return {
    staticImage,
    width,
    height,
    ratio,
    isLandscape: ratio !== null && ratio >= LANDSCAPE_RATIO_THRESHOLD,
  };
}

/**
 * `sizes` adapté à la photo principale :
 * - au moins 800 px de largeur utile quand la source l'autorise ;
 * - plafonné à `imageWidth` si la source est plus petite (aucun upscaling).
 */
export function buildFleetTileSizes(_isLandscape: boolean, imageWidth: number | null): string {
  if (imageWidth !== null && imageWidth > 0 && imageWidth < 800) {
    return `(max-width: 767px) 82vw, (max-width: 1023px) 45vw, ${imageWidth}px`;
  }
  return "(max-width: 767px) 105vw, (max-width: 1023px) 60vw, (max-width: 2500px) 800px, 32vw";
}

/**
 * Panneau « Showroom » : la carte mesure 82 % de la largeur d'écran sous
 * 768 px (280 px au téléphone) et plafonne à 560 px au bureau. `sizes`
 * annonce donc cette largeur RÉELLE d'affichage : le navigateur choisit
 * dans le srcset un palier toujours supérieur à la taille affichée (jamais
 * de sous-échantillonnage, donc plus de flou), y compris en 2×/3× où il
 * retire 640 → 1920 px.
 *
 * NB : les largeurs demandées ne sont plus plafonnées par les dimensions
 * natives de la photo (c'était la cause du flou : une photo de 1600 px
 * était demandée en 340 px puis étirée).
 */
export function buildShowroomPanelSizes(): string {
  return "(max-width: 768px) 82vw, 560px";
}
