import type { Metadata } from "next";
import { OFFICIAL_BRAND_NAME } from "@/lib/brand";

import { SITE_URL, OG_IMAGE } from "@/lib/site-url";
const SITE_NAME = OFFICIAL_BRAND_NAME;

export function buildMetadata({
  title,
  description,
  path = "",
  image,
  noIndex = false,
}: {
  title: string;
  description: string;
  path?: string;
  image?: string;
  noIndex?: boolean;
}): Metadata {
  const url = `${SITE_URL}${path}`;
  return {
    title: title.includes(SITE_NAME) ? title : `${title} | ${SITE_NAME}`,
    description,
    // Langue choisie côté client (cookie `arc_lang`), une seule URL par page :
    // le HTML servi est en français, d'où fr + x-default uniquement.
    alternates: { canonical: url, languages: { fr: url, "x-default": url } },
    openGraph: {
      title,
      description,
      url,
      siteName: SITE_NAME,
      locale: "fr_MA",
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
