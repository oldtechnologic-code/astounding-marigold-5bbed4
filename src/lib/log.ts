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

import { redact } from "./redact";

export type LogLevel = "info" | "warn" | "error" | "critical";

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

  // Étape 5 — observabilité : un log "critical" (NOTIFY_ALL_FAILED,
  // REMINDER_DEDUPE_UNAVAILABLE…) déclenche aussi un événement Sentry
  // (tag "code" + référence), en plus — jamais à la place — du log console
  // ci-dessus, qui reste strictement identique. Import dynamique pour ne
  // jamais charger @sentry/nextjs tant qu'aucun log critical ne survient,
  // et pour que l'absence/échec du module ne puisse jamais faire échouer
  // logEvent (best-effort, ne bloque jamais l'appelant : logEvent reste
  // synchrone, cet appel n'est pas attendu).
  if (level === "critical") {
    import("./sentry")
      .then(({ captureCriticalLog }) => captureCriticalLog(code, entry))
      .catch(() => {
        // Ignoré : un échec d'envoi Sentry ne doit jamais remonter ici.
      });
  }
}
