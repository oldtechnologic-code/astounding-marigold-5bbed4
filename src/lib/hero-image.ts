/**
 * PHOTOGRAPHIE DU HERO — une seule définition, partagée par le document
 * (`<picture>` dans `hero.tsx`) et par le préchargement du `<head>`
 * (`hero-preload.ts`).
 *
 * Le préchargement portait auparavant une URL fixe (`-1774.avif`) tandis que
 * le `<picture>` en choisissait une autre selon l'écran : les deux URLs
 * divergeaient dès que `sizes` changeait, et la photo partait deux fois. En
 * déclarant `imagesrcset` + `imagesizes` identiques au document, le
 * navigateur choisit la variante finale une seule fois.
 */

export const HERO_WIDTHS = [640, 960, 1280, 1774] as const;

export const HERO_BASE = "/hero/cinema/bmw-sunset";

/**
 * `sizes` décrit la place réelle des pixels utiles : sur téléphone la photo
 * panoramique est recadrée sur ~39 % de sa largeur (voir `--hero-crop-x`),
 * d'où le facteur 400vw.
 */
export const HERO_SIZES = "(min-width: 1024px) 100vw, (min-width: 768px) 200vw, 400vw";

export function heroSrcSet(ext: "avif" | "webp" | "jpg"): string {
  return HERO_WIDTHS.map((w) => `${HERO_BASE}-${w}.${ext} ${w}w`).join(", ");
}
