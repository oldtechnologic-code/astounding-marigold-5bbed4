import type { Metadata } from "next";
import { MentionsLegalesClient } from "@/components/site/mentions-legales-client";
import { getAgency } from "@/lib/repo";
import { buildMetadata } from "@/lib/seo";
import { fallbackOnRepositoryUnavailable, publicAgencyFallback } from "@/lib/static-fallbacks";

export const metadata: Metadata = buildMetadata({
  title: "Mentions légales",
  description:
    "Mentions légales du site Ahmed Red Cars : éditeur, activité, directeur de publication, hébergement, propriété intellectuelle, données personnelles, cookies et contact.",
  path: "/mentions-legales",
});

// ISR : revalide la page toutes les 60 s pour suivre les coordonnées
// de l'agence maintenues dans l'application de gestion (comme /contact).
export const revalidate = 60;

export default async function MentionsLegalesPage() {
  const agency = await getAgency().catch(fallbackOnRepositoryUnavailable(publicAgencyFallback, "mentions-legales"));
  return <MentionsLegalesClient agency={agency} />;
}
