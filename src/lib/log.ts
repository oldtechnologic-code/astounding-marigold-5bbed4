/**
 * Journal d'événements structuré — une ligne JSON par événement.
 *
 * Conçu pour rendre observables les échecs « best-effort » (notifications,
 * emails, WhatsApp, audit, signature, images) SANS jamais faire échouer
 * l'opération métier qu'ils accompagnent.
 *
 * Champs émis : timestamp (ISO 8601 UTC), level, code, puis les champs
 * propres à l'événement (reference, context, error, vehicleId…).
 *
 * CONFIDENTIALITÉ — aucune donnée personnelle ne doit figurer dans les logs :
 * chaque champ chaîne passe par redact(), qui masque les adresses email, les
 * numéros de téléphone (≥ 9 chiffres, formats +212…/06…/espacés) et les
 * data-URL base64 (signatures), puis tronque à 500 caractères. La réduction
 * est automatique : un message d'erreur en amont qui contiendrait un email
 * ou un téléphone est masqué avant écriture.
 */

export type LogLevel = "info" | "warn" | "error" | "critical";

/** Longueur maximale d'un champ chaîne dans le log (le reste est tronqué). */
const MAX_FIELD_LENGTH = 500;
/** Séquence de chiffres (avec séparateurs tolérés) au-delà de laquelle on  */
const PHONE_DIGIT_THRESHOLD = 9;

/** Masque les données personnelles d'une chaîne. */
function redact(value: string): string {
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

/** Message d'erreur court et sûr (jamais l'objet complet). */
export function errorMessage(e: unknown): string {
  if (e instanceof Error) return e.message;
  return String(e);
}

/**
 * Émet un événement structuré sur une seule ligne JSON.
 *
 * Exemple :
 *   logEvent("NOTIFY_EMAIL_FAILED", "error", {
 *     reference: "RES-2026-AB12CD34",
 *     context: "reservation-confirmation",
 *     error: "Resend HTTP 401",
 *   });
 */
export function logEvent(
  code: string,
  level: LogLevel,
  fields: Record<string, unknown> = {}
): void {
  const entry: Record<string, unknown> = {
    timestamp: new Date().toISOString(),
    level,
    code,
    ...fields,
  };
  for (const key of Object.keys(entry)) {
    if (typeof entry[key] === "string") {
      entry[key] = redact(entry[key] as string);
    }
  }
  const line = JSON.stringify(entry);
  if (level === "error" || level === "critical") {
    console.error(line);
  } else if (level === "warn") {
    console.warn(line);
  } else {
    console.log(line);
  }
}
