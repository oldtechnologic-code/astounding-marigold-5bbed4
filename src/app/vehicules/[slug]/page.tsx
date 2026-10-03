import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getVehicleBySlug, getVehicles, isRepositoryUnavailableError, resolveFleetSlugs } from "@/lib/repo";
import { buildMetadata } from "@/lib/seo";
import { formatMAD } from "@/lib/format";
import { vehicleSlug } from "@/lib/utils";
import { ClientPageHeader } from "@/components/site/client-page-header";
import { VehicleDetailClient } from "@/components/site/vehicle-detail-client";

type Params = Promise<{ slug: string }>;

// ISR 60 s : fiche synchronisée avec la base de gestion (photo, statut, prix).
export const revalidate = 60;

// Invariant explicite (étape 3 — hygiène de build) : une fiche dont le slug
// n'a pas été pré-rendue par generateStaticParams (ou dont la base ne
// répondait pas au moment du build) reste accessible — elle est générée à la
// demande (ISR) dès la première requête. Un slug qui ne correspond à AUCUN
// véhicule réel renvoie un 404 normal (voir notFound() plus bas), jamais une
// fiche inventée. `true` est la valeur par défaut de Next ; elle est rendue
// explicite ici pour qu'elle ne puisse pas être désactivée par inadvertance.
export const dynamicParams = true;

const FUEL_LABEL: Record<string, string> = { essence: "Essence", diesel: "Diesel", hybride: "Hybride", électrique: "Électrique" };
const TRANS_LABEL: Record<string, string> = { manuelle: "Manuelle", automatique: "Automatique" };

/**
 * Slugs pré-rendus au build.
 *
 * AUCUN slug seed n'est jamais produit ici, sauf en DEMO_MODE=true : hors
 * démo, si la base est injoignable pendant `next build`, `getVehicles()`
 * lève RepositoryUnavailableError (voir src/lib/repo.ts) et on renvoie []
 * plutôt que le jeu de données fictif — conformément à dynamicParams=true,
 * les fiches réelles se génèreront à la demande dès que la base répondra.
 * (En DEMO_MODE=true, `getVehicles()` renvoie déjà les seeds directement,
 * sans lever d'erreur : le comportement de démonstration de l'étape 1 est
 * inchangé.)
 */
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
