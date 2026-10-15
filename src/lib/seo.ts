import type { Metadata } from "next";
import { OFFICIAL_BRAND_NAME } from "@/lib/brand";
import { LOCALES, localizedPath, type RouteLocale } from "@/lib/i18n-routing";

import { SITE_URL, OG_IMAGE } from "@/lib/site-url";
const SITE_NAME = OFFICIAL_BRAND_NAME;

/** Code Open Graph de chaque langue. */
export const OG_LOCALES: Record<RouteLocale, string> = { fr: "fr_MA", ar: "ar_MA", en: "en_GB" };

function absoluteUrl(path: string): string {
  return path === "/" ? SITE_URL : `${SITE_URL}${path}`;
}

/**
 * URL canonique de la page dans sa langue + versions alternatives
 * (hreflang fr, ar, en et x-default → version française, sans préfixe).
 */
export function languageAlternates(path: string, locale: RouteLocale) {
  const page = path || "/";
  return {
    canonical: absoluteUrl(localizedPath(page, locale)),
    languages: {
      fr: absoluteUrl(localizedPath(page, "fr")),
      ar: absoluteUrl(localizedPath(page, "ar")),
      en: absoluteUrl(localizedPath(page, "en")),
      "x-default": absoluteUrl(localizedPath(page, "fr")),
    },
  };
}

export function buildMetadata({
  title,
  description,
  path = "",
  image,
  noIndex = false,
  locale = "fr",
}: {
  title: string;
  description: string;
  path?: string;
  image?: string;
  noIndex?: boolean;
  /** Langue de la page (URL /…, /ar/…, /en/…). */
  locale?: RouteLocale;
}): Metadata {
  const alternates = languageAlternates(path, locale);
  return {
    // « absolute » : le suffixe est déjà là, le gabarit « %s | Ahmed Red Cars »
    // du layout ne doit pas l'ajouter une seconde fois.
    title: { absolute: title.includes(SITE_NAME) ? title : `${title} | ${SITE_NAME}` },
    description,
    alternates,
    openGraph: {
      title,
      description,
      url: alternates.canonical,
      siteName: SITE_NAME,
      locale: OG_LOCALES[locale],
      alternateLocale: LOCALES.filter((l) => l !== locale).map((l) => OG_LOCALES[l]),
      type: "website",
      images: image ? [{ url: image }] : [OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: image ? [image] : [OG_IMAGE.url],
    },
    ...(noIndex ? { robots: { index: false, follow: false } } : {}),
  };
}
