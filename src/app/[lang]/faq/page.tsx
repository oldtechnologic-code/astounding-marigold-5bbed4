import type { Metadata } from "next";
import { FaqPageClient } from "@/components/site/faq-page-client";
import { buildMetadata } from "@/lib/seo";
import { dictionaries } from "@/lib/messages";
import { toRouteLocale } from "@/lib/i18n-routing";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const locale = toRouteLocale((await params).lang);
  const { title, description } = dictionaries[locale].seo.faq;
  return buildMetadata({ title, description, path: "/faq", locale });
}

export default function FaqPage() {
  return <FaqPageClient />;
}
