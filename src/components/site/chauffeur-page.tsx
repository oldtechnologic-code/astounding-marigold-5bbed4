import { existsSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import { OFFICIAL_BRAND_NAME } from "@/lib/brand";
import { LOCALES, localizedPath, type RouteLocale } from "@/lib/i18n-routing";
import { getAgency } from "@/lib/repo";
import { buildMetadata } from "@/lib/seo";
import { SITE_URL } from "@/lib/site-url";
import { fallbackOnRepositoryUnavailable, publicAgencyFallback } from "@/lib/static-fallbacks";
import {
  CHAUFFEUR_MEDIA,
  CHAUFFEUR_SLUGS,
  chauffeurCopy,
  chauffeurServiceFromParam,
} from "@/data/chauffeur";
import { ChauffeurPageClient } from "./chauffeur-page-client";

export const revalidate = 60;

/** Slugs distincts par langue : alternates hreflang construits à la main. */
export function buildChauffeurMetadata(locale: RouteLocale): Metadata {
  const { title, description } = chauffeurCopy[locale].seo;
  const base = buildMetadata({
    title,
    description,
    path: CHAUFFEUR_SLUGS[locale],
    locale,
    image: CHAUFFEUR_MEDIA.pageHero,
  });
  const url = (l: RouteLocale) =>
    `${SITE_URL}${localizedPath(CHAUFFEUR_SLUGS[l], l)}`;
  return {
    ...base,
    alternates: {
      canonical: url(locale),
      languages: {
        ...Object.fromEntries(LOCALES.map((l) => [l, url(l)])),
        "x-default": url("fr"),
      },
    },
  };
}

/**
 * PAGE « Location avec chauffeur » — Server Component : phone, visuel et
 * données structurées côté serveur ; seul l'affichage est client.
 */
export async function ChauffeurPageContent({
  locale,
  serviceParam,
}: {
  locale: RouteLocale;
  serviceParam?: string | string[];
}) {
  const copy = chauffeurCopy[locale];
  const agency = await getAgency().catch(
    fallbackOnRepositoryUnavailable(publicAgencyFallback, "chauffeur:agency"),
  );
  const phone = agency.phone?.trim() || publicAgencyFallback.phone.trim();
  const whatsappTarget = process.env.NEXT_PUBLIC_WHATSAPP?.trim() || phone;
  const hasHeroPhoto = existsSync(join(process.cwd(), "public", CHAUFFEUR_MEDIA.pageHero.slice(1)));

  // Describe the actual request page rather than claiming unverified service
  // locations, prices, availability or operating conditions.
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: `${OFFICIAL_BRAND_NAME} — ${copy.page.eyebrow}`,
    description: copy.page.heroIntro,
  };

  return (
    <>
      <ChauffeurPageClient
        locale={locale}
        phone={whatsappTarget}
        initialService={chauffeurServiceFromParam(serviceParam)}
        hasHeroPhoto={hasHeroPhoto}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
    </>
  );
}
