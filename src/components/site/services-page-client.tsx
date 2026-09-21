"use client";

import { useI18n } from "@/components/site/i18n-provider";
import { PageHeader } from "@/components/site/page-header";
import { SectionHeading } from "@/components/ui/section-heading";
import { services, bookingProcess } from "@/lib/content";

export function ServicesPageClient() {
  const { t } = useI18n();
  return (
    <>
      <PageHeader eyebrow={t.servicesPage.eyebrow} title={t.servicesPage.title} description={t.servicesPage.desc} />

      {/* Services — liste éditoriale à filets (pas de mosaïque de cartes) */}
      <section className="section-y bg-background">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <ul className="border-t border-border">
            {t.services.items.map((s, idx) => {
              const Icon = services[idx]?.icon;
              return (
                <li
                  key={idx}
                  className="group relative grid grid-cols-[auto_1fr] items-start gap-x-4 gap-y-2 border-b border-border py-4 transition-colors duration-300 hover:bg-surface-muted/40 sm:grid-cols-[auto_1fr_auto] sm:gap-x-5 sm:px-3"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-gold/30 bg-gold-soft/60 text-gold-deep transition-all duration-500 ease-out group-hover:-translate-y-0.5 group-hover:border-gold group-hover:bg-gold-soft group-hover:shadow-[0_6px_16px_-8px_rgba(201,164,76,0.55)]">
                    {Icon && <Icon className="h-[19px] w-[19px]" strokeWidth={1.8} />}
                  </span>
                  <div className="min-w-0">
                    <h3 className="arc-block-title text-[16px] text-foreground transition-colors duration-300 group-hover:text-red-deep">{s.title}</h3>
                    <p className="mt-1 max-w-xl text-[13px] leading-[1.6] text-foreground-soft">{s.desc}</p>
                  </div>
                  <span className="tnum hidden pt-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-foreground-faint sm:block">
                    {String(idx + 1).padStart(2, "0")} / 06
                  </span>
                  <span className="rule-gold absolute inset-x-0 bottom-[-1px] h-px opacity-0 transition-opacity duration-500 group-hover:opacity-100" aria-hidden="true" />
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* Process — quatre temps */}
      <section className="band-dark section-y text-ivory">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <SectionHeading eyebrow={t.servicesPage.processEyebrow} title={t.servicesPage.processTitle} tone="dark" />
          <div className="section-gap grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-4">
            {t.process.steps.map((p, idx) => (
              <div key={idx} className="group relative bg-graphite/95 p-5 transition-colors duration-300 hover:bg-charcoal sm:p-6">
                <div className="flex items-center justify-between">
                  <span className="font-display text-[13px] font-extrabold tracking-[0.08em] text-red-lift tnum">
                    {bookingProcess[idx]?.step ?? String(idx + 1).padStart(2, "0")}
                  </span>
                  <span className="h-1.5 w-1.5 rounded-full bg-gold/60" aria-hidden="true" />
                </div>
                <h3 className="arc-block-title mt-3.5 text-white">
                  {p.title}
                </h3>
                <p className="mt-2 text-[13px] leading-6 text-on-night-soft">{p.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
