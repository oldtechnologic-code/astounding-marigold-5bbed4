import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getVehicleBySlug, getVehicles, isRepositoryUnavailableError, resolveFleetSlugs } from "@/lib/repo";
import { buildMetadata } from "@/lib/seo";
import { dictionaries, fill } from "@/lib/messages";
import { toRouteLocale } from "@/lib/i18n-routing";
import { specLabels } from "@/lib/vehicle-labels";
import { formatMAD } from "@/lib/format";
import { vehicleSlug } from "@/lib/utils";
import { ORGANIZATION_REF, absoluteUrl, breadcrumbLd, pageUrl } from "@/lib/structured-data";
import { JsonLd } from "@/components/seo/json-ld";
import { ClientPageHeader } from "@/components/site/client-page-header";
import { VehicleDetailClient } from "@/components/site/vehicle-detail-client";
import { VehicleGuideLinks } from "@/components/site/vehicle-guide-links";

type Params = Promise<{ slug: string; lang: string }>;

// ISR 60 s : fiche synchronisée avec la base de gestion (photo, statut, prix).
export const revalidate = 60;

// Les slugs non pré-rendus restent accessibles à la demande.
export const dynamicParams = true;

/** Slugs réels pré-rendus au build, jamais de seed hors mode démo. */
export async function generateStaticParams(): Promise<{ slug: string }[]> {
  const vehicles = await getVehicles({ includeUnavailable: true }).catch((e: unknown) => {
    if (!isRepositoryUnavailableError(e)) throw e;
    console.error(
      "[vehicle-detail:static-params] base indisponible pendant next build — " +
        "0 slug pré-rendu (jamais de seed hors DEMO_MODE) ; fiches générées à la demande.",
      e
    );
    return [];
  });
  const slugMap = resolveFleetSlugs(vehicles);
  const slugs = vehicles.map((vehicle) => slugMap.get(vehicle.id) || vehicleSlug(vehicle));
  return Array.from(new Set(slugs)).map((slug) => ({ slug }));
}

async function getVehicleForDetail(slug: string) {
  return getVehicleBySlug(slug);
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug, lang } = await params;
  const locale = toRouteLocale(lang);
  const seo = dictionaries[locale].seo.vehicle;
  const vehicle = await getVehicleForDetail(slug);
  if (!vehicle) return buildMetadata({ title: seo.fallbackTitle, description: "", locale });
  const labels = specLabels(locale);
  const name = `${vehicle.brand} ${vehicle.model}`;
  return buildMetadata({
    title: fill(seo.title, { name, year: vehicle.year }),
    description: fill(seo.description, {
      name,
      year: vehicle.year,
      category: labels.category(vehicle.category.name),
      fuel: labels.fuel(vehicle.fuelType),
      transmission: labels.trans(vehicle.transmission),
      seats: vehicle.seats,
      price: formatMAD(vehicle.category.basePriceDay, locale),
    }),
    path: `/vehicules/${slug}`,
    locale,
  });
}

export default async function VehicleDetailPage({ params }: { params: Params }) {
  const { slug, lang } = await params;
  const locale = toRouteLocale(lang);
  const vehicle = await getVehicleForDetail(slug);
  if (!vehicle) notFound();

  const t = dictionaries[locale];
  const name = `${vehicle.brand} ${vehicle.model}`;
  const path = `/vehicules/${slug}`;
  const url = pageUrl(path, locale);
  const price = vehicle.category.basePriceDay;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name,
    description: fill(t.seo.vehicle.jsonLdDescription, { category: specLabels(locale).category(vehicle.category.name), year: vehicle.year }),
    image: vehicle.imageUrl ? [absoluteUrl(vehicle.imageUrl)] : undefined,
    brand: { "@type": "Brand", name: vehicle.brand },
    url,
    offers: {
      "@type": "Offer",
      url,
      priceCurrency: "MAD",
      price,
      priceSpecification: {
        "@type": "UnitPriceSpecification",
        price,
        priceCurrency: "MAD",
        unitCode: "DAY",
      },
      availability: vehicle.status === "available" ? "https://schema.org/InStock" : "https://schema.org/LimitedAvailability",
      seller: ORGANIZATION_REF,
    },
  };
  const breadcrumb = breadcrumbLd(locale, t.nav.home, [
    { name: t.nav.fleet, path: "/vehicules" },
    { name, path },
  ]);

  return (
    <>
      <ClientPageHeader
        page="detail"
        title={name}
        vehicle={{ categoryName: vehicle.category.name, year: vehicle.year, transmission: vehicle.transmission }}
      />
      <JsonLd data={[breadcrumb, jsonLd]} />
      <VehicleDetailClient vehicle={vehicle} />
      <VehicleGuideLinks vehicleId={vehicle.id} locale={locale} />
    </>
  );
}
