import type { Metadata } from "next";
import { FaqPageClient } from "@/components/site/faq-page-client";
import { JsonLd } from "@/components/seo/json-ld";
import { buildMetadata } from "@/lib/seo";
import { breadcrumbLd, faqLd } from "@/lib/structured-data";
import { dictionaries } from "@/lib/messages";
import { toRouteLocale } from "@/lib/i18n-routing";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const locale = toRouteLocale((await params).lang);
  const { title, description } = dictionaries[locale].seo.faq;
  return buildMetadata({ title, description, path: "/faq", locale });
}

export default async function FaqPage({ params }: { params: Promise<{ lang: string }> }) {
  const locale = toRouteLocale((await params).lang);
  const t = dictionaries[locale];
  return (
    <>
      {/* FAQPage : les questions et réponses affichées sur la page, mot pour
          mot (mêmes entrées `t.faq.items` que l'accordéon). */}
      <JsonLd
        data={[breadcrumbLd(locale, t.nav.home, [{ name: t.faq.title, path: "/faq" }]), faqLd(t.faq.items)]}
      />
      <FaqPageClient />
    </>
  );
}
