import { existsSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import { OFFICIAL_BRAND_NAME } from "@/lib/brand";
import { LOCALES, localizedPath, type RouteLocale } from "@/lib/i18n-routing";
import { getAgency } from "@/lib/repo";
import { JsonLd } from "@/components/seo/json-ld";
import { dictionaries } from "@/lib/messages";
import { buildMetadata } from "@/lib/seo";
import { SITE_URL } from "@/lib/site-url";
import { ORGANIZATION_REF, breadcrumbLd, pageUrl } from "@/lib/structured-data";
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
  const phone = agency.phone || publicAgencyFallback.phone;
  const hasHeroPhoto = existsSync(join(process.cwd(), "public", CHAUFFEUR_MEDIA.pageHero.slice(1)));

  // Aucune note, aucun avis, aucun tarif : uniquement ce qui est affirmable.
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: copy.page.eyebrow
      .toLowerCase()
      .replace(/^\w/, (c) => c.toUpperCase()),
    serviceType: copy.page.waysTitle,
    description: copy.page.heroIntro,
    provider: { ...ORGANIZATION_REF, name: OFFICIAL_BRAND_NAME },
    url: pageUrl(CHAUFFEUR_SLUGS[locale], locale),
    areaServed: [
      { "@type": "City", name: "Rabat" },
      { "@type": "City", name: "Salé" },
      { "@type": "City", name: "Casablanca" },
    ],
  };

  return (
    <>
      <ChauffeurPageClient
        locale={locale}
        phone={process.env.NEXT_PUBLIC_WHATSAPP || phone}
        initialService={chauffeurServiceFromParam(serviceParam)}
        hasHeroPhoto={hasHeroPhoto}
      />
      <JsonLd
        data={[
          breadcrumbLd(locale, dictionaries[locale].nav.home, [{ name: copy.nav, path: CHAUFFEUR_SLUGS[locale] }]),
          structuredData,
        ]}
      />
    </>
  );
}
