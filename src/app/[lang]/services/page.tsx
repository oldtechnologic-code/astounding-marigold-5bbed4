import type { Metadata } from "next";
import { ServicesPageClient } from "@/components/site/services-page-client";
import { JsonLd } from "@/components/seo/json-ld";
import { buildMetadata } from "@/lib/seo";
import { breadcrumbLd } from "@/lib/structured-data";
import { dictionaries } from "@/lib/messages";
import { toRouteLocale } from "@/lib/i18n-routing";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const locale = toRouteLocale((await params).lang);
  const { title, description } = dictionaries[locale].seo.services;
  return buildMetadata({ title, description, path: "/services", locale });
}

export default async function ServicesPage({ params }: { params: Promise<{ lang: string }> }) {
  const locale = toRouteLocale((await params).lang);
  const t = dictionaries[locale];
  return (
    <>
      <JsonLd data={breadcrumbLd(locale, t.nav.home, [{ name: t.nav.services, path: "/services" }])} />
      <ServicesPageClient />
    </>
  );
}
