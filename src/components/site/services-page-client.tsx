"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useI18n } from "@/components/site/i18n-provider";
import { PageIntro } from "@/components/site/page-intro";
import { services } from "@/lib/content";
import { localizedPath } from "@/lib/i18n-routing";
import "@/app/pages-2026.css";

export function ServicesPageClient() {
  const { t, locale } = useI18n();
  return (
    <div className="pg">
      <div className="pg__inner">
        <PageIntro
          eyebrow={t.servicesPage.eyebrow}
          title={t.servicesPage.title}
          lead={t.servicesPage.desc}
        />

        {/* Les outils du site — une liste à filets, numérotée, sans cartes. */}
        <section className="pg-sect pg-sect--line">
          <ul className="pg-list">
            {t.services.items.map((item, index) => {
              const Icon = services[index]?.icon;
              return (
                <li className="pg-list__item" key={item.title}>
                  <span className="pg-list__num" aria-hidden="true">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div className="min-w-0">
                    <h2 className="pg-list__title">{item.title}</h2>
                    <p className="pg-list__desc">{item.desc}</p>
                  </div>
                  {Icon ? (
                    <span className="pg-list__icon" aria-hidden="true">
                      <Icon className="h-[18px] w-[18px]" strokeWidth={1.8} />
                    </span>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </section>

        {/* Parcours en ligne — trois temps sur encre, à plat. */}
        <section className="pg-sect pg-sect--ink" aria-labelledby="services-process">
          <div className="pg-sect__head">
            <p className="pg-eyebrow">{t.servicesPage.processEyebrow}</p>
            <h2 className="pg-h2" id="services-process">
              {t.servicesPage.processTitle}
            </h2>
          </div>
          <ol className="pg-steps" style={{ borderBlockStartColor: "hsl(var(--on-ink) / 0.16)" }}>
            {t.process.steps.map((step, index) => (
              <li
                className="pg-step"
                key={step.title}
                style={{ borderColor: "hsl(var(--on-ink) / 0.16)" }}
              >
                <span className="pg-step__num" style={{ color: "hsl(var(--brand-champagne-ch))" }}>
                  {String(index + 1).padStart(2, "0")}
                </span>
                <h3 className="pg-step__title" style={{ color: "hsl(var(--on-ink))" }}>
                  {step.title}
                </h3>
                <p className="pg-step__desc" style={{ color: "hsl(var(--on-ink) / 0.72)" }}>
                  {step.desc}
                </p>
              </li>
            ))}
          </ol>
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
