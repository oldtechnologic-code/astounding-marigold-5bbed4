"use client";

import { Check } from "lucide-react";
import { FleetSearchForm } from "@/components/site/fleet-search";
import { Reveal } from "@/components/site/reveal";
import { useI18n } from "@/components/site/i18n-provider";

/**
 * CARTE DE RÉSERVATION « TICKET » — coque sombre de l'accueil.
 *
 * Grand bloc noir de la charte (coins très arrondis) : en-tête + badge
 * « Disponibilité en temps réel », indicateur d'étapes sur le noir, puis
 * la carte blanche intérieure (le formulaire, `FleetSearchForm`) et, sous
 * elle, les lignes de réassurance (coches dorées, texte blanc estompé).
 * Aucune donnée ni logique ici : la coque porte la présentation.
 */
export function BookingCard() {
  const { t } = useI18n();
  return (
    <div
      id="reservation"
      className="reservation-widget scroll-mt-[calc(var(--header-h)+1rem)]"
      role="region"
      aria-label={t.booking.title}
    >
      <header className="reservation-widget__header">
        <p className="reservation-widget__title">{t.booking.title}</p>
        <span className="reservation-widget__live">
          <span aria-hidden="true" />{t.hero.live}
        </span>
      </header>
      <FleetSearchForm />
      <Reveal delay={120} variant="line">
        {/* 4 éléments de réassurance : les deux clés i18n portent deux
            phrases chacune, séparées par « · » — le découpage est PUREMENT
            visuel (une coche dorée par phrase), les textes sont intacts. */}
        <ul className="reservation-reassurance" data-booking-cta>
          {t.booking.onboarding.reassurance
            .flatMap((line) => line.split(" · "))
            .map((item) => (
              <li key={item} className="reservation-reassurance__item">
                <Check className="reservation-reassurance__check" size={14} strokeWidth={3} aria-hidden="true" />
                {item}
              </li>
            ))}
        </ul>
      </Reveal>
    </div>
  );
}
