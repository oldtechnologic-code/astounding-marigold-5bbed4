import type { Metadata } from "next";
import { getVehicles, getCategories } from "@/lib/repo";
import { fallbackOnRepositoryUnavailable } from "@/lib/static-fallbacks";
import { FleetExplorer } from "@/components/site/fleet-explorer";
import { ClientPageHeader } from "@/components/site/client-page-header";
import { buildMetadata } from "@/lib/seo";
import { dictionaries } from "@/lib/messages";
import { toRouteLocale } from "@/lib/i18n-routing";
import { TravelAdvisorSection } from "@/components/site/sections";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const locale = toRouteLocale((await params).lang);
  const { title, description } = dictionaries[locale].seo.fleet;
  return buildMetadata({ title, description, path: "/vehicules", locale });
}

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
