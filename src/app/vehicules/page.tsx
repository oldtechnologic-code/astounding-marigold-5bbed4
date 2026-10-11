import type { Metadata } from "next";
import { getVehicles, getCategories } from "@/lib/repo";
import { fallbackOnRepositoryUnavailable } from "@/lib/static-fallbacks";
import { FleetExplorer } from "@/components/site/fleet-explorer";
import { ClientPageHeader } from "@/components/site/client-page-header";
import { buildMetadata } from "@/lib/seo";
import { TravelAdvisorSection } from "@/components/site/sections";

export const metadata: Metadata = buildMetadata({
  title: "Nos véhicules à louer",
  description:
    "Découvrez la flotte Ahmed Red Cars : citadines, berlines, SUV, utilitaires et véhicules premium. Filtrez par catégorie, carburant, transmission et prix.",
  path: "/vehicules",
});

// Revalidation 60s : la flotte reflète la base en continu (nouveaux véhicules,
// changement de catégorie/prix) sans redéploiement. Si la base est absente au
// build, les listes restent vides (fail-closed) et seront régénérées ensuite.
export const revalidate = 60;

export default async function FleetPage() {
  const [vehicles, categories] = await Promise.all([
    getVehicles({ includeUnavailable: true }).catch(fallbackOnRepositoryUnavailable([], "fleet:vehicles")),
    getCategories().catch(fallbackOnRepositoryUnavailable([], "fleet:categories")),
  ]);

  return (
    <>
      <ClientPageHeader page="fleet" />
      <div className="bg-background">
        <div className="section-y mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 xl:px-10 2xl:max-w-[90rem] 2xl:px-12">
          <FleetExplorer vehicles={vehicles} categories={categories} />
        </div>
      </div>
      {/* Sélecteur voyage / personnes / priorité : déplacé depuis l'accueil. */}
      <TravelAdvisorSection vehicles={vehicles} />
    </>
  );
}
