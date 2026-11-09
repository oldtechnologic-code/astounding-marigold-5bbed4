"use client";

import Image from "next/image";
import { VehicleImage } from "@/components/site/vehicle-card";
import { useVehicleImageFallback } from "@/components/site/use-vehicle-image-fallback";
import {
  buildFleetTileSizes,
  buildShowroomPanelSizes,
  resolveVehiclePhotoMeta,
} from "@/lib/fleet-photo-meta";
import type { PublicVehicle } from "@/lib/types";

export interface VehiclePhotoProps {
  vehicle: PublicVehicle;
  alt: string;
  priority?: boolean;
  /**
   * `"tile"` = « Notre sélection » (zone photo fixe 4:3 en cover + dégradé rattaché à la photo).
   * `"panel"` = « Showroom » 3D (photo PLEIN CADRE : `cover` sur toute la carte
   *   4:5, véhicule centré — aucune bande sombre, aucun filtre CSS blur).
   */
  variant?: "tile" | "panel";
  /** Point focal CSS (`object-position`) appliqué au cadrage `cover` de la tuile. */
  objectPosition?: string;
}

export function VehiclePhoto({
  vehicle,
  alt,
  priority = false,
  variant = "tile",
  objectPosition,
}: VehiclePhotoProps) {
  // Même repli partagé que les cartes : nouvel essai sur la source d'origine
  // avant de renoncer (quota d'optimisation, `sharp` absent, cache invalide).
  const {
    useOriginal,
    failed: photoFailed,
    onError: handleImageError,
  } = useVehicleImageFallback(vehicle.imageUrl);

  const isPanel = variant === "panel";
  const imageUrl = vehicle.imageUrl;
  const hasValidUrl =
    !!imageUrl &&
    (imageUrl.startsWith("http") ||
      imageUrl.startsWith("/") ||
      imageUrl.startsWith("data:"));
  const hasPhoto = hasValidUrl && !photoFailed;
  /* Aucune mesure au chargement : la décision de cadrage ne dépend plus des
     dimensions naturelles (le panneau est TOUJOURS en `cover`), donc
     `onLoad` ne provoque plus de `setState` ni de rendu supplémentaire. */
  const photoMeta = resolveVehiclePhotoMeta(vehicle);
  const photoSrc = photoMeta.staticImage ?? imageUrl ?? "";
  const mainSizes = isPanel
    ? buildShowroomPanelSizes(photoMeta.isLandscape, photoMeta.width)
    : buildFleetTileSizes(photoMeta.isLandscape, photoMeta.width);
  const isDataUrl =
    typeof photoSrc === "string" && photoSrc.startsWith("data:");

  if (!isPanel) {
    return (
      <div className="fleet-tile__media">
        {hasPhoto ? (
          <Image
            src={photoSrc}
            alt={alt}
            fill
            sizes={mainSizes}
            quality={85}
            priority={priority}
            loading={priority ? undefined : "lazy"}
            fetchPriority={priority ? "high" : undefined}
            unoptimized={isDataUrl || useOriginal}
            className="fleet-tile__img"
            style={objectPosition ? { objectPosition } : undefined}
            onError={handleImageError}
          />
        ) : (
          <VehicleImage
            vehicle={{ ...vehicle, imageUrl: null }}
            className="absolute inset-0 h-full w-full bg-graphite"
          />
        )}
        <div className="fleet-tile__shade" aria-hidden="true" />
      </div>
    );
  }

  return (
    <div className="showroom__media">
      {hasPhoto ? (
        <div className="showroom__photo-box">
          <Image
            src={photoSrc}
            alt={alt}
            fill
            sizes={mainSizes}
            quality={85}
            priority={priority}
            loading={priority ? undefined : "lazy"}
            fetchPriority={priority ? "high" : undefined}
            draggable={false}
            unoptimized={isDataUrl || useOriginal}
            className="showroom__img"
            onError={handleImageError}
          />
        </div>
      ) : (
        <VehicleImage
          vehicle={{ ...vehicle, imageUrl: null }}
          className="absolute inset-0 h-full w-full bg-graphite"
        />
      )}
    </div>
  );
}
