"use client";

import { FleetSearchForm } from "@/components/site/fleet-search";
import { useI18n } from "@/components/site/i18n-provider";

/**
 * Carte de réservation du héros.
 * Enveloppe uniquement : titre, pastille de disponibilité et formulaire
 * existant (`FleetSearchForm`, inchangé : champs, validation, état, appels).
 * Tout l'habillage (en-tête noir à étoile zellige estompée, bande à
 * double filet, double filet rouge, champs opaques) vit dans
 * `premium-v2.css`, section « Carte de réservation ».
 */
export function BookingCard() {
  const { t } = useI18n();
  return (
    <div
      id="reservation"
      className="booking-card scroll-mt-[calc(var(--header-h)+1rem)] overflow-hidden"
    >
      <div className="booking-card__header">
        <h2 className="booking-card__title">{t.booking.title}</h2>
        <p className="booking-card__live">
          <span className="booking-card__live-dot" aria-hidden="true" />
          {t.hero.live}
        </p>
      </div>
      {/* Bande décorative (simple double filet) entre l'en-tête et le
          formulaire : aucune information, invisible pour les lecteurs
          d'écran. */}
      <div className="booking-card__band" aria-hidden="true" />
      <FleetSearchForm />
    </div>
  );
}
