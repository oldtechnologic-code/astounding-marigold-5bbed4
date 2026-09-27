export const OFFICIAL_BRAND_NAME = "Ahmed Red Cars";

// Logo officiel de la marque tel que fourni (« logonow.png », lettrage foncé
// sur fond blanc) — utilisé pour les surfaces CLAIRES (données structurées
// JSON-LD / moteurs de recherche). La version transparente à lettrage clair
// pour les surfaces d'encre du site est importée en statique depuis
// « @public/ahmed-red-cars-logo.png ».
export const PUBLIC_LOGO_URL = "/ahmed-red-cars-logo.png";

/**
 * Normalise only known public spellings of the agency brand.
 * Domains, emails, file names and unrelated values are intentionally left as-is.
 */
export function normalizeBrandName(value: string | null | undefined): string {
  const trimmed = value?.trim();
  if (!trimmed) return OFFICIAL_BRAND_NAME;

  const compact = trimmed.toLowerCase().replace(/[\s\-_]+/g, "");
  const ahmed = "ahmed";
  const red = "red";
  const car = "car";
  const cars = `${car}s`;
  const afterAhmed = compact.startsWith(ahmed) ? compact.slice(ahmed.length) : null;
  const legacySingular = `${red}${car}`;
  const legacyPlural = `${red}${cars}`;

  if (
    compact === legacySingular ||
    compact === legacyPlural ||
    (afterAhmed !== null &&
      (afterAhmed === legacySingular ||
        afterAhmed === legacyPlural ||
        afterAhmed === cars ||
        afterAhmed === `${legacyPlural}rental${car}`))
  ) {
    return OFFICIAL_BRAND_NAME;
  }

  return trimmed;
}
