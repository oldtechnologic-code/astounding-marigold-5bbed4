"use client";

import Link from "next/link";
import Image from "next/image";
import heroArcWide from "@public/hero-arc-wide.jpg";
import { ChevronLeft } from "lucide-react";
import { useI18n } from "@/components/site/i18n-provider";
import { specLabels } from "@/components/site/vehicle-card";
import { vehicleSlug } from "@/lib/utils";
import { formatMAD } from "@/lib/format";
import { VehicleImage } from "@/components/site/vehicle-card";
import type { PublicVehicle } from "@/lib/types";

/**
 * Bandeau de la page réservation — photo de référence, voile d'encre,
 * hiérarchie : retour → titre → métadonnées réelles du véhicule.
 */
export function ReservationHero({ vehicle }: { vehicle: PublicVehicle }) {
  const { t, locale } = useI18n();
  return (
    <div className="relative overflow-hidden bg-ink text-ivory">
      {/* Bandeau au-dessus de la ligne de flottaison : prioritaire,
          AVIF/WebP responsive, placeholder flou sur fond d'encre. */}
      <Image
        src={heroArcWide}
        alt={t.a11y.reservationHeroAlt}
        fill
        priority
        fetchPriority="high"
        quality={70}
        sizes="100vw"
        placeholder="blur"
        className="absolute inset-0 h-full w-full object-cover object-center opacity-70"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-black/92 via-black/70 to-black/40" aria-hidden="true" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/40" aria-hidden="true" />
      <div className="absolute inset-x-0 top-0 h-0.5 rule-duo--night opacity-90" aria-hidden="true" />

      <div className="relative mx-auto max-w-7xl px-4 pt-[calc(var(--header-h)+1.75rem)] pb-6 sm:px-6 sm:pt-[calc(var(--header-h)+2.25rem)] sm:pb-7 lg:px-8 lg:pt-[calc(var(--header-h)+2.75rem)] lg:pb-8 xl:px-10 2xl:max-w-[90rem] 2xl:px-12">
        <Link
          href={`/vehicules/${vehicleSlug(vehicle)}`}
          className="group mb-5 inline-flex items-center gap-1.5 text-[13px] font-medium text-ivory/70 transition-colors duration-300 hover:text-white"
        >
          <ChevronLeft className="rtl-flip h-4 w-4 transition-transform duration-300 group-hover:-translate-x-0.5" /> {t.common.back}
        </Link>
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <p className="mb-3 inline-flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-gold">
              <span className="h-px w-7 bg-ink/60" aria-hidden="true" />
              {t.booking.eyebrow}
            </p>
            <h1 className="font-display text-page-title font-normal tracking-display text-balance text-white">
              {t.booking.title} · {vehicle.brand} {vehicle.model}
            </h1>
            <p className="mt-3 text-[13.5px] tabular-nums text-ivory/65">
              {specLabels(locale).category(vehicle.category.name)} · {vehicle.year} · {formatMAD(vehicle.category.basePriceDay, locale)}
              <span className="text-ivory/45"> {t.common.perDay}</span>
            </p>
          </div>
          <div className="hidden w-52 shrink-0 overflow-hidden rounded-xl border border-white/15 bg-white/5 shadow-deep sm:block">
            <VehicleImage vehicle={vehicle} className="aspect-[16/9] w-full" sizes="208px" />
          </div>
        </div>
      </div>
    </div>
  );
}
