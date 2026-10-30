"use client";

import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { useI18n } from "@/components/site/i18n-provider";
import { TrackedLink } from "@/components/site/tracked-link";
import { formatVehicleDisplayName } from "@/components/site/fleet-vehicle-card";
import { BrandEmblem } from "@/components/site/brand-emblem";
import { formatMAD } from "@/lib/format";
import { specLabels } from "@/lib/vehicle-labels";
import { isVehicleBookable } from "@/lib/vehicle-status";
import { modelPhoto } from "@/lib/model-photo";
import { localizedPath } from "@/lib/i18n-routing";
import { vehicleSlug } from "@/lib/utils";
import type { PublicVehicle } from "@/lib/types";

/**
 * TUILE VÉHICULE — le seul format de véhicule du site
 * ------------------------------------------------------------
 * Utilisée par la flotte et par « véhicules similaires » de la fiche :
 * une photo qui remplit la tuile, un voile bas pour que le nom reste
 * lisible sur n'importe quelle photo, et, sans photo, une plaque
 * typographique (jamais une image inventée ni un rectangle vide).
 *
 * `span` est porté par la classe de grille, pas ici : c'est la grille
 * qui décide des formats alternés.
 */
export function FleetTile({
  vehicle,
  placement,
  priority = false,
  className = "",
}: {
  vehicle: PublicVehicle;
  /** Placement analytics : « flotte » ou « fiche véhicule ». */
  placement: "fleet" | "vehicle";
  priority?: boolean;
  className?: string;
}) {
  const { t, locale } = useI18n();
  const labels = specLabels(locale);
  const name = formatVehicleDisplayName(vehicle.brand, vehicle.model);
  const bookable = isVehicleBookable(vehicle.status);
  const photo = modelPhoto(vehicle);
  const remote = vehicle.imageUrl?.trim() ? vehicle.imageUrl.trim() : null;

  const meta = [labels.category(vehicle.category.name), String(vehicle.year)]
    .filter(Boolean)
    .join(" · ");

  const specs = [labels.trans(vehicle.transmission), labels.seats(vehicle.seats)].filter(Boolean);

  return (
    <TrackedLink
      href={localizedPath(`/vehicules/${vehicleSlug(vehicle)}`, locale)}
      action="vehicle"
      placement={placement}
      extra={vehicle.category.basePriceDay}
      className={`fg-tile${photo || remote ? "" : " fg-tile--plate"} ${className}`.trim()}
      data-unavailable={bookable ? "false" : "true"}
      aria-label={`${name} — ${t.fleet.seeVehicle}`}
    >
      {remote || photo ? (
        <span className="fg-tile__media" aria-hidden="true">
          {remote ? (
            <Image
              src={remote}
              alt=""
              fill
              sizes="(min-width: 1024px) 42vw, (min-width: 640px) 46vw, 92vw"
              className="fg-tile__img"
              priority={priority}
              loading={priority ? "eager" : "lazy"}
              quality={72}
            />
          ) : (
            <Image
              src={photo!}
              alt=""
              fill
              sizes="(min-width: 1024px) 42vw, (min-width: 640px) 46vw, 92vw"
              className="fg-tile__img"
              placeholder="blur"
              priority={priority}
              loading={priority ? "eager" : "lazy"}
            />
          )}
          <span className="fg-tile__veil" />
        </span>
      ) : (
        <span className="fg-tile__crest" aria-hidden="true">
          <BrandEmblem brand={vehicle.brand} />
        </span>
      )}

      <span className="fg-tile__body">
        <span className="fg-tile__text">
          <span className="fg-tile__meta">{meta}</span>
          <span className="fg-tile__name" dir="auto">
            {name}
          </span>
          {specs.length > 0 ? (
            <span className="fg-tile__specs">
              {specs.map((spec) => (
                <span key={spec}>{spec}</span>
              ))}
            </span>
          ) : null}
          <span className="fg-tile__price">
            <small>{t.common.fromShort}</small>
            <strong>{formatMAD(vehicle.category.basePriceDay, locale)}</strong>
            <small>{t.common.perDay}</small>
          </span>
        </span>

        <span className="fg-tile__side">
          {bookable ? (
            <span className="fg-tile__go" aria-hidden="true">
              <ArrowUpRight size={17} strokeWidth={1.8} />
            </span>
          ) : (
            <span className="fg-tile__state">
              <span className="fg-tile__dot" aria-hidden="true" />
              {t.booking.unavailable}
            </span>
          )}
        </span>
      </span>
    </TrackedLink>
  );
}
