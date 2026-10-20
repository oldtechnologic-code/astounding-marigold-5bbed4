"use client";

import { useEffect } from "react";
import { Check } from "lucide-react";
import { FleetSearchForm } from "@/components/site/fleet-search";
import { Reveal } from "@/components/site/reveal";
import { useI18n } from "@/components/site/i18n-provider";

/**
 * CARTE DE RÉSERVATION « TICKET » — VERSION CLAIRE.
 *
 * Feuille claire de la section (gris de la charte, coins arrondis,
 * chevauchement du héros) : en-tête + badge « Disponibilité en temps
 * réel », indicateur d'étapes directement sur le fond clair, puis la
 * carte blanche intérieure (le formulaire, `FleetSearchForm`) et, sous
 * elle, la réassurance compacte (grille 2×2, coches bordeaux).
 * Aucune donnée ni logique ici : la coque porte la présentation.
 */

/**
 * CALAGE DES ENCOCHES — présentation uniquement.
 * Les encoches du séparateur sont de vraies découpes transparentes de la
 * carte (mask-image : deux radial-gradients, voir booking-onboarding.css) ;
 * ce bloc mesure la position verticale du pointillé dans la carte et la
 * publie en `--notch-y` pour aligner les découpes dessus. Aucune donnée
 * de formulaire n'est lue ni modifiée.
 */
function useNotchAlignment() {
  useEffect(() => {
    const ticket = document.querySelector<HTMLElement>("#reservation .booking-onboarding__ticket");
    const perf = ticket?.querySelector<HTMLElement>(".booking-onboarding__perf");
    if (!ticket || !perf) return;
    const sync = () => {
      const y = perf.getBoundingClientRect().top - ticket.getBoundingClientRect().top;
      ticket.style.setProperty("--notch-y", `${Math.round(y)}px`);
    };
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(ticket);
    observer.observe(perf);
    // Changement d'étape (contenu remplacé) : recalage immédiat.
    const mutations = new MutationObserver(sync);
    mutations.observe(ticket, { childList: true, subtree: true });
    window.addEventListener("resize", sync);
    return () => {
      observer.disconnect();
      mutations.disconnect();
      window.removeEventListener("resize", sync);
    };
  }, []);
}

export function BookingCard() {
  const { t } = useI18n();
  useNotchAlignment();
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
            visuel (une coche bordeaux par phrase), les textes sont intacts. */}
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
