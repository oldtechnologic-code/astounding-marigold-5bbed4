"use client";

import { useRouter } from "next/navigation";
import { BackButton } from "@/components/site/back-button";
import { formatVehicleDisplayName } from "@/components/site/fleet-vehicle-card";
import { useI18n } from "@/components/site/i18n-provider";
import { vehicleSlug } from "@/lib/utils";
import type { PublicVehicle } from "@/lib/types";

/**
 * Bandeau réservation — version réduite sans répétition.
 * Garde `BackButton` (thème sombre, variante haute) + titre « Réserver · Opel Corsa ».
 */
export function ReservationHero({ vehicle }: { vehicle: PublicVehicle }) {
  const { t } = useI18n();
  const router = useRouter();
  const displayName = formatVehicleDisplayName(vehicle.brand, vehicle.model);
  const fallbackHref = `/vehicules/${vehicleSlug(vehicle)}`;

  const handleBack = () => {
    if (typeof window !== "undefined") {
      const hasStepParam = new URLSearchParams(window.location.search).has("step");
      const sameOriginReferrer =
        Boolean(document.referrer) && document.referrer.startsWith(window.location.origin);
      if (!hasStepParam && sameOriginReferrer && window.history.length > 1) {
        router.back();
        return;
      }
    }
    router.push(fallbackHref);
  };

  return (
    <div className="relative overflow-hidden bg-ink text-ivory">
      <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/70 to-black/50" aria-hidden="true" />
      <div className="absolute inset-x-0 top-0 h-0.5 rule-duo--night opacity-90" aria-hidden="true" />

      <div className="relative mx-auto flex max-w-7xl flex-col items-start px-4 pt-[var(--header-bottom,var(--header-h))] pb-5 sm:px-6 sm:pb-6 lg:px-8 lg:pb-7 xl:px-10 2xl:max-w-[90rem] 2xl:px-12">
        <BackButton
          variant="top"
          theme="dark"
          onClick={handleBack}
          ariaLabel={`${t.common.back} — ${displayName}`}
        />
        <p className="mb-2.5 inline-flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--title-on-dark)]">
          <span className="h-px w-7 shrink-0 bg-brand-text-on-dark/70" aria-hidden="true" />
          {t.booking.eyebrow}
        </p>
        <h1 className="font-display text-page-title font-semibold tracking-display text-balance text-white">
          {t.booking.title} · {displayName}
        </h1>
      </div>
    </div>
  );
}
