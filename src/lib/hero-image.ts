/**
 * Source de la photographie du premier visuel du carrousel d'accueil.
 *
 * Deux cadrages de la MÊME photo, comme le `<picture>` du composant
 * (`hero-carousel.tsx`) : portrait sur téléphone, panoramique au-delà de
 * 768 px. Aucune autre image n'est préchargée.
 */
export const HERO_BASE = "/images/hero/slide-1-mobile";
export const HERO_WIDE = "/images/hero/slide-1-wide";
export const HERO_SIZES = "100vw";
export const HERO_WIDTHS = [896, 1920] as const;

/** Compatibilité pour les consommateurs historiques du helper. */
export function heroSrcSet(_ext: "avif" | "webp" | "jpg"): string {
  return `${HERO_BASE}.webp 896w, ${HERO_WIDE}.webp 1920w`;
}
