"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useI18n } from "@/components/site/i18n-provider";
import { PageHeader } from "@/components/site/page-header";
import { FaqAccordion } from "@/components/site/faq-accordion";

export function FaqPageClient() {
  const { t } = useI18n();
  return (
    <>
      <PageHeader eyebrow={t.faqPage.eyebrow} title={t.faqPage.title} description={t.faqPage.desc} />
      <section className="section-y bg-background">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <FaqAccordion items={t.faq.items} />
          <div className="mt-6 text-center">
            <Link href="/contact" className="link-accent text-sm text-ink">
              {t.contact.send}
              <ArrowRight className="rtl-flip h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
