export const OFFICIAL_BRAND_NAME = "Ahmed Red Cars";

// Cette URL publique sert aux données structurées (JSON-LD / moteurs de
// recherche) ; les composants du site importent le même fichier en statique
// depuis « @public/ahmed-red-cars-logo-officiel.png » (PNG 32 bits
// transparent ; voiture extraite de « a_Logo_version_profess.jpeg » et
// typographie du lockup reconstruite par `scripts/redesign-logo-typography.py`).
export const PUBLIC_LOGO_URL = "/ahmed-red-cars-logo-officiel.png";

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
