export const OFFICIAL_BRAND_NAME = "Ahmed Red Cars";

// Cette URL publique sert aux données structurées (JSON-LD / moteurs de
// recherche) ; les composants du site importent le même fichier en statique
// depuis « @public/fertugf-transparent.png » (PNG 32 bits transparent
// détouré depuis « /fertugf.png » — coupé rouge, mot-symbole
// « Ahmed Red Cars » et ligne secondaire « RENTAL CAR »).
export const PUBLIC_LOGO_URL = "/fertugf-transparent.png";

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
