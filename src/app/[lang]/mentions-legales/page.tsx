import type { Metadata } from "next";
import { MentionsLegalesClient } from "@/components/site/mentions-legales-client";
import { getAgency } from "@/lib/repo";
import { buildMetadata } from "@/lib/seo";
import { dictionaries } from "@/lib/messages";
import { toRouteLocale } from "@/lib/i18n-routing";
import { fallbackOnRepositoryUnavailable, publicAgencyFallback } from "@/lib/static-fallbacks";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const locale = toRouteLocale((await params).lang);
  const { title, description } = dictionaries[locale].seo.legal;
  return buildMetadata({ title, description, path: "/mentions-legales", locale });
}

// ISR : revalide la page toutes les 60 s pour suivre les coordonnées
// de l'agence maintenues dans l'application de gestion (comme /contact).
export const revalidate = 60;

export default async function MentionsLegalesPage() {
  const agency = await getAgency().catch(fallbackOnRepositoryUnavailable(publicAgencyFallback, "mentions-legales"));
  return <MentionsLegalesClient agency={agency} />;
}
