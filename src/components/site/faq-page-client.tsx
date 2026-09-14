"use client";

import Link from "next/link";
import { ChevronDown, ArrowRight } from "lucide-react";
import { useI18n } from "@/components/site/i18n-provider";
import { PageHeader } from "@/components/site/page-header";

export function FaqPageClient() {
  const { t } = useI18n();
  return (
    <>
      <PageHeader eyebrow={t.faqPage.eyebrow} title={t.faqPage.title} description={t.faqPage.desc} />
      <section className="bg-warm-white py-11 sm:py-14">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <div className="border-t border-border">
            {t.faq.items.map((f, idx) => (
              <details key={idx} className="group border-b border-border">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 font-display text-[15.5px] font-bold tracking-[-0.015em] text-foreground transition-colors hover:text-red-deep [&::-webkit-details-marker]:hidden">
                  <span className="flex items-baseline gap-4">
                    <span className="text-[11px] font-semibold text-red/70 tnum">{String(idx + 1).padStart(2, "0")}</span>
                    {f.q}
                  </span>
                  <ChevronDown className="rtl-flip h-5 w-5 shrink-0 text-foreground-faint transition-transform duration-200 group-open:rotate-180 group-open:text-red" />
                </summary>
                <p className="max-w-2xl pb-6 ps-11 pe-8 text-sm leading-7 text-foreground-soft">{f.a}</p>
              </details>
            ))}
          </div>
          <div className="mt-9 text-center">
            <Link href="/contact" className="link-accent text-sm text-red">
              {t.contact.send}
              <ArrowRight className="rtl-flip h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
