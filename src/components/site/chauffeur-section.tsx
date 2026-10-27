import Image from "next/image";
import Link from "next/link";
import { ArrowRight, MapPin, MessageCircle } from "lucide-react";
import type { Locale } from "@/lib/messages";
import { localizedPath } from "@/lib/i18n-routing";
import {
  CHAUFFEUR_MEDIA,
  CHAUFFEUR_SERVICES,
  CHAUFFEUR_SLUGS,
  type ChauffeurServiceId,
  chauffeurCopy,
} from "@/data/chauffeur";
import { ChauffeurReveal } from "./chauffeur-reveal";
import "./chauffeur.css";

/** Lien de service avec pré-sélection : `?service=…#demande`. */
function serviceHref(locale: Locale, service: string) {
  const base = localizedPath(CHAUFFEUR_SLUGS[locale], locale);
  return `${base}?service=${service}#demande`;
}

function whatsappHref(phone: string, message: string) {
  const digits = phone.replace(/[^0-9]/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

/**
 * Icônes de ligne — trait doré nu, sans pastille (mobile uniquement).
 *
 * Tracés volontairement simples (lisibles à 24 px) et écrits à la main :
 * chaque chemin porte `pathLength="1"`, ce qui permet à la CSS d'animer
 * `stroke-dashoffset` de 1 à 0 — le tracé se termine donc toujours à
 * 100 %, quelle que soit la longueur réelle du chemin. Sans JS ou avec
 * `prefers-reduced-motion`, aucune dash n'est posée : l'icône est
 * entièrement dessinée.
 */
function ServiceGlyph({ service }: { service: ChauffeurServiceId }) {
  return (
    <svg
      className="ch-step__icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {service === "transfert" ? (
        /* Avion incliné en diagonale — icône « Plane » de lucide. */
        <path
          pathLength={1}
          d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"
        />
      ) : null}
      {service === "dispo" ? (
        /* Clé — chauffeur à disposition */
        <>
          <circle pathLength={1} cx="8" cy="16" r="4.2" />
          <path pathLength={1} d="M11.1 12.9 20.5 3.5" />
          <path pathLength={1} d="M16.6 7.4l1.9 1.9M14.1 9.9l1.9 1.9" />
        </>
      ) : null}
      {service === "circuit" ? (
        /* Boussole — circuits touristiques */
        <>
          <circle pathLength={1} cx="12" cy="12" r="9" />
          <path pathLength={1} d="M15.7 8.3 13 13l-4.7 2.7L11 11l4.7-2.7Z" />
        </>
      ) : null}
    </svg>
  );
}

/**
 * SECTION D'ACCUEIL — « Le Maroc, côté passager ».
 *
 * Server Component : seul le reveal (attribut `data-inview`) est client.
 * Aucune information inventée : ni tarif, ni délai, ni avis, ni garantie.
 *
 * MOBILE (< 1024 px) : composition « conciergerie d'hôtel de prestige »
 * (bannière plein cadre, en-tête centré, panneau de 3 lignes, une seule
 * action) — voir le bloc `@media (max-width: 1023.98px)` de chauffeur.css.
 * DESKTOP (≥ 1024 px) : mise en page d'origine, strictement inchangée.
 */
export function ChauffeurSection({
  locale,
  phone,
  hasPhoto,
  hasInterior,
}: {
  locale: Locale;
  phone: string;
  hasPhoto: boolean;
  hasInterior: boolean;
}) {
  const copy = chauffeurCopy[locale];
  const pageHref = localizedPath(CHAUFFEUR_SLUGS[locale], locale);

  return (
    <>
      <svg width="0" height="0" aria-hidden="true" focusable="false" style={{ position: "absolute" }}>
        <defs>
          <clipPath id="ch-arch-clip" clipPathUnits="objectBoundingBox">
            <path d="M0,1 V0.4724 C0,0.2835 0.3067,0.1732 0.5,0 C0.6933,0.1732 1,0.2835 1,0.4724 V1 Z" />
          </clipPath>
        </defs>
      </svg>
      <ChauffeurReveal
      as="section"
      className="ch-section"
      id="chauffeur"
      aria-labelledby="chauffeur-title"
    >
      {/* Arche marocaine (mobile uniquement) : la photo est NETTE,
          découpée par la forme ; le contour doré se trace par-dessus. */}
      <div className="ch-arch">
        <div className="ch-arch__reveal">
          <div className="ch-arch__photo">
            {/* eslint-disable-next-line @next/next/no-img-element -- ratio
                natif 736 × 589, réduit ici (jamais agrandi), chargement
                différé et dimensions explicites. */}
            <img
              className="ch-arch__img"
              src="/images/chauffeur-banner.webp"
              alt=""
              width={736}
              height={589}
              loading="lazy"
              decoding="async"
            />
            <span className="ch-arch__fade" aria-hidden="true" />
          </div>
        </div>
        <svg
          className="ch-arch__frame"
          viewBox="-14 -16 328 270"
          fill="none"
          aria-hidden="true"
          focusable="false"
        >
          <path
            pathLength={1}
            d="M-12,254 V120 C-12,66 90,36 150,-14 C210,36 312,66 312,120 V254"
            stroke="currentColor"
            strokeWidth={1}
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </div>

      <div className="ch-shell">
        <div className="ch-grid">
          {/* Colonne éditoriale : eyebrow → titre → intro → itinéraire → CTA */}
          <div className="ch-col-text">
            <p className="ch-eyebrow">
              <span className="ch-eyebrow__rule" aria-hidden="true" />
              <span className="ch-eyebrow__long">{copy.home.eyebrow}</span>
              {/* Sur-titre court, sur une seule ligne : mobile uniquement. */}
              <span className="ch-eyebrow__short">{copy.home.eyebrowShort}</span>
              <span className="ch-eyebrow__rule" aria-hidden="true" />
            </p>

            <h2 className="ch-title" id="chauffeur-title">
              <span className="ch-line">
                <span className="ch-line__inner">{copy.home.titleA}</span>
              </span>
              <span className="ch-line">
                <span className="ch-line__inner">
                  {copy.home.titleB.replace(copy.home.titleAccent, "").trim()}{" "}
                  <span className="ch-accent">{copy.home.titleAccent}</span>
                </span>
              </span>
            </h2>

            {/* Intro : masquée en mobile (elle répète les trois lignes). */}
            <p className="ch-intro">{copy.home.intro}</p>

            {/* Itinéraire : rail pointillé côté desktop, panneau unique en mobile */}
            <nav className="ch-route" aria-label={copy.home.routeLabel}>
              {CHAUFFEUR_SERVICES.map((service, i) => {
                return (
                  <Link key={service} className="ch-step" href={serviceHref(locale, service)}>
                    <span className="ch-step__node" aria-hidden="true" />
                    <ServiceGlyph service={service} />
                    <span className="ch-step__index" aria-hidden="true">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="ch-step__body">
                      <span className="ch-step__title">
                        {copy.page.services[service].title}
                      </span>
                      <span className="ch-step__desc">{copy.home.lines[i]}</span>
                    </span>
                    <ArrowRight
                      className="ch-step__arrow h-5 w-5 rtl:-scale-x-100"
                      aria-hidden="true"
                      strokeWidth={1.6}
                    />
                  </Link>
                );
              })}
            </nav>

            {/* Actions */}
            <div className="ch-actions">
              <Link className="ch-cta" href={pageHref}>
                <span className="ch-cta__fill" aria-hidden="true" />
                <span className="ch-cta__label">
                  <strong>{copy.home.cta}</strong>
                  <span>{copy.home.ctaSub}</span>
                </span>
                <span className="ch-cta__circle" aria-hidden="true">
                  <ArrowRight className="h-4 w-4 rtl:-scale-x-100" strokeWidth={2} />
                </span>
              </Link>

              <a
                className="ch-whatsapp"
                href={whatsappHref(phone, copy.whatsappMessage)}
                target="_blank"
                rel="noopener noreferrer"
              >
                <span className="ch-whatsapp__circle" aria-hidden="true">
                  <MessageCircle className="h-5 w-5" strokeWidth={1.6} />
                </span>
                {copy.home.whatsapp}
              </a>

              <p className="ch-micro">{copy.home.micro}</p>
            </div>

            {/* Teaser mobile : « Devis sur demande · Sans engagement ».
                Bloc distinct, sous la rangée d'action (masqué en desktop). */}
            <p className="ch-micro-teaser">{copy.home.microTeaser}</p>
          </div>

          {/* Colonne visuelle — desktop uniquement (masquée en mobile) */}
          <div className="ch-col-media">
            <div className="ch-media">
              <div className="ch-media__frame">
                {hasPhoto ? (
                  <Image
                    className="ch-media__img"
                    src={CHAUFFEUR_MEDIA.portrait}
                    alt={copy.home.photoAlt}
                    fill
                    sizes="(min-width: 1024px) 60vw, 100vw"
                    style={{ objectFit: "cover" }}
                  />
                ) : (
                  /* Repli : meilleure photo de flotte existante, sans aucune
                     image distante. TODO(owner) : déposer le visuel définitif
                     pour retirer ce repli. */
                  <Image
                    className="ch-media__img"
                    src={CHAUFFEUR_MEDIA.fallback}
                    alt={copy.page.altFallback}
                    fill
                    sizes="(min-width: 1024px) 60vw, 100vw"
                    style={{ objectFit: "cover" }}
                  />
                )}
              </div>
              <span className="ch-media__scrim" aria-hidden="true" />
              <p className="ch-chip">
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" strokeWidth={1.8} />
                {copy.home.chip}
              </p>
              {hasInterior ? (
                <div className="ch-media__inset">
                  <Image
                    src={CHAUFFEUR_MEDIA.interior}
                    alt=""
                    fill
                    sizes="(min-width: 1024px) 24vw, 0vw"
                    style={{ objectFit: "cover" }}
                  />
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </ChauffeurReveal>
    </>
  );
}
