"use client";

import type { MouseEvent } from "react";
import { ArrowRight } from "lucide-react";
import { useI18n } from "@/components/site/i18n-provider";
import { useBookingSearchOptional } from "@/components/site/fleet-search";
import { DEFAULT_PICKUP_INDEX, locationAt } from "@/lib/content";
import { formatCompactBarRange } from "@/lib/format";

/**
 * BARRE DE RÉSERVATION « VERRE DÉPOLI » — ordinateur (≥ 1024 px).
 *
 * Elle n'invente rien : le lieu de prise en charge et les dates affichés
 * sont ceux du moteur de réservation partagé (`BookingSearchProvider`),
 * lus en direct. Tant que l'utilisateur n'a pas choisi de dates, la barre
 * l'annonce honnêtement (« Choisir vos dates »).
 *
 * Un seul contrôle interactif — un lien d'ancre vers `#reservation`, qui
 * fonctionne sans JavaScript — porte le nom accessible complet
 * (lieu + dates + action). Au clic, le focus est déplacé sur le premier
 * champ du moteur, pour la continuité au clavier.
 */
export function HeroGlassBar() {
  const { t, locale } = useI18n();
  const ctx = useBookingSearchOptional();
  const controller = ctx?.controller;

  const defaultPickup = locationAt(t.booking.pickupLocations, DEFAULT_PICKUP_INDEX);
  /* Le nom COURT du lieu (« Aéroport Rabat-Salé ») tient sur une ligne ;
     le libellé long reste disponible dans le nom accessible. */
  const shortPickup =
    controller?.locationOptions[controller.pickupIdx]?.short ??
    (defaultPickup as { short?: string }).short;
  const pickup = controller?.pickup || defaultPickup;
  const pickupDisplay = shortPickup || pickup;
  const startDate = controller?.startDate ?? "";
  const endDate = controller?.endDate ?? "";
  const hasDates = Boolean(startDate && endDate);
  const dates = hasDates
    ? formatCompactBarRange(startDate, endDate, locale)
    : t.hero.cinema.chooseDates;

  const focusBookingEngine = (event: MouseEvent<HTMLAnchorElement>) => {
    const panel = document.getElementById("reservation");
    if (!panel) return;
    /* On garde la main sur l'ancre : le défilement est fluide (ou immédiat
       sous `prefers-reduced-motion`) et l'URL reste cohérente avec ce qui
       est à l'écran. Le lien fonctionne sans JavaScript. */
    event.preventDefault();
    if (window.location.hash !== "#reservation") {
      window.history.pushState(null, "", "#reservation");
    }
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    panel.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    window.setTimeout(() => {
      const firstField = panel.querySelector<HTMLElement>(
        ".hbb-desktop button:not([disabled]), .hbb-desktop [href], .hbb-desktop input",
      );
      firstField?.focus({ preventScroll: true });
    }, reduceMotion ? 0 : 420);
  };

  return (
    <a
      href="#reservation"
      className="arc-glance"
      onClick={focusBookingEngine}
      aria-label={`${t.hero.cinema.barAria} — ${pickup}, ${dates}`}
    >
      <span className="arc-glance__cell">
        <span className="arc-glance__label">{t.hero.cinema.barLocation}</span>
        <span className="arc-glance__value">{pickupDisplay}</span>
      </span>
      <span className="arc-glance__rule" aria-hidden="true" />
      <span className="arc-glance__cell">
        <span className="arc-glance__label">{t.hero.cinema.barDates}</span>
        <span className="arc-glance__value arc-glance__value--dates tnum" data-empty={!hasDates ? "true" : undefined}>
          {dates}
        </span>
      </span>
      <span className="arc-glance__go" aria-hidden="true">
        <ArrowRight size={17} strokeWidth={2} />
      </span>
    </a>
  );
}
