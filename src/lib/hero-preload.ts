import { HERO_BASE, HERO_WIDE, HERO_SIZES } from "@/lib/hero-image";

/**
 * PRÉCHARGEMENT DU LCP DE L'ACCUEIL.
 *
 * Une seule photographie, deux cadrages : le portrait du premier visuel
 * du carrousel (téléphone) et son cadrage panoramique (≥ 768 px). Ce sont
 * exactement les URL du `<picture>` de `hero-carousel.tsx` — aucun
 * doublon téléchargé.
 *
 * Aucune police n'est préchargée : le site utilise les familles uniques
 * servies localement (`@fontsource`, `font-display: swap`).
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
    href: `${HERO_BASE}.webp`,
    type: "image/webp",
    as: "image",
    media: "(max-width: 767px)",
    priority: "high",
    imageSizes: HERO_SIZES,
  },
  {
    href: `${HERO_WIDE}.webp`,
    type: "image/webp",
    as: "image",
    media: "(min-width: 768px)",
    priority: "high",
    imageSizes: HERO_SIZES,
  },
];

/** Seule l'image du hero est préchargée. */
export function heroPreloads(locale: "fr" | "ar" | "en"): PreloadSource[] {
  void locale;
  return HERO_IMAGE_PRELOADS;
}
