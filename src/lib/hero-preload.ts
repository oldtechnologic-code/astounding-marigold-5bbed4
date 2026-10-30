/**
 * PRÉCHARGEMENTS CRITIQUES DE L'ACCUEIL (LCP + typographie).
 *
 * Deux familles d'URL seulement, jamais de doublon :
 * · l'image du hero, une variante par tranche d'écran — précharger six
 *   URLs ferait télécharger la photo deux fois ;
 * · les polices d'AFFICHAGE, sans lesquelles la première peinture du
 *   titre se ferait dans une autre fonte (donc un décalage visible).
 *   Le latin ne charge pas l'arabe et réciproquement.
 *
 * Les tailles sont sous-ensemblées : 63 Ko (Fraunces roman), 75 Ko
 * (italique), 97 Ko (Amiri), 22 Ko (Manrope).
 */
export interface PreloadSource {
  href: string;
  type: string;
  as: "image" | "font";
  media?: string;
  crossOrigin?: boolean;
}

const IMG = "/hero/cinema/bmw-sunset";

/** Image du hero : 640 px au téléphone (recadrée à ~39 % de sa largeur), 1280 px au-delà. */
export const HERO_IMAGE_PRELOADS: PreloadSource[] = [
  { href: `${IMG}-640.avif`, type: "image/avif", as: "image", media: "(max-width: 767px)" },
  { href: `${IMG}-1280.avif`, type: "image/avif", as: "image", media: "(min-width: 768px)" },
];

const LATIN: PreloadSource[] = [
  { href: "/fonts/fraunces-hero-roman.woff2", type: "font/woff2", as: "font", crossOrigin: true },
  { href: "/fonts/fraunces-hero-italic.woff2", type: "font/woff2", as: "font", crossOrigin: true },
  { href: "/fonts/manrope-hero.woff2", type: "font/woff2", as: "font", crossOrigin: true },
];

const ARABIC: PreloadSource[] = [
  { href: "/fonts/amiri-hero-400.woff2", type: "font/woff2", as: "font", crossOrigin: true },
  { href: "/fonts/readex-ar-hero.woff2", type: "font/woff2", as: "font", crossOrigin: true },
];

export function heroPreloads(locale: "fr" | "ar" | "en"): PreloadSource[] {
  return [...HERO_IMAGE_PRELOADS, ...(locale === "ar" ? ARABIC : LATIN)];
}
