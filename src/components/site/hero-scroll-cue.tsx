"use client";

import { ChevronDown } from "lucide-react";
import { useI18n } from "@/components/site/i18n-provider";
import "./hero-scroll-cue.css";

/**
 * Indicateur « Découvrir » du hero.
 *
 * Petit bouton discret (cercle + flèche descendante + étiquette) placé dans
 * le flux, sous la ligne de prix de chaque slide. Les slides inactives sont
 * `inert` + `visibility: hidden`, donc un seul exemplaire est visible et
 * interactif à la fois.
 *
 * - Vrai `<button>` avec `aria-label` traduit (`t.hero.scrollCue`).
 * - Au clic/tap : défilement fluide vers `#reservation`, la section qui
 *   suit immédiatement le hero (barre de recherche desktop, puis contenu
 *   principal : réassurance et flotte sur mobile).
 * - Le fondu de disparition au scroll est piloté par `data-scrolled` sur
 *   la section `.hero-slider` (voir `hero-slider.tsx`).
 * - Mouvement réduit : aucune animation (voir `hero-scroll-cue.css`).
 */
export function HeroScrollCue() {
  const { t } = useI18n();

  const scrollToNextSection = () => {
    const target = document.getElementById("reservation");
    if (!target) return;
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    target.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "start",
    });
    if (window.location.hash !== "#reservation") {
      window.history.pushState(null, "", "#reservation");
    }
  };

  return (
    <button
      type="button"
      className="hero-scroll-cue"
      aria-label={t.hero.scrollCue.ariaLabel}
      onClick={scrollToNextSection}
    >
      <span className="hero-scroll-cue__circle" aria-hidden="true">
        <ChevronDown size={16} strokeWidth={2.2} />
      </span>
      <span className="hero-scroll-cue__label">{t.hero.scrollCue.label}</span>
    </button>
  );
}
