/**
 * CATALOGUE PHOTOGRAPHIQUE DES CATÉGORIES
 * ------------------------------------------------------------
 * Une catégorie affiche une photographie si — et seulement si — un visuel
 * est déclaré ici. Toute catégorie absente du catalogue reçoit la carte
 * éditoriale sans image (noir chaud + filet rouge), sans casser la grille.
 *
 * Pour ajouter un visuel : déposer le fichier dans
 * `public/images/categories/`, au format 2,4:1 (par exemple 1200 × 500),
 * puis ajouter une entrée ci-dessous. Rien d'autre à modifier.
 *
 * Les noms de catégorie viennent de la BASE (table des catégories) : la
 * correspondance se fait sur une forme normalisée (minuscules, sans
 * accents), pour que « Citadine », « CITADINE » ou « citadine » tombent
 * sur la même photo.
 */

export interface CategoryMedia {
  /** Chemin public du visuel. */
  src: string;
  /** Dimensions intrinsèques : elles fixent le ratio et évitent tout CLS. */
  width: number;
  height: number;
}

/** Clé normalisée → visuel. */
const CATEGORY_MEDIA: Record<string, CategoryMedia> = {
  citadine: { src: "/images/categories/citadine.webp", width: 1200, height: 500 },
  suv: { src: "/images/categories/suv.webp", width: 1200, height: 500 },
  premium: { src: "/images/categories/premium.webp", width: 1200, height: 500 },
};

/**
 * RÉSERVÉ — « Notre sélection ».
 * Ce visuel n'est volontairement pas branché sur les cartes de catégorie :
 * il appartient à la section « Notre sélection ».
 */
export const SELECTION_SELTOS: CategoryMedia = {
  src: "/images/categories/selection-seltos.webp",
  width: 1600,
  height: 1067,
};

/** Minuscules, sans accents, sans espaces superflus. */
export function normalizeCategoryKey(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLocaleLowerCase("fr-FR");
}

/** Visuel d'une catégorie, ou `null` si elle n'en a pas encore. */
export function categoryMedia(name: string): CategoryMedia | null {
  return CATEGORY_MEDIA[normalizeCategoryKey(name)] ?? null;
}
