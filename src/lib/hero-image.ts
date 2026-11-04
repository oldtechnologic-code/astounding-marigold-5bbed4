/** Source originale fournie par le client ; un seul fichier sert tous les écrans. */
export const HERO_BASE = "/hero/cinema/genesis-gv70-original";
export const HERO_SIZES = "100vw";
export const HERO_WIDTHS = [5000] as const;

/** Compatibilité pour les consommateurs historiques du helper. */
export function heroSrcSet(_ext: "avif" | "webp" | "jpg"): string {
  return `${HERO_BASE}.jpg 5000w`;
}
