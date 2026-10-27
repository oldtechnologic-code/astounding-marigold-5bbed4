import Image from "next/image";
import Link from "next/link";
import { ArrowRight, MapPin, MessageCircle } from "lucide-react";
import type { Locale } from "@/lib/messages";
import { localizedPath } from "@/lib/i18n-routing";
import {
  CHAUFFEUR_MEDIA,
  CHAUFFEUR_SERVICES,
  CHAUFFEUR_SLUGS,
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
 * SECTION D'ACCUEIL — « Le Maroc, côté passager ».
 *
 * Server Component : seul le reveal (attribut `data-inview`) est client.
 * Aucune information inventée : ni tarif, ni délai, ni avis, ni garantie.
 *
 * @param hasPhoto     visuel 4:5 présent dans /public (sinon `ImageSlot`).
 * @param hasInterior  détail intérieur présent (incrustation desktop).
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
    <ChauffeurReveal
      as="section"
      className="ch-section"
      id="chauffeur"
      aria-labelledby="chauffeur-title"
    >
      <div className="ch-shell">
        <div className="ch-grid">
          {/* Colonne éditoriale : eyebrow → titre → intro → itinéraire → CTA */}
          <div className="ch-col-text">
            <p className="ch-eyebrow">
              <span className="ch-eyebrow__rule" aria-hidden="true" />
              {copy.home.eyebrow}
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

            <p className="ch-intro">{copy.home.intro}</p>

            {/* Itinéraire : rail pointillé, 3 lignes-liens vers la page */}
            <nav className="ch-route" aria-label={copy.home.routeLabel}>
              {CHAUFFEUR_SERVICES.map((service, i) => (
                <Link key={service} className="ch-step" href={serviceHref(locale, service)}>
                  <span className="ch-step__node" aria-hidden="true" />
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
              ))}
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
          </div>

          {/* Colonne visuelle */}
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
  );
}

/**
 * Repli : tant que `/public/images/chauffeur/chauffeur-portrait.jpg` est
 * absent, on affiche la meilleure photo de flotte existante (aucune image
 * distante, aucun CLS). TODO(owner) : déposer le visuel définitif.
 */
