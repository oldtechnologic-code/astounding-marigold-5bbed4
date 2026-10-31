"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useI18n } from "@/components/site/i18n-provider";
import { PageIntro } from "@/components/site/page-intro";
import { FaqAccordion } from "@/components/site/faq-accordion";
import { localizedPath } from "@/lib/i18n-routing";
import "@/app/pages-2026.css";

export function FaqPageClient() {
  const { t, locale } = useI18n();
  return (
    <div className="pg">
      <div className="pg__inner">
        <PageIntro eyebrow={t.faqPage.eyebrow} title={t.faqPage.title} lead={t.faqPage.desc} />

        <section className="pg-sect pg-sect--line" aria-label={t.faqPage.title}>
          <div style={{ maxInlineSize: "52rem" }}>
            <FaqAccordion items={t.faq.items} />
          </div>
        </section>

        <div className="pg-cta">
          <div>
            <h2 className="pg-cta__title">{t.chrome.agency.title}</h2>
            <p className="pg-cta__text">{t.chrome.agency.desc}</p>
          </div>
          <Link href={localizedPath("/contact", locale)} className="btn-primary">
            {t.chrome.agency.contactCta}
            <ArrowRight className="rtl-flip h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
