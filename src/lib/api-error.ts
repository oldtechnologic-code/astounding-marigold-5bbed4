import type { Dictionary, Locale } from "@/lib/messages";

/**
 * Message d'erreur d'une réponse d'API, dans la langue du visiteur.
 * Français : le message du serveur est affiché tel quel (comportement
 * inchangé). Arabe / anglais : le serveur répond en français, on affiche
 * donc l'équivalent du dictionnaire selon le code ou le statut HTTP.
 */
export function apiErrorMessage(
  t: Dictionary,
  locale: Locale,
  status: number,
  data: { error?: unknown; code?: unknown } | null | undefined,
  fallback: string,
): string {
  const serverMessage = data && typeof data.error === "string" ? data.error : "";
  if (locale === "fr") return serverMessage || fallback;
  if (data?.code === "UNAVAILABLE" || status === 409) return t.booking.unavailableMsg;
  if (data?.code === "BLACKLISTED") return t.errors.blacklisted;
  if (status === 429) return t.errors.tooManyRequests;
  if (status === 400 || status === 422) return t.errors.invalidRequest;
  if (status === 404) return t.errors.notFound;
  if (status === 503) return t.errors.serviceUnavailable;
  return fallback;
}
