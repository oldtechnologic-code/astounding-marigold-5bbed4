"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, ChevronDown, MessageCircle } from "lucide-react";
import type { Locale } from "@/lib/messages";
import { localizedPath } from "@/lib/i18n-routing";
import { configuredWhatsAppDigits } from "@/lib/contact-links";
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
  const whatsappDigits = configuredWhatsAppDigits(phone);
  const wa = (text: string) => whatsappDigits
    ? `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(text)}`
    : null;
  const whatsappHref = wa(copy.whatsappMessage);

  const formRef = useRef<HTMLDivElement | null>(null);
  const [stickyHidden, setStickyHidden] = useState(true);
  const [afterHero, setAfterHero] = useState(false);
  /* Service sélectionné : celui de l'URL à l'arrivée (boutons « Choisir »,
     ligne de la page d'accueil), sinon la première formule. */
  const [service, setService] = useState<ChauffeurServiceId>(
    initialService ?? CHAUFFEUR_SERVICES[0],
  );

  /* Apparitions légères (une seule fois, seuil .1). L'attribut
     `data-anim` n'est posé QUE si l'animation peut jouer : sans
     JavaScript ou en mouvement réduit, tout reste visible. */
  useEffect(() => {
    const page = document.querySelector<HTMLElement>(".ch-page");
    if (!page || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const targets = page.querySelectorAll<HTMLElement>(
      ".ch-eyebrow, .ch-block__title, .ch-pill-item, .ch-stepcard",
    );
    page.dataset.anim = "on";
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            (entry.target as HTMLElement).dataset.inview = "true";
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.1, rootMargin: "0px 0px -10% 0px" },
    );
    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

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
    /* `data-theme="dark"` : les composants du thème clair du site
       (sur-titres, sous-titres, champs) résolvent leurs tokens sur le
       fond sombre de la page, au lieu d'être corrigés un par un. */
    <div className="ch-page" data-theme="dark">
      {/* 1. Hero de page (sombre, 88svh, Ken Burns) */}
      <header className="ch-hero" data-ch-block="hero">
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
            {whatsappHref ? (
              <a
                className="ch-whatsapp"
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
              >
                <span className="ch-whatsapp__circle" aria-hidden="true">
                  <MessageCircle className="h-5 w-5" strokeWidth={1.6} />
                </span>
                {copy.home.whatsapp}
              </a>
            ) : null}
          </div>
          <p className="ch-repere" style={{ marginBlockStart: 40 }}>
            <span className="ch-repere__rule" aria-hidden="true" />
            {copy.page.scroll}
          </p>
        </div>
        <span id="ch-hero-end" aria-hidden="true" />
      </header>

      {/* 1b. Réassurance en pastilles — mobile uniquement (remplace la
          section « Ce que nous pouvons affirmer »). */}
      <ul className="ch-pills" data-ch-block="pills" aria-label={copy.page.trustEyebrow}>
        {copy.page.trustShort.map((item) => (
          <li className="ch-pill-item" key={item}>
            <Check className="h-3.5 w-3.5" aria-hidden="true" strokeWidth={2.2} />
            {item}
          </li>
        ))}
      </ul>

      {/* 2. Trois façons de voyager */}
      <section className="ch-block ch-block--ink" data-ch-block="ways" aria-labelledby="ch-ways">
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
      <section className="ch-block ch-block--light" data-ch-block="steps" aria-labelledby="ch-steps">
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
          {/* Mobile : une seule ligne de réassurance sous les 3 étapes. */}
          <p className="ch-steps__note">{copy.page.noPayment}</p>
        </div>
      </section>

      {/* 4. Réassurance + 5. Formulaire */}
      <section className="ch-block ch-block--ink" data-ch-block="demande" aria-labelledby="ch-demande">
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

            {/* Sélecteur de service : accordéon (mobile), une seule ligne
                ouverte ; alimente le champ « service » du formulaire. */}
            <div className="ch-acc">
              {CHAUFFEUR_SERVICES.map((id) => {
                const item = copy.page.services[id];
                const open = service === id;
                return (
                  <div className="ch-acc__item" key={id} data-open={open ? "true" : "false"}>
                    <h3 className="ch-acc__heading">
                      <button
                        type="button"
                        className="ch-acc__head"
                        id={`ch-acc-head-${id}`}
                        aria-expanded={open}
                        aria-controls={`ch-acc-panel-${id}`}
                        onClick={() => setService(id)}
                      >
                        <span className="ch-acc__dot" aria-hidden="true" />
                        <span className="ch-acc__title">{item.title}</span>
                        <ChevronDown
                          className="ch-acc__chev h-5 w-5"
                          aria-hidden="true"
                          strokeWidth={1.8}
                        />
                      </button>
                    </h3>
                    <div
                      className="ch-acc__panel"
                      id={`ch-acc-panel-${id}`}
                      role="region"
                      aria-labelledby={`ch-acc-head-${id}`}
                      inert={!open}
                    >
                      <div className="ch-acc__panelInner">
                        <p className="ch-acc__desc">{item.description}</p>
                        <p className="ch-acc__idealLabel">{copy.page.idealFor}</p>
                        <ul className="ch-acc__ideal">
                          {item.ideal.map((bullet) => (
                            <li key={bullet}>{bullet}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div style={{ marginBlockStart: 40 }}>
              <ChauffeurForm
                locale={locale}
                phone={phone}
                initialService={initialService}
                service={service}
                onServiceChange={setService}
              />
            </div>

            {/* « Une question ? » : le lien WhatsApp passe sous le
                formulaire au lieu d'une section séparée. */}
            {whatsappHref ? (
              <a
                className="ch-wa-link"
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                {copy.home.whatsapp}
              </a>
            ) : null}
          </div>
        </div>
      </section>

      {/* 6. Bandeau final */}
      <section
        className="ch-block ch-block--ink"
        data-ch-block="band"
        aria-labelledby="ch-band"
        style={{ paddingBlockStart: 0 }}
      >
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
            {whatsappHref ? (
              <a
                className="ch-btn"
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                {copy.home.whatsapp}
              </a>
            ) : null}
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
        {whatsappHref ? (
          <a
            className="ch-whatsapp__circle"
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={copy.home.whatsapp}
          >
            <MessageCircle className="h-5 w-5" strokeWidth={1.6} />
          </a>
        ) : null}
      </div>
    </div>
  );
}
