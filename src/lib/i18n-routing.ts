/**
 * Langue portée par l'URL.
 *   fr (langue par défaut) : URL sans préfixe — /vehicules
 *   ar, en               : URL préfixée     — /ar/vehicules, /en/vehicules
 * Une URL sans préfixe affiche la langue mémorisée (cookie `arc_lang`),
 * sinon le français : réécriture interne par le middleware, jamais de
 * redirection selon la langue du navigateur.
 * Module pur (aucune dépendance) : utilisable par le middleware (edge),
 * le serveur et le client.
 */
export const LOCALES = ["fr", "ar", "en"] as const;
export type RouteLocale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: RouteLocale = "fr";
export const PREFIXED_LOCALES: readonly RouteLocale[] = ["ar", "en"];
export const LOCALE_COOKIE = "arc_lang";

export function isLocale(value: string | null | undefined): value is RouteLocale {
  return value === "fr" || value === "ar" || value === "en";
}

/** Langue explicitement portée par le chemin (« /en/… » → "en"), sinon null. */
export function localeFromPath(pathname: string | null | undefined): RouteLocale | null {
  const first = (pathname ?? "/").split("/")[1];
  return first === "ar" || first === "en" ? first : null;
}

/** Chemin sans préfixe de langue : « /en/vehicules » → « /vehicules », « /en » → « / ». */
export function stripLocale(pathname: string | null | undefined): string {
  const path = pathname || "/";
  const locale = localeFromPath(path);
  if (!locale) return path;
  const rest = path.slice(locale.length + 1);
  return rest === "" ? "/" : rest;
}

/** Chemin public d'une page dans une langue : fr → sans préfixe ; ar / en → préfixé. */
export function localizedPath(path: string, locale: RouteLocale): string {
  const clean = stripLocale(path.startsWith("/") ? path : `/${path}`);
  if (locale === DEFAULT_LOCALE) return clean;
  return clean === "/" ? `/${locale}` : `/${locale}${clean}`;
}

/** Langue d'un segment [lang] (repli : français). */
export function toRouteLocale(lang: string | null | undefined): RouteLocale {
  return isLocale(lang) ? lang : DEFAULT_LOCALE;
}
