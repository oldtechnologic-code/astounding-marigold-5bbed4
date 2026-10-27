import type { Metadata } from "next";
import { toRouteLocale } from "@/lib/i18n-routing";
import { ChauffeurPageContent, buildChauffeurMetadata } from "@/components/site/chauffeur-page";

type Params = Promise<{ lang: string }>;
type Search = Promise<{ service?: string | string[] }>;

export const revalidate = 60;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  return buildChauffeurMetadata(toRouteLocale((await params).lang));
}

/**
 * « Location avec chauffeur » — une entrée par slug localisé
 * (fr/ar : /location-avec-chauffeur ; en : /car-rental-with-driver).
 * `?service=transfert|dispo|circuit` présélectionne le formulaire.
 */
export default async function ChauffeurPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: Search;
}) {
  const locale = toRouteLocale((await params).lang);
  return <ChauffeurPageContent locale={locale} serviceParam={(await searchParams).service} />;
}
