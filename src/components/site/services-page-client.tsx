"use client";

import { useI18n } from "@/components/site/i18n-provider";
import { PageHeader } from "@/components/site/page-header";
import { SectionHeading } from "@/components/ui/section-heading";
import { Reveal, stagger } from "@/components/site/reveal";
import { services, bookingProcess } from "@/lib/content";

export function ServicesPageClient() {
  const { t } = useI18n();
  return (
    <>
      <PageHeader eyebrow={t.servicesPage.eyebrow} title={t.servicesPage.title} description={t.servicesPage.desc} />

      {/* Services — liste éditoriale à filets (pas de mosaïque de cartes).
          Rythme resserré (py-3.5) : la liste se lit d'un bloc. Chaque
          ligne reçoit la médaille champagne partagée et son rang en or.
          `section-y--tight` : la respiration AVANT et APRÈS la liste est
          divisée par deux — la liste commence juste sous le bandeau et
          se termine juste avant le processus, sans trou de chaque côté. */}
      <section className="section-y section-y--tight bg-background">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <ul className="border-t border-border">
            {t.services.items.map((s, idx) => {
              const Icon = services[idx]?.icon;
              return (
                <li
                  key={idx}
                  className="group relative border-b border-border transition-colors duration-300 last:border-b-0 hover:bg-surface-muted/40"
                >
                  <Reveal variant="line" delay={stagger(idx)}>
                    <div className="grid grid-cols-[auto_1fr] items-start gap-x-4 gap-y-2 py-3.5 sm:grid-cols-[auto_1fr_auto] sm:gap-x-5 sm:px-3">
                      <span className="icon-medal h-10 w-10 transition-transform duration-500 ease-out group-hover:-translate-y-0.5">
                        {Icon && <Icon className="h-[19px] w-[19px]" strokeWidth={1.9} />}
                      </span>
                      <div className="min-w-0">
                        <h3 className="arc-block-title text-[15.5px] text-foreground transition-colors duration-300 group-hover:text-red-deep sm:text-[16px]">{s.title}</h3>
                        <p className="mt-1 max-w-xl text-[13px] leading-[1.55] text-foreground-soft">{s.desc}</p>
                      </div>
                      <span className="tnum hidden pt-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-gold-deep/70 transition-colors duration-300 group-hover:text-gold-deep sm:block">
                        {String(idx + 1).padStart(2, "0")} / 06
                      </span>
                    </div>
                  </Reveal>
                  <span className="rule-gold absolute inset-x-0 bottom-[-1px] h-px opacity-0 transition-opacity duration-500 group-hover:opacity-100" aria-hidden="true" />
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* Process — quatre temps. Même registre serré que la liste :
          les deux blocs de la page se suivent sans bande vide. */}
      <section className="band-dark section-y section-y--tight text-ivory">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <SectionHeading eyebrow={t.servicesPage.processEyebrow} title={t.servicesPage.processTitle} tone="dark" />
          <div className="section-gap grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-4">
            {t.process.steps.map((p, idx) => (
              <Reveal key={idx} variant="card" delay={stagger(idx)} className="min-w-0">
                <div className="group relative h-full bg-graphite/95 p-4 transition-colors duration-300 hover:bg-charcoal sm:p-5">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-[13px] font-extrabold tracking-[0.08em] text-red-lift tnum">
                      {bookingProcess[idx]?.step ?? String(idx + 1).padStart(2, "0")}
                    </span>
                    <span className="h-1.5 w-1.5 rounded-full bg-gold/60 transition-transform duration-500 ease-out group-hover:scale-150" aria-hidden="true" />
                  </div>
                  <h3 className="arc-block-title mt-3 text-white">
                    {p.title}
                  </h3>
                  <p className="mt-1.5 text-[13px] leading-6 text-on-night-soft">{p.desc}</p>
                  <span
                    className="rule-gold rule-gold--night absolute inset-x-4 bottom-0 h-px opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                    aria-hidden="true"
                  />
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
