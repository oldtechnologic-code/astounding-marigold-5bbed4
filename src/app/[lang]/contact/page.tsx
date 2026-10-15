import type { Metadata } from "next";
import { ClientPageHeader } from "@/components/site/client-page-header";
import { ContactPageClient } from "@/components/site/contact-page-client";
import { getAgency } from "@/lib/repo";
import { buildMetadata } from "@/lib/seo";
import { dictionaries } from "@/lib/messages";
import { toRouteLocale } from "@/lib/i18n-routing";
import { fallbackOnRepositoryUnavailable, publicAgencyFallback } from "@/lib/static-fallbacks";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const locale = toRouteLocale((await params).lang);
  const { title, description } = dictionaries[locale].seo.contact;
  return buildMetadata({ title, description, path: "/contact", locale });
}

// ISR : revalide la page toutes les 60s pour refléter les changements
// d'adresse / coordonnées faits dans l'app de gestion, sans rebuild.
export const revalidate = 60;

export default async function ContactPage() {
  const agency = await getAgency().catch(fallbackOnRepositoryUnavailable(publicAgencyFallback, "contact"));
  return (
    <>
      <ClientPageHeader page="contact" />
      <ContactPageClient agency={agency} />
    </>
  );
}
