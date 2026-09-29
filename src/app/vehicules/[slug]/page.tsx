import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getVehicleBySlug, getVehicles, isRepositoryUnavailableError } from "@/lib/repo";
import { buildMetadata } from "@/lib/seo";
import { formatMAD } from "@/lib/format";
import { fallbackOnRepositoryUnavailable, isNextProductionBuild } from "@/lib/static-fallbacks";
import { vehicleSlug } from "@/lib/utils";
import { vehiclesSeed } from "@/lib/seed";
import { ClientPageHeader } from "@/components/site/client-page-header";
import { VehicleDetailClient } from "@/components/site/vehicle-detail-client";

type Params = Promise<{ slug: string }>;

// ISR 60 s : fiche synchronisée avec la base de gestion (photo, statut, prix).
export const revalidate = 60;

const FUEL_LABEL: Record<string, string> = { essence: "Essence", diesel: "Diesel", hybride: "Hybride", électrique: "Électrique" };
const TRANS_LABEL: Record<string, string> = { manuelle: "Manuelle", automatique: "Automatique" };

export async function generateStaticParams(): Promise<{ slug: string }[]> {
  const vehicles = await getVehicles({ includeUnavailable: true }).catch(
    fallbackOnRepositoryUnavailable(vehiclesSeed, "vehicle-detail:static-params")
  );
  return vehicles.map((vehicle) => ({ slug: vehicleSlug(vehicle) }));
}

async function getVehicleForDetail(slug: string) {
  try {
    return await getVehicleBySlug(slug);
  } catch (e) {
    if (isRepositoryUnavailableError(e) && isNextProductionBuild()) {
      const seeded = vehiclesSeed.find((vehicle) => vehicleSlug(vehicle) === slug || vehicle.id === slug);
      if (seeded) {
        console.error(`[vehicle-detail:${slug}] base indisponible pendant next build — fallback seed`, e);
        return seeded;
      }
    }
    throw e;
  }
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const vehicle = await getVehicleForDetail(slug);
  if (!vehicle) return buildMetadata({ title: "Véhicule", description: "" });
  return buildMetadata({
    title: `${vehicle.brand} ${vehicle.model} — Location ${vehicle.year}`,
    description: `Louez la ${vehicle.brand} ${vehicle.model} (${vehicle.year}) chez Ahmed Red Cars. ${vehicle.category.name} · ${FUEL_LABEL[vehicle.fuelType] || vehicle.fuelType} · ${TRANS_LABEL[vehicle.transmission] || vehicle.transmission} · ${vehicle.seats} places. À partir de ${formatMAD(vehicle.category.basePriceDay)}/jour.`,
    path: `/vehicules/${slug}`,
  });
}

export default async function VehicleDetailPage({ params }: { params: Params }) {
  const { slug } = await params;
  const vehicle = await getVehicleForDetail(slug);
  if (!vehicle) notFound();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: `${vehicle.brand} ${vehicle.model}`,
    description: `${vehicle.category.name} ${vehicle.year}`,
    image: vehicle.imageUrl
      ? [vehicle.imageUrl.startsWith("/") ? `${process.env.NEXT_PUBLIC_SITE_URL || "https://ahmed-red-cars.ma"}${vehicle.imageUrl}` : vehicle.imageUrl]
      : undefined,
    brand: { "@type": "Brand", name: vehicle.brand },
    offers: {
      "@type": "Offer",
      priceCurrency: "MAD",
      price: vehicle.category.basePriceDay,
      availability: vehicle.status === "available" ? "https://schema.org/InStock" : "https://schema.org/LimitedAvailability",
    },
  };

  return (
    <>
      <ClientPageHeader
        page="detail"
        title={`${vehicle.brand} ${vehicle.model}`}
        description={`${vehicle.category.name} · ${vehicle.year} · ${TRANS_LABEL[vehicle.transmission] || vehicle.transmission}`}
      />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <VehicleDetailClient vehicle={vehicle} />
    </>
  );
}
