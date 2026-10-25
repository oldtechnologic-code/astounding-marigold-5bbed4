"use client";

import Link from "next/link";
import { ArrowRight, Car, Fuel, Settings2, Users } from "lucide-react";
import { VehicleImage, statusLabelFrom } from "@/components/site/vehicle-card";
import { BrandEmblem, getBrandEmblem } from "@/components/site/brand-emblem";
import { useI18n } from "@/components/site/i18n-provider";
import { PriceTag } from "@/components/site/price-tag";
import { formatMAD, formatPlural } from "@/lib/format";
import { fill } from "@/lib/messages";
import { specLabels } from "@/lib/vehicle-labels";
import { isVehicleBookable } from "@/lib/vehicle-status";
import { cn, vehicleSlug } from "@/lib/utils";
import type { PublicVehicle } from "@/lib/types";

type FleetCardVehicle = PublicVehicle | Omit<PublicVehicle, "plate">;

function normalizeWordCase(word: string): string {
  // Mots purement alphabétiques de 4+ lettres en MAJUSCULES (« OPEL », « CORSA »)
  // passent en casse normale (« Opel », « Corsa ») ; les sigles courts (« BMW »,
  // « GT », « SUV », « i10 », « 208 ») restent intacts.
  if (/^\p{Lu}{4,}$/u.test(word)) {
    return word.charAt(0) + word.slice(1).toLocaleLowerCase();
  }
  return word;
}

export function formatVehicleDisplayName(brand: string, model: string): string {
  const cleanBrand = brand.replace(/\s+/g, " ").trim();
  const cleanModel = model.replace(/\s+/g, " ").trim();
  const resolvedBrand =
    getBrandEmblem(cleanBrand)?.label ?? cleanBrand.split(" ").map(normalizeWordCase).join(" ");
  const formattedModel = cleanModel
    .split(/(\s+|-)/)
    .map((part) => (/^\s+$|^-$/.test(part) ? part : normalizeWordCase(part)))
    .join("");
  return `${resolvedBrand} ${formattedModel}`.trim();
}

export function FleetVehicleCard({
  vehicle,
  view = "list",
  variant = "fleet",
  selected = false,
  available,
  reserveHref: customReserveHref,
  pricing = null,
  priority = false,
  className,
}: {
  vehicle: FleetCardVehicle;
  view?: "list" | "grid";
  variant?: "fleet" | "results";
  selected?: boolean;
  available?: boolean;
  reserveHref?: string;
  pricing?: { dailyRate: number; total?: number; days?: number } | null;
  priority?: boolean;
  className?: string;
}) {
  const { t, locale } = useI18n();
  const labels = specLabels(locale);

  const isResults = variant === "results";
  const bookable = available !== undefined ? available : isVehicleBookable(vehicle.status);
  const statusLabel = statusLabelFrom(vehicle.status, t);
  const name = formatVehicleDisplayName(vehicle.brand, vehicle.model);
  const slug = vehicleSlug(vehicle);
  const detailHref = `/vehicules/${slug}`;
  const reserveHref = customReserveHref ?? `/reservation/${slug}`;
  const cardHref = isResults ? (bookable ? reserveHref : detailHref) : detailHref;
  const dailyPrice = pricing?.dailyRate ?? vehicle.category.basePriceDay;
  const hasPhoto = Boolean(
    vehicle.imageUrl &&
      (vehicle.imageUrl.startsWith("http") ||
        vehicle.imageUrl.startsWith("/") ||
        vehicle.imageUrl.startsWith("data:")),
  );

  const specs = [
    { key: "trans", icon: Settings2, label: labels.trans(vehicle.transmission) || vehicle.transmission },
    { key: "seats", icon: Users, label: labels.seats(vehicle.seats) },
    { key: "fuel", icon: Fuel, label: labels.fuel(vehicle.fuelType) || vehicle.fuelType },
  ];

  return (
    <article
      data-selected={selected ? "true" : undefined}
      data-unavailable={!bookable ? "true" : undefined}
      className={cn(
        "fleet-card group",
        isResults && "fleet-card--results",
        !isResults && view === "grid" && "fleet-card--grid",
        !bookable && "is-unavailable",
        selected && "is-selected",
        className,
      )}
    >
      {/* Lien étiré : toute la carte reste cliquable, un seul arrêt de tabulation. */}
      <Link
        href={cardHref}
        className="fleet-card__link"
        aria-label={
          isResults
            ? `${name} — ${formatMAD(dailyPrice, locale)} ${t.home.fleetCardPerDay}`
            : `${name} — ${statusLabel}`
        }
      />

      <div className="fleet-card__media">
        {isResults && !hasPhoto ? (
          <div className="fleet-card__photo flex items-center justify-center bg-surface-muted" aria-hidden="true">
            <Car className="h-10 w-10 text-foreground-faint/40" strokeWidth={1.5} />
          </div>
        ) : (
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
        )}

        {isResults ? (
          <span className="fleet-card__cat-overlay">{labels.category(vehicle.category.name)}</span>
        ) : (
          <span className="fleet-card__status" data-bookable={bookable ? "true" : "false"}>
            <span className="fleet-card__dot" aria-hidden="true" />
            {statusLabel}
          </span>
        )}
      </div>

      <div className="fleet-card__body">
        {isResults ? (
          <div className="fleet-card__results-lead">
            <div className="fleet-card__results-head">
              <h3 className="fleet-card__name">
                <BrandEmblem brand={vehicle.brand} className="fleet-card__emblem" />
                <span className="fleet-card__name-text">{name}</span>
              </h3>
              {!bookable && (
                <span className="fleet-card__unavailable-pill">
                  <span className="fleet-card__dot" aria-hidden="true" />
                  {t.booking.unavailable}
                </span>
              )}
            </div>

            <ul className="fleet-card__specs" aria-label={t.a11y.specs} lang={labels.lang}>
              {specs.map(({ key, icon: Icon, label }) => (
                <li key={key} className="fleet-card__spec">
                  <Icon className="fleet-card__spec-icon" size={16} strokeWidth={1.8} aria-hidden="true" />
                  <span>{label}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <>
            <div className="fleet-card__top">
              <h3 className="fleet-card__name">
                <BrandEmblem brand={vehicle.brand} className="fleet-card__emblem" />
                <span className="fleet-card__name-text">{name}</span>
              </h3>
              <span className="fleet-card__cat">{labels.category(vehicle.category.name)}</span>
            </div>

            <ul className="fleet-card__specs" aria-label={t.a11y.specs} lang={labels.lang}>
              {specs.map(({ key, icon: Icon, label }) => (
                <li key={key} className="fleet-card__spec">
                  <Icon className="fleet-card__spec-icon" size={16} strokeWidth={1.8} aria-hidden="true" />
                  <span>{label}</span>
                </li>
              ))}
            </ul>
          </>
        )}

        <div className="fleet-card__foot">
          {isResults ? (
            <div className="fleet-card__pricing">
              <PriceTag amount={dailyPrice} />
              {pricing?.total != null && pricing.days != null && (
                <p className="fleet-card__total tnum">
                  <span>{formatPlural(pricing.days, locale, t.booking.durationDays)}</span>
                  <span className="mx-1.5 text-[hsl(var(--grey-63))]" aria-hidden="true">
                    ·
                  </span>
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
              {isResults ? t.booking.unavailable : t.common.reserve}
              {!isResults && null}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
