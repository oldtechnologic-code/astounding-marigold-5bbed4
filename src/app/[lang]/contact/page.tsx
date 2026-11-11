import type { Metadata } from "next";
import { ClientPageHeader } from "@/components/site/client-page-header";
import { ContactPageClient } from "@/components/site/contact-page-client";
import { getAgency } from "@/lib/repo";
import { JsonLd } from "@/components/seo/json-ld";
import { buildMetadata } from "@/lib/seo";
import { breadcrumbLd } from "@/lib/structured-data";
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

export default async function ContactPage({ params }: { params: Promise<{ lang: string }> }) {
  const locale = toRouteLocale((await params).lang);
  const t = dictionaries[locale];
  const agency = await getAgency().catch(fallbackOnRepositoryUnavailable(publicAgencyFallback, "contact"));
  return (
    <>
      <JsonLd data={breadcrumbLd(locale, t.nav.home, [{ name: t.nav.contact, path: "/contact" }])} />
      <ClientPageHeader page="contact" />
      <ContactPageClient agency={agency} />
    </>
  );
}
