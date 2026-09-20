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

      <section className="bg-background py-11 sm:py-14 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow={t.about.sectionEyebrow}
            title={t.about.sectionTitle}
            description={t.about.sectionDesc}
          />
          <div className="mt-10 grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-border bg-border sm:mt-12 md:grid-cols-3">
            {t.about.values.map((v, idx) => {
              const Icon = valueIcons[idx];
              return (
                <div key={idx} className="bg-surface p-6 transition-colors duration-300 hover:bg-surface-muted/50 sm:p-7">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-warm-white text-foreground">
                    {Icon && <Icon className="h-[19px] w-[19px]" strokeWidth={1.8} />}
                  </span>
                  <h3 className="mt-5 font-display text-[16.5px] font-bold tracking-[-0.015em] text-foreground">{v.title}</h3>
                  <p className="mt-2 text-[13.5px] leading-6 text-foreground-soft">{v.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="band-dark py-11 text-ivory sm:py-14 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading eyebrow={t.about.stepsEyebrow} title={t.about.stepsTitle} tone="dark" />
          <ol className="mt-10 grid grid-cols-1 gap-9 sm:mt-12 sm:grid-cols-3 sm:gap-8">
            {t.about.steps.map((s, idx) => {
              const Icon = stepIcons[idx];
              return (
                <li key={idx} className="relative border-t border-white/12 pt-6">
                  <span className="absolute -top-px start-0 h-px w-14 rule-red" aria-hidden="true" />
                  <div className="flex items-center gap-3.5">
                    <span className="font-display text-[13px] font-extrabold text-red tnum">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/[0.05]">
                      {Icon && <Icon className="h-4.5 w-4.5 text-ivory/85" strokeWidth={1.9} />}
                    </span>
                  </div>
                  <h3 className="mt-4 font-display text-[16.5px] font-bold tracking-[-0.015em] text-white">{s.title}</h3>
                  <p className="mt-2 text-[13.5px] leading-6 text-ivory/60">{s.desc}</p>
                </li>
              );
            })}
          </ol>
        </div>
      </section>
    </>
  );
}
