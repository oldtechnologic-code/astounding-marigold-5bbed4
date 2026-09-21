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
      <section className="bg-background py-10 sm:py-12">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <div className="border-t border-border-strong/60">
            {t.faq.items.map((f, idx) => (
              <details key={idx} className="group border-b border-border-strong/60">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-display text-[15.5px] font-bold tracking-[-0.015em] text-foreground transition-colors hover:text-red-deep [&::-webkit-details-marker]:hidden">
                  <span className="flex items-baseline gap-4">
                    <span className="text-[11px] font-semibold text-foreground-faint tnum">{String(idx + 1).padStart(2, "0")}</span>
                    {f.q}
                  </span>
                  <ChevronDown className="h-5 w-5 shrink-0 text-foreground-faint transition-transform duration-300 group-open:rotate-180 group-open:text-red" aria-hidden="true" />
                </summary>
                <p className="max-w-2xl pb-5 ps-11 pe-8 text-[13.5px] leading-7 text-foreground-soft">{f.a}</p>
              </details>
            ))}
          </div>
          <div className="mt-8 text-center">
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
