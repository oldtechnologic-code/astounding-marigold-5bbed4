/** Formats de base — Agence de location Maroc */

/** Langue d'affichage des dates (par défaut : français, comme avant). */
export type DateLocale = "fr" | "ar" | "en";
const DATE_LOCALES: Record<DateLocale, string> = { fr: "fr-FR", ar: "ar-MA", en: "en-GB" };

export interface PluralForms {
  zero: string;
  one: string;
  two: string;
  few: string;
  many: string;
  other: string;
}

export function formatPlural(count: number, locale: DateLocale, forms: PluralForms): string {
  const category = new Intl.PluralRules(locale).select(count);
  const template = forms[category] ?? forms.other;
  return template.replace("{n}", formatNumber(count, locale));
}

export function formatDateShortMonth(dateStr: string | null | undefined, locale: DateLocale = "fr"): string {
  if (!dateStr) return "—";
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return dateStr;
  const utc = new Date(Date.UTC(y, m - 1, d));
  return new Intl.DateTimeFormat(DATE_LOCALES[locale], {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(utc);
}

/**
 * Format court pour la barre Hero : omet l'année si elle correspond à l'année
 * courante (« 28 oct. », « 28 Oct », « 28 أكتوبر ») et l'affiche sinon
 * (« 5 janv. 2027 »).
 */
export function formatCompactBarDate(
  dateStr: string | null | undefined,
  locale: DateLocale = "fr",
  referenceYear: number = new Date().getUTCFullYear()
): string {
  if (!dateStr) return "—";
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return dateStr;
  const utc = new Date(Date.UTC(y, m - 1, d));
  const sameYear = y === referenceYear;
  return new Intl.DateTimeFormat(
    DATE_LOCALES[locale],
    sameYear
      ? { day: "numeric", month: "short", timeZone: "UTC" }
      : { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }
  ).format(utc);
}

export function formatCompactBarRange(
  startStr: string,
  endStr: string,
  locale: DateLocale = "fr",
  referenceYear?: number
): string {
  const arrow = locale === "ar" ? "←" : "→";
  return `${formatCompactBarDate(startStr, locale, referenceYear)} ${arrow} ${formatCompactBarDate(endStr, locale, referenceYear)}`;
}

export function formatMAD(amount: number | null | undefined, locale: DateLocale = "fr"): string {
  if (amount === null || amount === undefined) return "—";
  const numberLocale = locale === "en" ? "en-GB" : locale === "ar" ? "ar-MA" : "fr-FR";
  const formatted = new Intl.NumberFormat(numberLocale, { maximumFractionDigits: 0 }).format(amount);
  return locale === "ar" ? `${formatted}\u00a0د.م.` : `${formatted}\u00a0MAD`;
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
