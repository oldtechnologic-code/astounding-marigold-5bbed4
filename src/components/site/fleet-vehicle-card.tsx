"use client";

import Link from "next/link";
import { ArrowRight, Fuel, Settings2, Users } from "lucide-react";
import { VehicleImage, statusLabelFrom } from "@/components/site/vehicle-card";
import { BrandEmblem } from "@/components/site/brand-emblem";
import { useI18n } from "@/components/site/i18n-provider";
import { PriceTag } from "@/components/site/price-tag";
import { formatMAD, formatPlural } from "@/lib/format";
import { fill } from "@/lib/messages";
import { specLabels } from "@/lib/vehicle-labels";
import { isVehicleBookable } from "@/lib/vehicle-status";
import { cn, vehicleSlug } from "@/lib/utils";
import type { PublicVehicle } from "@/lib/types";

/**
 * CARTE VÉHICULE COMPACTE — page « La flotte » uniquement.
 *
 * Pourquoi une carte dédiée : `VehicleCard` sert aussi le carrousel de
 * l'accueil et le showroom, qui ont leur propre mise en page. La flotte
 * reçoit donc SA carte, plus basse (photo 16:10, contenu sur 3 lignes),
 * sans toucher au composant partagé.
 *
 *   ┌────────────────────────────────────┐
 *   │ ● Disponible                        │  photo 16:10
 *   │            photo (object-cover)     │
 *   ├────────────────────────────────────┤
 *   │ Hyundai Tucson              [SUV]   │  nom 20 px + catégorie
 *   │ ⚙ Automatique · 👥 5 · ⛽ Diesel   │  une seule ligne, 13 px
 *   │ dès 600 MAD / jour      [Réserver]  │  prix + pilule encre
 *   └────────────────────────────────────┘
 *
 * Deux présentations :
 *   · `list` (défaut) — la carte complète ci-dessus ;
 *   · `grid`         — photo + nom + prix seuls (2 colonnes sur mobile).
 *
 * La carte ENTIÈRE est cliquable (lien étiré) ; « Réserver » est un
 * second lien, distinct, posé au-dessus. Aucun comportement métier ici :
 * statut, tarif et libellés viennent des mêmes données et traductions.
 */
type FleetCardVehicle = PublicVehicle | Omit<PublicVehicle, "plate">;

export function FleetVehicleCard({
  vehicle,
  view = "list",
  variant = "fleet",
  reserveHref: customReserveHref,
  pricing = null,
  priority = false,
  className,
}: {
  vehicle: FleetCardVehicle;
  view?: "list" | "grid";
  variant?: "fleet" | "results";
  reserveHref?: string;
  pricing?: { dailyRate: number; total?: number; days?: number } | null;
  priority?: boolean;
  className?: string;
}) {
  const { t, locale } = useI18n();
  const labels = specLabels(locale);

  const isResults = variant === "results";
  const bookable = isVehicleBookable(vehicle.status);
  const statusLabel = statusLabelFrom(vehicle.status, t);
  const name = `${vehicle.brand} ${vehicle.model}`;
  const slug = vehicleSlug(vehicle);
  const detailHref = `/vehicules/${slug}`;
  const reserveHref = customReserveHref ?? `/reservation/${slug}`;
  const cardHref = isResults ? (bookable ? reserveHref : detailHref) : detailHref;
  const dailyPrice = pricing?.dailyRate ?? vehicle.category.basePriceDay;

  const specs = [
    { key: "trans", icon: Settings2, label: labels.trans(vehicle.transmission) || vehicle.transmission },
    { key: "seats", icon: Users, label: labels.seats(vehicle.seats) },
    { key: "fuel", icon: Fuel, label: labels.fuel(vehicle.fuelType) || vehicle.fuelType },
  ];

  return (
    <article
      className={cn(
        "fleet-card group",
        isResults && "fleet-card--results",
        !isResults && view === "grid" && "fleet-card--grid",
        !bookable && "is-unavailable",
        className,
      )}
    >
      {/* Lien étiré : toute la carte reste cliquable, un seul arrêt de tabulation. */}
      <Link
        href={cardHref}
        className="fleet-card__link"
        aria-label={isResults ? `${name} — ${formatMAD(dailyPrice, locale)} ${t.home.fleetCardPerDay}` : `${name} — ${statusLabel}`}
      />

      <div className="fleet-card__media">
        <VehicleImage
          vehicle={vehicle}
          className="fleet-card__photo"
          imgClassName="fleet-card__img"
          sizes={
            isResults
              ? "(max-width: 639px) calc(100vw - 72px), (max-width: 1023px) calc(50vw - 52px), 390px"
              : view === "grid"
                ? "(max-width: 639px) 46vw, (max-width: 1023px) 46vw, 30vw"
                : "(max-width: 639px) 92vw, (max-width: 1023px) 46vw, 30vw"
          }
          priority={priority}
          quality={74}
        />

        {isResults ? (
          <>
            <span className="vcard__veil pointer-events-none absolute inset-x-0 bottom-0 z-[2]" aria-hidden="true" />
            <h3 className="vcard__name absolute bottom-[12px] start-[14px] end-[14px] z-[4] m-0 flex items-center gap-2 line-clamp-2">
              <BrandEmblem brand={vehicle.brand} className="vehicle-brand-emblem shrink-0" />
              <span className="min-w-0">{name}</span>
            </h3>
            {!bookable && (
              <span className="fleet-card__status fleet-card__status--unavailable" data-bookable="false">
                <span className="fleet-card__dot" aria-hidden="true" />
                {t.booking.unavailable}
              </span>
            )}
            <span className="fleet-card__cat-overlay">{labels.category(vehicle.category.name)}</span>
          </>
        ) : (
          <span className="fleet-card__status" data-bookable={bookable ? "true" : "false"}>
            <span className="fleet-card__dot" aria-hidden="true" />
            {statusLabel}
          </span>
        )}
      </div>

      <div className="fleet-card__body">
        {!isResults && (
          <div className="fleet-card__top">
            <h3 className="fleet-card__name">
              <BrandEmblem brand={vehicle.brand} className="fleet-card__emblem" />
              <span className="fleet-card__name-text">{name}</span>
            </h3>
            <span className="fleet-card__cat">{labels.category(vehicle.category.name)}</span>
          </div>
        )}

        <ul className="fleet-card__specs" aria-label={t.a11y.specs} lang={labels.lang}>
          {specs.map(({ key, icon: Icon, label }) => (
            <li key={key} className="fleet-card__spec">
              <Icon className="fleet-card__spec-icon" size={16} strokeWidth={1.8} aria-hidden="true" />
              <span>{label}</span>
            </li>
          ))}
        </ul>

        <div className="fleet-card__foot">
          {isResults ? (
            <div className="fleet-card__pricing">
              {/* Prix : MÊME composant que la section « Notre sélection »
                  (`PriceTag`) — montant display noir gras + « / jour ». */}
              <PriceTag amount={dailyPrice} />
              {pricing?.total != null && pricing.days != null && (
                <p className="fleet-card__total tnum">
                  <span>{formatPlural(pricing.days, locale, t.booking.durationDays)}</span>
                  <span className="mx-1.5 text-[hsl(var(--grey-63))]" aria-hidden="true">·</span>
                  <strong className="fleet-card__total-strong">
                    {fill(t.booking.cardTotalTTC, { amount: formatMAD(pricing.total, locale) })}
                  </strong>
                </p>
              )}
            </div>
          ) : (
            <p className="fleet-card__price">
              <span className="fleet-card__from">{t.common.fromShort}</span>{" "}
              <strong className="fleet-card__amount tnum">{formatMAD(dailyPrice, locale)}</strong>{" "}
              <span className="fleet-card__per">{t.home.fleetCardPerDay}</span>
            </p>
          )}

          {bookable ? (
            <Link
              href={reserveHref}
              className="fleet-card__cta btn-primary"
              aria-label={`${t.common.reserve} — ${name}`}
            >
              {t.common.reserve}
              {isResults && <ArrowRight className="rtl-flip h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />}
            </Link>
          ) : (
            <button type="button" className="fleet-card__cta fleet-card__cta--off btn-primary" disabled>
              {t.common.reserve}
              {isResults && <ArrowRight className="rtl-flip h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
