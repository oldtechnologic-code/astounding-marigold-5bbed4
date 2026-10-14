"use client";

import { FleetSearchForm } from "@/components/site/fleet-search";
import { useI18n } from "@/components/site/i18n-provider";

/** Onboarding shell only; the search form owns the existing booking state. */
export function BookingCard() {
  const { t } = useI18n();
  return (
    <div
      id="reservation"
      className="reservation-widget scroll-mt-[calc(var(--header-h)+1rem)]"
      role="region"
      aria-label={t.booking.title}
    >
      <FleetSearchForm />
    </div>
  );
}
