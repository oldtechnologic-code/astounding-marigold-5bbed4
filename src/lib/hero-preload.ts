import {
  HERO_DESKTOP_SRCSET,
  HERO_MOBILE_SRCSET,
} from "@/lib/hero-image";

export interface PreloadSource {
  href: string;
  type: string;
  as: "image" | "font";
  media?: string;
  crossOrigin?: boolean;
  priority?: "high";
  imageSrcSet?: string;
  imageSizes?: string;
}

/** Mutually exclusive responsive preloads mirror the picture's source sets. */
export const HERO_IMAGE_PRELOADS: PreloadSource[] = [
  {
    href: "/hero/cinema/genesis-gv70-mobile.jpg",
    type: "image/jpeg",
    as: "image",
    media: "(max-width: 767px)",
    priority: "high",
    imageSrcSet: HERO_MOBILE_SRCSET,
    imageSizes: "100vw",
  },
  {
    href: "/hero/cinema/genesis-gv70-desktop-1600.jpg",
    type: "image/jpeg",
    as: "image",
    media: "(min-width: 768px)",
    priority: "high",
    imageSrcSet: HERO_DESKTOP_SRCSET,
    imageSizes: "100vw",
  },
];

export function heroPreloads(_locale: "fr" | "ar" | "en"): PreloadSource[] {
  return HERO_IMAGE_PRELOADS;
}
