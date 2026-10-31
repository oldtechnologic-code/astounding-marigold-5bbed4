"use client";

import Image from "next/image";
import { ArrowRight, MessageCircle } from "lucide-react";
import type { Locale } from "@/lib/messages";
import { configuredWhatsAppDigits } from "@/lib/contact-links";
import {
  CHAUFFEUR_MEDIA,
  CHAUFFEUR_SERVICES,
  type ChauffeurServiceId,
  chauffeurCopy,
} from "@/data/chauffeur";
import { PageIntro } from "@/components/site/page-intro";
import { ChauffeurForm } from "./chauffeur-form";
import "./chauffeur.css";
import "@/app/pages-2026.css";

/**
 * LOCATION AVEC CHAUFFEUR — demande de trajet.
 *
 * La page ne décrit plus un service photographique plein écran : un
 * en-tête clair, trois formules à filets, le déroulé de la demande,
 * puis le formulaire. Toute la logique est inchangée (trois formules,
 * présélection par `?service=`, formulaire WhatsApp).
 */
export function ChauffeurPageClient({
  locale,
  phone,
  initialService,
  hasHeroPhoto,
}: {
  locale: Locale;
  phone: string;
  initialService: ChauffeurServiceId | null;
  hasHeroPhoto: boolean;
}) {
  const copy = chauffeurCopy[locale];
  const whatsappDigits = configuredWhatsAppDigits(phone);
  const whatsappHref = whatsappDigits
    ? `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(copy.whatsappMessage)}`
    : null;

  return (
    <div className="pg">
      <div className="pg__inner">
        <PageIntro
          eyebrow={copy.page.eyebrow}
          title={copy.page.heroTitle.includes(copy.page.heroAccent)
            ? copy.page.heroTitle
            : `${copy.page.heroTitle} ${copy.page.heroAccent}`}
          lead={copy.page.heroIntro}
          media={
            <Image
              src={hasHeroPhoto ? CHAUFFEUR_MEDIA.pageHero : CHAUFFEUR_MEDIA.fallback}
              alt={hasHeroPhoto ? copy.page.heroAlt : copy.page.altFallback}
              width={1200}
              height={800}
              priority
              sizes="(min-width: 900px) 42vw, 92vw"
            />
          }
          actions={
            <>
              <a className="btn-primary" href="#demande">
                {copy.page.cta}
                <ArrowRight className="rtl-flip h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
              </a>
              {whatsappHref ? (
                <a
                  className="pg-btn-outline"
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MessageCircle className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                  {copy.home.whatsapp}
                </a>
              ) : null}
            </>
          }
        />

        {/* 1. Trois formules — liste à filets, chaque ligne mène au formulaire. */}
        <section className="pg-sect pg-sect--line" aria-labelledby="ch-ways">
          <div className="pg-sect__head">
            <p className="pg-eyebrow">{copy.page.waysEyebrow}</p>
            <h2 className="pg-h2" id="ch-ways">
              {copy.page.waysTitle}
            </h2>
          </div>
          <div className="pg-cols">
            {CHAUFFEUR_SERVICES.map((service, index) => {
              const item = copy.page.services[service];
              return (
                <article className="pg-col" key={service} id={`formule-${service}`}>
                  <span className="pg-col__index">{String(index + 1).padStart(2, "0")}</span>
                  <h3 className="pg-col__title">{item.title}</h3>
                  <p className="pg-col__desc">{item.description}</p>
                  <p className="pg-col__index" style={{ marginBlockStart: "1rem", color: "hsl(var(--muted-ink))" }}>
                    {copy.page.idealFor}
                  </p>
                  <ul className="pg-col__desc" style={{ margin: 0, paddingInlineStart: "1.1rem" }}>
                    {item.ideal.map((bullet) => (
                      <li key={bullet} style={{ marginBlockStart: "0.3rem" }}>
                        {bullet}
                      </li>
                    ))}
                  </ul>
                  <p style={{ marginBlockStart: "1.1rem" }}>
                    <a className="link-accent text-sm" href="#demande">
                      {copy.page.choose}
                      <ArrowRight className="rtl-flip h-4 w-4" strokeWidth={2} aria-hidden="true" />
                    </a>
                  </p>
                </article>
              );
            })}
          </div>
        </section>

        {/* 2. Déroulé — trois temps. */}
        <section className="pg-sect pg-sect--ink" aria-labelledby="ch-steps">
          <div className="pg-sect__head">
            <p className="pg-eyebrow">{copy.page.stepsEyebrow}</p>
            <h2 className="pg-h2" id="ch-steps">
              {copy.page.stepsTitle}
            </h2>
          </div>
          <ol className="pg-steps" style={{ borderBlockStartColor: "hsl(var(--on-ink) / 0.16)" }}>
            {copy.page.steps.map((step, index) => (
              <li className="pg-step" key={step.title} style={{ borderColor: "hsl(var(--on-ink) / 0.16)" }}>
                <span className="pg-step__num" style={{ color: "hsl(var(--brand-champagne-ch))" }}>
                  {String(index + 1).padStart(2, "0")}
                </span>
                <h3 className="pg-step__title" style={{ color: "hsl(var(--on-ink))" }}>
                  {step.title}
                </h3>
                <p className="pg-step__desc" style={{ color: "hsl(var(--on-ink) / 0.72)" }}>
                  {step.description}
                </p>
              </li>
            ))}
          </ol>
          <p className="pg-sect__lead" style={{ marginBlockStart: "1.5rem" }}>
            {copy.page.noPayment}
          </p>
        </section>

        {/* 3. Formulaire — la seule action de la page. */}
        <section
          id="demande"
          className="pg-sect pg-sect--line"
          aria-labelledby="ch-demande"
          style={{ scrollMarginBlockStart: "calc(var(--ahd-h, 64px) + 1rem)" }}
        >
          <div className="pg-grid-form">
            <div>
              <p className="pg-eyebrow">{copy.page.formEyebrow}</p>
              <h2 className="pg-h2" id="ch-demande">
                {copy.page.formTitle}
              </h2>
              <p className="pg-sect__lead">{copy.page.formIntro}</p>
              <ul className="pg-list" style={{ marginBlockStart: "1.5rem" }}>
                {copy.page.trust.map((item, index) => (
                  <li
                    className="pg-list__item"
                    key={item}
                    style={{ gridTemplateColumns: "2.5rem minmax(0, 1fr)" }}
                  >
                    <span className="pg-list__num" aria-hidden="true">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <p className="pg-list__desc" style={{ marginBlockStart: 0 }}>
                      {item}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
            <ChauffeurForm
              locale={locale}
              phone={phone}
              initialService={initialService}
              service={initialService}
            />
          </div>
        </section>

        <div className="pg-cta">
          <div>
            <h2 className="pg-cta__title">{copy.page.bandTitle}</h2>
            <p className="pg-cta__text">{copy.page.bandText}</p>
          </div>
          <div className="pg-actions" style={{ marginBlockStart: 0 }}>
            {whatsappHref ? (
              <a className="pg-btn-outline" href={whatsappHref} target="_blank" rel="noopener noreferrer">
                <MessageCircle className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                {copy.home.whatsapp}
              </a>
            ) : null}
            <a className="btn-primary" href="#demande">
              {copy.page.cta}
              <ArrowRight className="rtl-flip h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
