/**
 * Masquage des données personnelles dans une chaîne — logique centrale
 * partagée par src/lib/log.ts (journal applicatif) et src/lib/sentry.ts
 * (suivi d'erreurs serveur, étape 5).
 *
 * Masque les adresses email, les numéros de téléphone (≥ 9 chiffres,
 * formats +212…/06…/espacés) et les data-URL base64 (signatures), puis
 * tronque à MAX_FIELD_LENGTH caractères.
 *
 * Extrait tel quel de src/lib/log.ts (étape 5) : comportement inchangé,
 * uniquement déplacé pour être réutilisable sans dépendance circulaire
 * entre log.ts et sentry.ts.
 */

/** Longueur maximale d'un champ chaîne (le reste est tronqué). */
export const MAX_FIELD_LENGTH = 500;
/** Nombre de chiffres à partir duquel une séquence est traitée comme un téléphone. */
export const PHONE_DIGIT_THRESHOLD = 9;

/** Masque les données personnelles d'une chaîne. */
export function redact(value: string): string {
  let out = value
    // Data-URL base64 (ex : signature électronique) — jamais dans les logs.
    .replace(/data:[a-z0-9.+-]+\/[a-z0-9.+-]+;base64,[A-Za-z0-9+/=]+/gi, "[contenu redacté]")
    // Adresses email.
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "[email redacté]");
  // Numéros de téléphone : séquences de chiffres/séparateurs d'au moins
  // PHONE_DIGIT_THRESHOLD chiffres (+212 6…, 06…, 00212…). Les deux-points
  // sont exclus pour ne pas confondre un horodatage (10:00:00) avec un
  // numéro ; une référence type "RES-2026-0101" (8 chiffres) est préservée.
  out = out.replace(/\+?[\d\s().-]{9,}/g, (match) => {
    const digits = match.replace(/\D/g, "").length;
    return digits >= PHONE_DIGIT_THRESHOLD ? "[téléphone redacté]" : match;
  });
  if (out.length > MAX_FIELD_LENGTH) {
    out = `${out.slice(0, MAX_FIELD_LENGTH)}…`;
  }
  return out;
}
