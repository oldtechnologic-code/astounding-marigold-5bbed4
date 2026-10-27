"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, MessageCircle } from "lucide-react";
import type { Locale } from "@/lib/messages";
import { localizedPath } from "@/lib/i18n-routing";
import {
  CHAUFFEUR_MEDIA,
  CHAUFFEUR_SERVICES,
  CHAUFFEUR_SLUGS,
  type ChauffeurServiceId,
  chauffeurCopy,
} from "@/data/chauffeur";
import { ChauffeurForm } from "./chauffeur-form";
import "./chauffeur.css";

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
  const wa = (text: string) =>
    `https://wa.me/${phone.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(text)}`;

  const formRef = useRef<HTMLDivElement | null>(null);
  const [stickyHidden, setStickyHidden] = useState(true);
  const [afterHero, setAfterHero] = useState(false);

  // Barre collante : visible après le hero, masquée quand le formulaire
  // est à l'écran (IntersectionObserver, aucun écouteur de scroll).
  useEffect(() => {
    const hero = document.getElementById("ch-hero-end");
    const form = formRef.current;
    if (!hero || !form || typeof IntersectionObserver === "undefined") return;
    const heroObs = new IntersectionObserver(
      ([e]) => setAfterHero(!e.isIntersecting),
      { threshold: 0 },
    );
    const formObs = new IntersectionObserver(
      ([e]) => setStickyHidden(e.isIntersecting),
      { threshold: 0.15 },
    );
    heroObs.observe(hero);
    formObs.observe(form);
    return () => {
      heroObs.disconnect();
      formObs.disconnect();
    };
  }, []);

  /** Présélection + défilement doux (instantané en mouvement réduit). */
  const choose = (service: ChauffeurServiceId) => {
    const url = new URL(window.location.href);
    url.searchParams.set("service", service);
    url.hash = "demande";
    window.history.replaceState(null, "", url.toString());
    const target = document.getElementById("demande");
    if (!target) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    // Le champ de formulaire n'est pas monté côté client : on laisse le
    // lecteur d'écran annoncer la section.
    requestAnimationFrame(() => {
      const fieldset = target.querySelector<HTMLElement>("button, input, select");
      fieldset?.focus({ preventScroll: true });
    });
  };

  return (
    <>
      {/* 1. Hero de page (sombre, 88svh, Ken Burns) */}
      <header className="ch-hero">
        {hasHeroPhoto ? (
          <div className="ch-hero__media">
            <Image
              src={CHAUFFEUR_MEDIA.pageHero}
              alt={copy.page.heroAlt}
              fill
              priority
              sizes="100vw"
              style={{ objectFit: "cover" }}
            />
          </div>
        ) : (
          <div className="ch-hero__media">
            <Image
              src={CHAUFFEUR_MEDIA.fallback}
              alt={copy.page.altFallback}
              fill
              priority
              sizes="100vw"
              style={{ objectFit: "cover" }}
            />
          </div>
        )}
        <span className="ch-hero__scrim" aria-hidden="true" />
        <div className="ch-hero__inner">
          <p className="ch-eyebrow">
            <span className="ch-eyebrow__rule" aria-hidden="true" />
            {copy.page.eyebrow}
          </p>
          <h1 className="ch-title" style={{ marginBlockStart: 24 }}>
            <span className="ch-line">
              <span className="ch-line__inner" style={{ animation: "none", transform: "none" }}>
                {copy.page.heroTitle.replace(copy.page.heroAccent, "").trim()}{" "}
                <span className="ch-accent" style={{ animation: "none", opacity: 1, filter: "none" }}>
                  {copy.page.heroAccent}
                </span>
              </span>
            </span>
          </h1>
          <p className="ch-intro">{copy.page.heroIntro}</p>
          <div className="ch-hero__actions">
            <a className="ch-cta" href="#demande">
              <span className="ch-cta__fill" aria-hidden="true" />
              <span className="ch-cta__label">
                <strong>{copy.page.cta}</strong>
                <span>{copy.home.ctaSub}</span>
              </span>
              <span className="ch-cta__circle" aria-hidden="true">
                <ArrowRight className="h-4 w-4 rtl:-scale-x-100" strokeWidth={2} />
              </span>
            </a>
            <a
              className="ch-whatsapp"
              href={wa(copy.whatsappMessage)}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span className="ch-whatsapp__circle" aria-hidden="true">
                <MessageCircle className="h-5 w-5" strokeWidth={1.6} />
              </span>
              {copy.home.whatsapp}
            </a>
          </div>
          <p className="ch-repere" style={{ marginBlockStart: 40 }}>
            <span className="ch-repere__rule" aria-hidden="true" />
            {copy.page.scroll}
          </p>
        </div>
        <span id="ch-hero-end" aria-hidden="true" />
      </header>

      {/* 2. Trois façons de voyager */}
      <section className="ch-block ch-block--ink" aria-labelledby="ch-ways">
        <div className="ch-block__inner">
          <p className="ch-eyebrow">
            <span className="ch-eyebrow__rule" aria-hidden="true" />
            {copy.page.waysEyebrow}
          </p>
          <h2 className="ch-block__title" id="ch-ways" style={{ marginBlockStart: 20 }}>
            {copy.page.waysTitle}
          </h2>
          <div className="ch-ways">
            {CHAUFFEUR_SERVICES.map((service) => {
              const item = copy.page.services[service];
              return (
                <article className="ch-way" key={service} id={`formule-${service}`}>
                  <h3 className="ch-way__title">{item.title}</h3>
                  <div>
                    <p className="ch-way__desc">{item.description}</p>
                    <p className="ch-way__idealLabel" style={{ marginBlockStart: 20 }}>
                      {copy.page.idealFor}
                    </p>
                    <ul className="ch-way__ideal">
                      {item.ideal.map((bullet) => (
                        <li key={bullet}>{bullet}</li>
                      ))}
                    </ul>
                  </div>
                  <button type="button" className="ch-btn" onClick={() => choose(service)}>
                    {copy.page.choose}
                    <ArrowRight className="h-4 w-4 rtl:-scale-x-100" aria-hidden="true" />
                  </button>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. Comment ça marche */}
      <section className="ch-block ch-block--light" aria-labelledby="ch-steps">
        <div className="ch-block__inner">
          <p className="ch-eyebrow" style={{ color: "hsl(var(--neutral-39))" }}>
            <span
              className="ch-eyebrow__rule"
              style={{ backgroundColor: "hsl(var(--neutral-15) / 0.3)" }}
              aria-hidden="true"
            />
            {copy.page.stepsEyebrow}
          </p>
          <h2
            className="ch-block__title"
            id="ch-steps"
            style={{ marginBlockStart: 20, color: "hsl(var(--neutral-15))" }}
          >
            {copy.page.stepsTitle}
          </h2>
          <ol className="ch-steps">
            {copy.page.steps.map((step) => (
              <li className="ch-stepcard" key={step.title}>
                <span className="ch-stepcard__node" aria-hidden="true" />
                <h3 className="ch-stepcard__title">{step.title}</h3>
                <p className="ch-stepcard__desc">{step.description}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 4. Réassurance + 5. Formulaire */}
      <section className="ch-block ch-block--ink" aria-labelledby="ch-demande">
        <div className="ch-block__inner">
          <p className="ch-eyebrow">
            <span className="ch-eyebrow__rule" aria-hidden="true" />
            {copy.page.trustEyebrow}
          </p>
          <h2 className="ch-block__title" id="ch-trust" style={{ marginBlockStart: 20 }}>
            {copy.page.trustTitle}
          </h2>
          <div className="ch-trust">
            {copy.page.trust.map((item) => (
              <p className="ch-trust__item" key={item}>
                {item}
              </p>
            ))}
          </div>

          <div id="demande" ref={formRef} style={{ marginBlockStart: 96, scrollMarginBlockStart: 96 }}>
            <p className="ch-eyebrow">
              <span className="ch-eyebrow__rule" aria-hidden="true" />
              {copy.page.formEyebrow}
            </p>
            <h2 className="ch-block__title" id="ch-demande" style={{ marginBlockStart: 20 }}>
              {copy.page.formTitle}
            </h2>
            <p className="ch-intro">{copy.page.formIntro}</p>
            <div style={{ marginBlockStart: 40 }}>
              <ChauffeurForm locale={locale} phone={phone} initialService={initialService} />
            </div>
          </div>
        </div>
      </section>

      {/* 6. Bandeau final */}
      <section className="ch-block ch-block--ink" aria-labelledby="ch-band" style={{ paddingBlockStart: 0 }}>
        <div className="ch-block__inner">
          <div className="ch-band">
            <div>
              <h2 className="ch-band__title" id="ch-band">
                {copy.page.bandTitle}
              </h2>
              <p className="ch-intro" style={{ marginBlockStart: 8 }}>
                {copy.page.bandText}
              </p>
            </div>
            <a
              className="ch-btn"
              href={wa(copy.whatsappMessage)}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              {copy.home.whatsapp}
            </a>
          </div>
          <p className="ch-micro">
            <Link href={localizedPath("/", locale)} style={{ textDecoration: "underline", textUnderlineOffset: 3 }}>
              {copy.nav}
            </Link>
          </p>
        </div>
      </section>

      {/* 7. Barre CTA collante (mobile) */}
      <div className="ch-sticky" data-hidden={!afterHero || stickyHidden ? "true" : "false"}>
        <a className="ch-cta ch-sticky__cta" href="#demande" style={{ minBlockSize: 44 }}>
          <span className="ch-cta__fill" aria-hidden="true" />
          <span className="ch-cta__label">
            <strong style={{ fontSize: 14 }}>{copy.form.stickyCta}</strong>
          </span>
          <span className="ch-cta__circle" aria-hidden="true" style={{ inlineSize: 36, blockSize: 36, flexBasis: 36 }}>
            <ArrowRight className="h-4 w-4 rtl:-scale-x-100" strokeWidth={2} />
          </span>
        </a>
        <a
          className="ch-whatsapp__circle"
          href={wa(copy.whatsappMessage)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={copy.home.whatsapp}
        >
          <MessageCircle className="h-5 w-5" strokeWidth={1.6} />
        </a>
      </div>
    </>
  );
}
