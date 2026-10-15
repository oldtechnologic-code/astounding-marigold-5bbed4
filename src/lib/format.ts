/** Formats de base — Agence de location Maroc */

/** Langue d'affichage des dates (par défaut : français, comme avant). */
export type DateLocale = "fr" | "ar" | "en";
const DATE_LOCALES: Record<DateLocale, string> = { fr: "fr-FR", ar: "ar-MA", en: "en-GB" };

export function formatMAD(amount: number | null | undefined, locale: DateLocale = "fr"): string {
  if (amount === null || amount === undefined) return "—";
  // Anglais : séparateur de milliers anglais (6,300), montant toujours suivi de « MAD ».
  if (locale === "en") return `${new Intl.NumberFormat("en-GB", { maximumFractionDigits: 0 }).format(amount)}\u00a0MAD`;
  return new Intl.NumberFormat("fr-MA", {
    style: "currency",
    currency: "MAD",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatNumber(n: number | null | undefined, locale: DateLocale = "fr"): string {
  if (n === null || n === undefined) return "—";
  return new Intl.NumberFormat(locale === "en" ? "en-GB" : "fr-MA").format(n);
}

export function formatDate(date: Date | string | null | undefined, locale: DateLocale = "fr"): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat(DATE_LOCALES[locale], {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(d);
}

export function formatDateShort(date: Date | string | null | undefined, locale: DateLocale = "fr"): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat(DATE_LOCALES[locale], {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(d);
}

export function formatDateTime(date: Date | string | null | undefined, locale: DateLocale = "fr"): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat(DATE_LOCALES[locale], {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export function daysBetween(start: Date | string, end: Date | string): number {
  const s = typeof start === "string" ? new Date(start) : start;
  const e = typeof end === "string" ? new Date(end) : end;
  const diff = e.getTime() - s.getTime();
  return Math.max(1, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}
