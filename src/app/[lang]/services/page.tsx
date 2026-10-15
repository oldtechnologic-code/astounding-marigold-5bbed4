import type { Metadata } from "next";
import { ServicesPageClient } from "@/components/site/services-page-client";
import { buildMetadata } from "@/lib/seo";
import { dictionaries } from "@/lib/messages";
import { toRouteLocale } from "@/lib/i18n-routing";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const locale = toRouteLocale((await params).lang);
  const { title, description } = dictionaries[locale].seo.services;
  return buildMetadata({ title, description, path: "/services", locale });
}

export default function ServicesPage() {
  return <ServicesPageClient />;
}
