export const OFFICIAL_BRAND_NAME = "Ahmed Red Cars";

// Nouveau logo fourni par la marque. L'URL signée est conservée ici afin que
// tous les points d'affichage du site (en-tête, pied de page et sections)
// utilisent exactement le même fichier.
export const PUBLIC_LOGO_URL =
  "https://d2z0o16i8xm8ak.cloudfront.net/web/direct-files/32eeee297dd5f68681ad6588d139d884/857156f1-e6f0-4de2-98cc-b6e5c6b55f07/e73427d3.png?Policy=eyJTdGF0ZW1lbnQiOlt7IlJlc291cmNlIjoiaHR0cHM6Ly9kMnowbzE2aTh4bThhay5jbG91ZGZyb250Lm5ldC93ZWIvZGlyZWN0LWZpbGVzLzMyZWVlZTI5N2RkNWY2ODY4MWFkNjU4OGQxMzlkODg0Lzg1NzE1NmYxLWU2ZjAtNGRlMi05OGNjLWI2ZTVjNmI1NWYwNy9lNzM0MjdkMy5wbmc~KiIsIkNvbmRpdGlvbiI6eyJEYXRlTGVzc1RoYW4iOnsiQVdTOkVwb2NoVGltZSI6MTc5MTEzNDEyN319fV19&Signature=JJZDTehsNa-Y6RYsAaL3SGTVVeOkncBRv1LEuJQvowehC95ni1UM~n6h-RQso-rmmX~1kT9XHm75LFe5E7bLSY4j3pB00o4iw5kOlhH1phKy7-AnCjbFbP2jw8~ZmA5VyLpFRiaVZFF1kYSmJRMhxRYJME3LCfwvBg2HFXG1y7oKmZBzlTcLKndcE4pIjzNzd2-hkMtd6PshF5~zM9Xvs6AkN9RBEK3w6dGPm9qbs5vQRZ5lwod82fkre08IeGIFJk0ctZ9Oz2MwWyJ4AQagI-bg4M0aMdkpgQJlM4zdM7~Hiy894I78WB7GjxCtWvaL38O~586Y3g5DGBG1jIQJOw__&Key-Pair-Id=K1BF7XGXAIMYNX";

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
