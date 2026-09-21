"use client";

import { Target, Eye, Award, ShieldCheck, Users, Car } from "lucide-react";
import { useI18n } from "@/components/site/i18n-provider";
import { PageHeader } from "@/components/site/page-header";
import { SectionHeading } from "@/components/ui/section-heading";

const valueIcons = [Target, Eye, Award];
const stepIcons = [Users, Car, ShieldCheck];

export function AboutClient() {
  const { t } = useI18n();
  return (
    <>
      <PageHeader eyebrow={t.about.eyebrow} title={t.about.title} description={t.about.desc} />

      <section className="section-y bg-background">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow={t.about.sectionEyebrow}
            title={t.about.sectionTitle}
            description={t.about.sectionDesc}
          />
          <div className="section-gap grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-border bg-border md:grid-cols-3">
            {t.about.values.map((v, idx) => {
              const Icon = valueIcons[idx];
              return (
                <div key={idx} className="group relative bg-surface p-5 transition-colors duration-300 hover:bg-surface-muted/40 sm:p-6">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-gold/30 bg-gold-soft/60 text-gold-deep transition-all duration-500 ease-out group-hover:-translate-y-0.5 group-hover:border-gold group-hover:bg-gold-soft">
                    {Icon && <Icon className="h-[19px] w-[19px]" strokeWidth={1.8} />}
                  </span>
                  <h3 className="arc-block-title mt-4 text-foreground">{v.title}</h3>
                  <p className="mt-1.5 text-[13px] leading-6 text-foreground-soft">{v.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="band-dark section-y text-ivory">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading eyebrow={t.about.stepsEyebrow} title={t.about.stepsTitle} tone="dark" />
          <ol className="section-gap grid grid-cols-1 gap-7 sm:grid-cols-3 sm:gap-8">
            {t.about.steps.map((s, idx) => {
              const Icon = stepIcons[idx];
              return (
                <li key={idx} className="group relative border-t border-white/12 pt-6">
                  <span className="rule-gold rule-gold--night absolute -top-px start-0 h-px w-14" aria-hidden="true" />
                  <div className="flex items-center gap-3.5">
                    <span className="font-display text-[13px] font-extrabold text-red-lift tnum">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/[0.05]">
                      {Icon && <Icon className="h-4.5 w-4.5 text-ivory/85" strokeWidth={1.9} />}
                    </span>
                  </div>
                  <h3 className="arc-block-title mt-3.5 text-white">{s.title}</h3>
                  <p className="mt-2 text-[13px] leading-6 text-on-night-soft">{s.desc}</p>
                </li>
              );
            })}
          </ol>
        </div>
      </section>
    </>
  );
}
