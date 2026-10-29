"use client";

import { useCallback, useState, type SyntheticEvent } from "react";
import Image from "next/image";
import { VehicleImage } from "@/components/site/vehicle-card";
import { useVehicleImageFallback } from "@/components/site/use-vehicle-image-fallback";
import {
  buildFleetTileSizes,
  buildShowroomPanelSizes,
  resolveVehiclePhotoMeta,
} from "@/lib/fleet-photo-meta";
import type { ImageDimensions } from "@/lib/image-dimensions";
import type { PublicVehicle } from "@/lib/types";

export interface VehiclePhotoProps {
  vehicle: PublicVehicle;
  alt: string;
  priority?: boolean;
  /**
   * `"tile"` = « Notre sélection » (zone photo fixe 4:3 en cover + dégradé rattaché à la photo).
   * `"panel"` = « Showroom » 3D (photo centrée verticalement, miniature ~32 px étirée en cover sans filtre CSS blur).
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
  const [measured, setMeasured] = useState<{
    src: string;
    dims: ImageDimensions;
  } | null>(null);

  const isPanel = variant === "panel";
  const imageUrl = vehicle.imageUrl;
  const { useOriginal, failed, onError: handleImageError } = useVehicleImageFallback(imageUrl);
  const hasValidUrl =
    !!imageUrl &&
    (imageUrl.startsWith("http") ||
      imageUrl.startsWith("/") ||
      imageUrl.startsWith("data:"));
  const hasPhoto = hasValidUrl && !failed;
  const measuredDims =
    isPanel && measured && measured.src === imageUrl ? measured.dims : null;
  const photoMeta = resolveVehiclePhotoMeta(vehicle, measuredDims);
  const photoSrc = photoMeta.staticImage ?? imageUrl ?? "";
  const mainSizes = isPanel
    ? buildShowroomPanelSizes()
    : buildFleetTileSizes(photoMeta.isLandscape, photoMeta.width);
  const isDataUrl =
    typeof photoSrc === "string" && photoSrc.startsWith("data:");

  const handleImageLoad = useCallback(
    (event: SyntheticEvent<HTMLImageElement>) => {
      if (!isPanel || !imageUrl || (photoMeta.width && photoMeta.height)) return;
      const { naturalWidth, naturalHeight } = event.currentTarget;
      if (naturalWidth > 0 && naturalHeight > 0) {
        setMeasured({
          src: imageUrl,
          dims: { width: naturalWidth, height: naturalHeight },
        });
      }
    },
    [imageUrl, isPanel, photoMeta.height, photoMeta.width],
  );

  if (!isPanel) {
    return (
      <div className="fleet-tile__media">
        {hasPhoto ? (
          <Image
            key={`${imageUrl}:${useOriginal ? "original" : "optimized"}`}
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
            className="absolute inset-0 h-full w-full"
          />
        )}
        <div className="fleet-tile__shade" aria-hidden="true" />
      </div>
    );
  }

  /* --- Panneau « Showroom » -------------------------------------------
     La photo REMPLIT la carte : `object-fit: cover`, cadrage à 60 % de
     hauteur (le CAPOT reste dans le cadre), aucun fond flou et aucune
     bande de letterbox. `sizes` annonce la largeur réellement affichée
     (82 % de l'écran sous 768 px, 560 px au-delà) : le navigateur retire
     donc un palier de srcset déjà plus grand que la carte — la photo est
     nette, jamais agrandie. Qualité 78 (jeton ajouté à `next.config`). */
  return (
    <div className="showroom__media">
      {hasPhoto ? (
        <Image
          key={`${imageUrl}:${useOriginal ? "original" : "optimized"}`}
          src={photoSrc}
          alt={alt}
          fill
          sizes={mainSizes}
          quality={78}
          priority={priority}
          loading={priority ? undefined : "lazy"}
          fetchPriority={priority ? "high" : undefined}
          draggable={false}
          unoptimized={isDataUrl || useOriginal}
          className="showroom__img"
          onLoad={handleImageLoad}
          onError={handleImageError}
        />
      ) : (
        <VehicleImage
          vehicle={{ ...vehicle, imageUrl: null }}
          className="absolute inset-0 h-full w-full"
        />
      )}
    </div>
  );
}
