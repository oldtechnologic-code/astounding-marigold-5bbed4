"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useI18n } from "@/components/site/i18n-provider";
import { PageIntro } from "@/components/site/page-intro";
import { localizedPath } from "@/lib/i18n-routing";
import "@/app/pages-2026.css";

/**
 * À PROPOS — ce que le site fait, et rien de plus.
 *
 * Trois valeurs (ce que le site publie), trois étapes (le parcours d'une
 * demande). Aucun chiffre, aucune ancienneté, aucun engagement qui ne
 * soit déjà écrit ailleurs sur le site.
 */
export function AboutClient() {
  const { t, locale } = useI18n();
  return (
    <div className="pg">
      <div className="pg__inner">
        <PageIntro eyebrow={t.about.eyebrow} title={t.about.title} lead={t.about.desc} />

        <section className="pg-sect pg-sect--line" aria-labelledby="about-values">
          <div className="pg-sect__head">
            <p className="pg-eyebrow">{t.about.sectionEyebrow}</p>
            <h2 className="pg-h2" id="about-values">
              {t.about.sectionTitle}
            </h2>
            <p className="pg-sect__lead">{t.about.sectionDesc}</p>
          </div>
          <div className="pg-cols">
            {t.about.values.map((value, index) => (
              <article className="pg-col" key={value.title}>
                <span className="pg-col__index">{String(index + 1).padStart(2, "0")}</span>
                <h3 className="pg-col__title">{value.title}</h3>
                <p className="pg-col__desc">{value.desc}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="pg-sect pg-sect--ink" aria-labelledby="about-steps">
          <div className="pg-sect__head">
            <p className="pg-eyebrow">{t.about.stepsEyebrow}</p>
            <h2 className="pg-h2" id="about-steps">
              {t.about.stepsTitle}
            </h2>
          </div>
          <ol className="pg-steps" style={{ borderBlockStartColor: "hsl(var(--on-ink) / 0.16)" }}>
            {t.about.steps.map((step, index) => (
              <li className="pg-step" key={step.title} style={{ borderColor: "hsl(var(--on-ink) / 0.16)" }}>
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
            <h2 className="pg-cta__title">{t.chrome.selection.title}</h2>
            <p className="pg-cta__text">{t.chrome.selection.desc}</p>
          </div>
          <Link href={localizedPath("/vehicules", locale)} className="btn-primary">
            {t.chrome.selection.cta}
            <ArrowRight className="rtl-flip h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
