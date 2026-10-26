"use client";

import { FleetSearchForm } from "@/components/site/fleet-search";
import { useI18n } from "@/components/site/i18n-provider";
import { cn } from "@/lib/utils";

/**
 * CARTE DE RECHERCHE DU HERO — SURFACE CLAIRE ET NEUTRE EN UN SEUL ÉCRAN.
 *
 * En-tête minimaliste (« Disponibilité en temps réel » + point vert),
 * recherche directe lieux + dates/heures, bouton rouge pleine largeur
 * et mention d'annulation gratuite dessous.
 */
export function BookingCard({
  id = "reservation",
  idPrefix = "hero",
  className,
}: {
  id?: string | null;
  idPrefix?: string;
  className?: string;
} = {}) {
  const { t } = useI18n();
  return (
    <div
      id={id ?? undefined}
      data-booking-card=""
      className={cn(
        "reservation-widget reservation-widget--light arc-scroll-anchor",
        className,
      )}
      role="region"
      aria-label={t.booking.title}
    >
      <div className="reservation-widget__header">
        <span className="reservation-widget__live">
          <span className="reservation-widget__live-dot" aria-hidden="true" />
          <span>{t.hero.live}</span>
        </span>
      </div>
      <FleetSearchForm idPrefix={idPrefix} />
    </div>
  );
}
