import { HERO_BASE, HERO_SIZES, heroSrcSet } from "@/lib/hero-image";

/**
 * PRÉCHARGEMENT DU LCP DE L'ACCUEIL.
 *
 * Une seule ressource : la photographie du hero, avec le MÊME
 * `imagesrcset` / `imagesizes` que le `<picture>` du document — donc la même
 * variante retenue des deux côtés, sans double téléchargement.
 *
 * Aucune police n'est préchargée : le hero utilise les familles uniques du
 * site (`@fontsource`, `font-display: swap`). Précharger leurs anciennes
 * copies dédiées plaçait 160 ko de doublons devant la photo, sans rien
 * gagner à la première peinture.
 */

export interface PreloadSource {
  href: string;
  type: string;
  as: "image" | "font";
  media?: string;
  crossOrigin?: boolean;
  /** `high` réservé à l'image du LCP ; les polices passent en priorité auto. */
  priority?: "high";
  /** Mêmes `imagesrcset` / `imagesizes` que le `<picture>` du document. */
  imageSrcSet?: string;
  imageSizes?: string;
}

export const HERO_IMAGE_PRELOADS: PreloadSource[] = [
  {
    href: `${HERO_BASE}-1774.avif`,
    type: "image/avif",
    as: "image",
    priority: "high",
    imageSrcSet: heroSrcSet("avif"),
    imageSizes: HERO_SIZES,
  },
];

/** Seule l'image du hero est préchargée. */
export function heroPreloads(locale: "fr" | "ar" | "en"): PreloadSource[] {
  void locale;
  return HERO_IMAGE_PRELOADS;
}
