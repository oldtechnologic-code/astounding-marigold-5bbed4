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
  // Même repli partagé que les cartes : nouvel essai sur la source d'origine
  // avant de renoncer (quota d'optimisation, `sharp` absent, cache invalide).
  const {
    useOriginal,
    failed: photoFailed,
    onError: handleImageError,
    onLoad: handleImageLoad,
  } = useVehicleImageFallback(vehicle.imageUrl);
  const [measured, setMeasured] = useState<{
    src: string;
    dims: ImageDimensions;
  } | null>(null);

  const isPanel = variant === "panel";
  const imageUrl = vehicle.imageUrl;
  const hasValidUrl =
    !!imageUrl &&
    (imageUrl.startsWith("http") ||
      imageUrl.startsWith("/") ||
      imageUrl.startsWith("data:"));
  const hasPhoto = hasValidUrl && !photoFailed;
  const measuredDims =
    isPanel && measured && measured.src === imageUrl ? measured.dims : null;
  const photoMeta = resolveVehiclePhotoMeta(vehicle, measuredDims);
  const photoSrc = photoMeta.staticImage ?? imageUrl ?? "";
  const mainSizes = isPanel
    ? buildShowroomPanelSizes(photoMeta.isLandscape, photoMeta.width)
    : buildFleetTileSizes(photoMeta.isLandscape, photoMeta.width);
  const isDataUrl =
    typeof photoSrc === "string" && photoSrc.startsWith("data:");

  const handleImageLoadMeasured = useCallback(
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

  /* `onLoad` combiné : mesure (panneau) + remise à zéro du repli. */
  const handleLoad = useCallback(
    (event: SyntheticEvent<HTMLImageElement>) => {
      handleImageLoad();
      handleImageLoadMeasured(event);
    },
    [handleImageLoad, handleImageLoadMeasured],
  );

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

  const maxDimsStyle =
    photoMeta.width && photoMeta.height
      ? {
          maxWidth: `${photoMeta.width}px`,
          maxHeight: `${photoMeta.height}px`,
        }
      : undefined;

  if (hasPhoto && photoMeta.isLandscape) {
    return (
      <>
        <div className="showroom__backdrop" aria-hidden="true">
          <Image
            src={photoSrc}
            alt=""
            width={16}
            height={16}
            quality={20}
            unoptimized={isDataUrl}
            loading={priority ? "eager" : "lazy"}
            decoding="async"
            draggable={false}
            className="showroom__backdrop-img"
          />
        </div>
        <div className="showroom__media showroom__media--landscape">
          <div className="showroom__photo-box" style={maxDimsStyle}>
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
              draggable={false}
              unoptimized={isDataUrl || useOriginal}
              className="showroom__img showroom__img--contain object-contain object-center"
              onLoad={handleLoad}
              onError={handleImageError}
            />
          </div>
        </div>
      </>
    );
  }

  return (
    <div className="showroom__media">
      {hasPhoto ? (
        <div className="showroom__photo-box" style={maxDimsStyle}>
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
            onLoad={handleLoad}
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
