import type { Metadata } from "next";
import { getVehicles, getCategories } from "@/lib/repo";
import { fallbackOnRepositoryUnavailable } from "@/lib/static-fallbacks";
import { FleetExplorer } from "@/components/site/fleet-explorer";
import { ClientPageHeader } from "@/components/site/client-page-header";
import { JsonLd } from "@/components/seo/json-ld";
import { buildMetadata } from "@/lib/seo";
import { breadcrumbLd } from "@/lib/structured-data";
// Styles propres à la flotte : barre d'outils collante + cartes compactes.
import "@/app/fleet.css";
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

export default async function FleetPage({ params }: { params: Promise<{ lang: string }> }) {
  const locale = toRouteLocale((await params).lang);
  const t = dictionaries[locale];
  const [vehicles, categories] = await Promise.all([
    getVehicles({ includeUnavailable: true }).catch(fallbackOnRepositoryUnavailable([], "fleet:vehicles")),
    getCategories().catch(fallbackOnRepositoryUnavailable([], "fleet:categories")),
  ]);

  return (
    <>
      <JsonLd data={breadcrumbLd(locale, t.nav.home, [{ name: t.nav.fleet, path: "/vehicules" }])} />
      <ClientPageHeader page="fleet" compact />
      {/* Le bandeau porte déjà son resserrement : pas de section-y ici
          (sa marge haute doublait le vide entre le sous-titre et la
          barre d'outils). Un simple pt-4 donne l'écart visé de 32–40 px. */}
      <div className="bg-background">
        <div className="mx-auto max-w-7xl px-4 pb-[calc(4rem+env(safe-area-inset-bottom,0px))] pt-4 sm:px-6 sm:pb-20 lg:px-8 lg:pb-24 xl:px-10 2xl:max-w-[90rem] 2xl:px-12">
          <FleetExplorer vehicles={vehicles} categories={categories} />
        </div>
      </div>
    </>
  );
}
