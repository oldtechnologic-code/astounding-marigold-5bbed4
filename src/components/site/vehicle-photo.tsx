"use client";

import { useCallback, useState, type SyntheticEvent } from "react";
import Image from "next/image";
import { VehicleImage } from "@/components/site/vehicle-card";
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
   * `"tile"` = « Notre sélection » (photo calée en haut au-dessus du voile + texte).
   * `"panel"` = « Showroom » 3D (photo centrée verticalement, miniature ~32 px étirée en cover sans filtre CSS blur).
   */
  variant?: "tile" | "panel";
}

export function VehiclePhoto({
  vehicle,
  alt,
  priority = false,
  variant = "tile",
}: VehiclePhotoProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [measured, setMeasured] = useState<{
    src: string;
    dims: ImageDimensions;
  } | null>(null);

  const imageUrl = vehicle.imageUrl;
  const hasValidUrl =
    !!imageUrl &&
    (imageUrl.startsWith("http") ||
      imageUrl.startsWith("/") ||
      imageUrl.startsWith("data:"));
  const hasPhoto = hasValidUrl && failedSrc !== imageUrl;
  const measuredDims =
    measured && measured.src === imageUrl ? measured.dims : null;
  const photoMeta = resolveVehiclePhotoMeta(vehicle, measuredDims);
  const photoSrc = photoMeta.staticImage ?? imageUrl ?? "";
  const isPanel = variant === "panel";
  const mainSizes = isPanel
    ? buildShowroomPanelSizes(photoMeta.isLandscape, photoMeta.width)
    : buildFleetTileSizes(photoMeta.isLandscape, photoMeta.width);
  const isDataUrl =
    typeof photoSrc === "string" && photoSrc.startsWith("data:");

  const handleImageLoad = useCallback(
    (event: SyntheticEvent<HTMLImageElement>) => {
      if (!imageUrl || (photoMeta.width && photoMeta.height)) return;
      const { naturalWidth, naturalHeight } = event.currentTarget;
      if (naturalWidth > 0 && naturalHeight > 0) {
        setMeasured({
          src: imageUrl,
          dims: { width: naturalWidth, height: naturalHeight },
        });
      }
    },
    [imageUrl, photoMeta.height, photoMeta.width],
  );

  const handleImageError = useCallback(() => {
    if (imageUrl) setFailedSrc(imageUrl);
  }, [imageUrl]);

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
        {isPanel ? (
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
        ) : (
          <div className="fleet-tile__backdrop" aria-hidden="true">
            <Image
              src={photoSrc}
              alt=""
              fill
              sizes="64px"
              quality={20}
              loading={priority ? "eager" : "lazy"}
              decoding="async"
              className="fleet-tile__backdrop-img object-cover blur-2xl brightness-[0.6] scale-125"
            />
          </div>
        )}
        <div
          className={
            isPanel
              ? "showroom__media showroom__media--landscape"
              : "fleet-tile__media fleet-tile__media--landscape"
          }
        >
          <div
            className={
              isPanel ? "showroom__photo-box" : "fleet-tile__photo-box"
            }
            style={maxDimsStyle}
          >
            <Image
              src={photoSrc}
              alt={alt}
              fill
              sizes={mainSizes}
              quality={85}
              priority={priority}
              loading={priority ? undefined : "lazy"}
              fetchPriority={priority ? "high" : undefined}
              draggable={isPanel ? false : undefined}
              unoptimized={isDataUrl}
              className={
                isPanel
                  ? "showroom__img showroom__img--contain object-contain object-center"
                  : "fleet-tile__img fleet-tile__img--contain object-contain object-top"
              }
              onLoad={handleImageLoad}
              onError={handleImageError}
            />
          </div>
        </div>
      </>
    );
  }

  return (
    <div className={isPanel ? "showroom__media" : "fleet-tile__media"}>
      {hasPhoto ? (
        isPanel ? (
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
              unoptimized={isDataUrl}
              className="showroom__img"
              onLoad={handleImageLoad}
              onError={handleImageError}
            />
          </div>
        ) : (
          <Image
            src={photoSrc}
            alt={alt}
            fill
            sizes={mainSizes}
            quality={85}
            priority={priority}
            loading={priority ? undefined : "lazy"}
            fetchPriority={priority ? "high" : undefined}
            className="fleet-tile__img"
            onLoad={handleImageLoad}
            onError={handleImageError}
          />
        )
      ) : (
        <VehicleImage
          vehicle={{ ...vehicle, imageUrl: null }}
          className="absolute inset-0 h-full w-full"
        />
      )}
    </div>
  );
}
