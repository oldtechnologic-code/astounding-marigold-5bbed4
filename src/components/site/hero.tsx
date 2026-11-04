"use client";

import { HomeHeroCarousel } from "@/components/site/hero-carousel";

/**
 * HERO D'ACCUEIL — carrousel de trois slides (restauré).
 *
 * Le composant vit dans `hero-carousel.tsx` (+ `hero-carousel.css`) : il
 * reprend l'ancien carrousel `hero-slider.tsx` d'avant suppression —
 * trois visuels, compteur « 01 / 03 », ligne de lieu, pastilles, carte
 * blanche de réservation, WhatsApp rond (statique), « Voir la flotte »,
 * points de progression et indicateur « Découvrir ».
 *
 * Ce module reste le point d'entrée (`HomepageHero`) utilisé par
 * `sections.tsx` et la page d'accueil : aucun autre fichier de la page
 * n'a besoin de changer.
 */
export function HomepageHero() {
  return <HomeHeroCarousel />;
}
