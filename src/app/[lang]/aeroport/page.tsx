import type { Metadata } from "next";
import { AirportPageClient } from "@/components/site/airport-page-client";
import { AIRPORTS, airportFromParam, airportTranslations } from "@/data/airports";
import { OFFICIAL_BRAND_NAME } from "@/lib/brand";
import { toRouteLocale } from "@/lib/i18n-routing";
import { getAgency, getVehicles } from "@/lib/repo";
import { JsonLd } from "@/components/seo/json-ld";
import { dictionaries } from "@/lib/messages";
import { buildMetadata } from "@/lib/seo";
import { ORGANIZATION_REF, breadcrumbLd, pageUrl } from "@/lib/structured-data";
import { fallbackOnRepositoryUnavailable, publicAgencyFallback } from "@/lib/static-fallbacks";

type Params = Promise<{ lang: string }>;
type Search = Promise<{ airport?: string | string[] }>;

export const revalidate = 60;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const locale = toRouteLocale((await params).lang);
  const { title, description } = airportTranslations[locale].seo;
  return buildMetadata({ title, description, path: "/aeroport", locale, image: "/travel-airport-rabat-sale.jpg" });
}

export default async function AirportPage({ params, searchParams }: { params: Params; searchParams: Search }) {
  const locale = toRouteLocale((await params).lang);
  const initialAirport = airportFromParam((await searchParams).airport);
  const [agency, vehicles] = await Promise.all([
    getAgency().catch(fallbackOnRepositoryUnavailable(publicAgencyFallback, "airport:agency")),
    getVehicles({ includeUnavailable: true }).catch(fallbackOnRepositoryUnavailable([], "airport:vehicles")),
  ]);
  const copy = airportTranslations[locale];

  // Aucune offre, tarif, durée, adresse précise ni disponibilité n'est déduite.
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: copy.eyebrow,
    description: copy.page.heroSubtitle,
    provider: { ...ORGANIZATION_REF, name: OFFICIAL_BRAND_NAME },
    url: pageUrl("/aeroport", locale),
    areaServed: AIRPORTS.map((airport) => ({
      "@type": "Airport",
      name: copy.names[airport.id].full,
      iataCode: airport.code,
    })),
  };

  return (
    <>
      <AirportPageClient
        initialAirport={initialAirport}
        phone={agency.phone || publicAgencyFallback.phone}
        whatsappNumber={process.env.NEXT_PUBLIC_WHATSAPP || agency.phone || publicAgencyFallback.phone}
        vehicles={vehicles.map(({ id, brand, model }) => ({ id, brand, model }))}
      />
      <JsonLd
        data={[
          breadcrumbLd(locale, dictionaries[locale].nav.home, [{ name: copy.nav, path: "/aeroport" }]),
          structuredData,
        ]}
      />
    </>
  );
}
