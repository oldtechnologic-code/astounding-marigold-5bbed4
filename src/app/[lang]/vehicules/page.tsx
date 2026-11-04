import type { Metadata } from "next";
import { getVehicles, getCategories } from "@/lib/repo";
import { fallbackOnRepositoryUnavailable } from "@/lib/static-fallbacks";
import { FleetExplorer } from "@/components/site/fleet-explorer";
import { buildMetadata } from "@/lib/seo";
import { dictionaries } from "@/lib/messages";
import { toRouteLocale } from "@/lib/i18n-routing";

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

  // L'en-tête, la ligne d'outils et la grille vivent dans l'explorateur :
  // une seule composition, aucun bandeau de page au-dessus.
  return <FleetExplorer vehicles={vehicles} categories={categories} />;
}
