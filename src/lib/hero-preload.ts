import { HERO_BASE } from "@/lib/hero-image";

/**
 * PRÉCHARGEMENT DU LCP DE L'ACCUEIL.
 *
 * Une seule ressource : la photographie fournie par le client,
 * préchargée depuis la même URL que celle du document.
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
    href: `${HERO_BASE}.jpg`,
    type: "image/jpeg",
    as: "image",
    priority: "high",
  },
];

/** Seule l'image du hero est préchargée. */
export function heroPreloads(locale: "fr" | "ar" | "en"): PreloadSource[] {
  void locale;
  return HERO_IMAGE_PRELOADS;
}
