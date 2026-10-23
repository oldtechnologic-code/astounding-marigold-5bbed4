"use client";

import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { useI18n } from "@/components/site/i18n-provider";
import { vehicleSlug } from "@/lib/utils";
import type { PublicVehicle } from "@/lib/types";

/**
 * Bandeau réservation — version réduite sans répétition.
 * Garde Back + titre "Réserver · Peugeot 208", supprime le sous-titre
 * qui dupliquait catégorie/année/prix (déjà en carte compacte).
 * Le label ONLINE BOOKING est aligné à gauche avec trait décoratif.
 */
export function ReservationHero({ vehicle }: { vehicle: PublicVehicle }) {
  const { t } = useI18n();
  return (
    <div className="relative overflow-hidden bg-ink text-ivory">
      {/* Lame d'encre réduite — sans photo grande */}
      <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/70 to-black/50" aria-hidden="true" />
      <div className="absolute inset-x-0 top-0 h-0.5 rule-duo--night opacity-90" aria-hidden="true" />

      <div className="relative mx-auto max-w-7xl px-4 pt-[calc(var(--header-h)+1.25rem)] pb-5 sm:px-6 sm:pt-[calc(var(--header-h)+1.5rem)] sm:pb-6 lg:px-8 lg:pt-[calc(var(--header-h)+1.75rem)] lg:pb-7 xl:px-10 2xl:max-w-[90rem] 2xl:px-12">
        <Link
          href={`/vehicules/${vehicleSlug(vehicle)}`}
          className="group mb-4 inline-flex min-h-[44px] items-center gap-1.5 text-[13px] font-medium text-ivory/70 transition-colors duration-300 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 focus-visible:ring-offset-2 focus-visible:ring-offset-black"
        >
          <ChevronLeft className="rtl-flip h-4 w-4 shrink-0 transition-transform duration-300 group-hover:-translate-x-0.5" /> {t.common.back}
        </Link>
        {/* Label ONLINE BOOKING — mêmes marges que le reste, trait décoratif aligné à gauche */}
        <p className="mb-2.5 inline-flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--title-on-dark)]">
          <span className="h-px w-7 shrink-0 bg-gold/60" aria-hidden="true" />
          {t.booking.eyebrow}
        </p>
        <h1 className="font-display text-page-title font-semibold tracking-display text-balance text-white">
          {t.booking.title} · {vehicle.brand} {vehicle.model}
        </h1>
        {/* Sous-titre supprimé — infos déjà dans carte compacte */}
      </div>
    </div>
  );
}
