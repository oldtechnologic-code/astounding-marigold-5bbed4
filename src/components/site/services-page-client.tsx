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
      <section className="bg-background py-11 sm:py-14 lg:py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <ul className="border-t border-border">
            {t.services.items.map((s, idx) => {
              const Icon = services[idx]?.icon;
              return (
                <li
                  key={idx}
                  className="group grid grid-cols-[auto_1fr] items-start gap-x-5 gap-y-2 border-b border-border py-6 transition-colors duration-200 hover:bg-surface-muted/40 sm:grid-cols-[auto_1fr_auto] sm:gap-x-6 sm:px-3"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-full border border-border bg-surface text-foreground transition-colors duration-300 group-hover:border-red/30 group-hover:text-red">
                    {Icon && <Icon className="h-[19px] w-[19px]" strokeWidth={1.8} />}
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-display text-[17px] font-bold tracking-[-0.02em] text-foreground">{s.title}</h3>
                    <p className="mt-1.5 max-w-xl text-[13.5px] leading-6 text-foreground-soft">{s.desc}</p>
                  </div>
                  <span className="hidden pt-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-foreground-faint sm:block">
                    {String(idx + 1).padStart(2, "0")} / 06
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* Process — quatre temps */}
      <section className="band-dark py-11 text-ivory sm:py-14 lg:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <SectionHeading eyebrow={t.servicesPage.processEyebrow} title={t.servicesPage.processTitle} tone="dark" />
          <div className="mt-10 grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 sm:mt-12 sm:grid-cols-2 lg:grid-cols-4">
            {t.process.steps.map((p, idx) => (
              <div key={idx} className="bg-graphite/95 p-6 sm:p-7">
                <div className="flex items-center justify-between">
                  <span className="font-display text-[13px] font-extrabold tracking-[0.08em] text-red tnum">
                    {bookingProcess[idx]?.step ?? String(idx + 1).padStart(2, "0")}
                  </span>
                  <span className="h-1.5 w-1.5 rounded-full bg-white/25" aria-hidden="true" />
                </div>
                <h3 className="mt-4 font-display text-[15.5px] font-bold leading-snug tracking-[-0.015em] text-white">
                  {p.title}
                </h3>
                <p className="mt-2 text-[13px] leading-6 text-ivory/60">{p.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
