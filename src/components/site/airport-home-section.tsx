"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { AIRPORTS, airportTranslations, type AirportId } from "@/data/airports";
import { useI18n } from "@/components/site/i18n-provider";
import { WhatsAppGlyph } from "@/components/site/whatsapp-glyph";
import { Button } from "@/components/ui/button";
import { SectionHeading } from "@/components/ui/section-heading";
import { localizedPath } from "@/lib/i18n-routing";
import type { Locale } from "@/lib/messages";
import "./airport-arrival.css";

/** Photos 1200 × 1500 (4/5) attendues dans /public/images/aeroports. */
const TILE_PHOTO: Record<AirportId, string> = {
  "rabat-sale": "/images/aeroports/rabat-sale.webp",
  casablanca: "/images/aeroports/casablanca-mohammed-v.webp",
};

type MobileAirportCopy = {
  arrivalsBadge: string;
  chooseLabel: string;
  subtitles: Record<AirportId, string>;
  meetingPrefix: string;
  meetingNote: string;
  howTitle: string;
  reassurance: string;
};

const MOBILE_COPY: Record<Locale, MobileAirportCopy> = {
  fr: {
    arrivalsBadge: "ARRIVÉES",
    chooseLabel: "CHOISISSEZ VOTRE AÉROPORT",
    subtitles: {
      "rabat-sale": "Aéroport Rabat-Salé",
      casablanca: "Aéroport Mohammed V",
    },
    meetingPrefix: "RENDEZ-VOUS",
    meetingNote: "Le point exact est confirmé par WhatsApp avant votre arrivée.",
    howTitle: "Comment ça se passe",
    reassurance: "Sans carte de crédit · Annulation gratuite jusqu'à 24 h",
  },
  en: {
    arrivalsBadge: "ARRIVALS",
    chooseLabel: "CHOOSE YOUR AIRPORT",
    subtitles: {
      "rabat-sale": "Rabat-Salé Airport",
      casablanca: "Mohammed V Airport",
    },
    meetingPrefix: "MEETING POINT",
    meetingNote: "The exact spot is confirmed via WhatsApp before your arrival.",
    howTitle: "How it works",
    reassurance: "No credit card required · Free cancellation up to 24 h",
  },
  ar: {
    arrivalsBadge: "الوصول",
    chooseLabel: "اختر مطارك",
    subtitles: {
      "rabat-sale": "مطار الرباط-سلا",
      casablanca: "مطار محمد الخامس",
    },
    meetingPrefix: "نقطة اللقاء",
    meetingNote: "نؤكد لك نقطة اللقاء الدقيقة عبر واتساب قبل وصولك.",
    howTitle: "كيف تتم العملية",
    reassurance: "بدون بطاقة ائتمان · إلغاء مجاني حتى 24 ساعة",
  },
};

/**
 * ARRIVÉE AÉROPORT — Accueil (surface `light`).
 * ------------------------------------------------------------
 * · Desktop (≥ 768 px) : grand visuel unique avec segmented control RBA / CMN,
 *   flèche ronde sur l'image et étapes horizontales défilables (inchangé).
 * · Mobile (< 768 px) : carte noire arrondie (28 px) avec bandeau photo 170 px,
 *   sélecteur en deux vrais boutons pleine largeur (≥ 76 px), encart WhatsApp,
 *   liste verticale des étapes « Comment ça se passe » et CTA doré unique (60 px).
 */
export function AirportHomeSection({
  hasPhoto,
  tilePhotos,
}: {
  hasPhoto: boolean;
  tilePhotos: Record<AirportId, boolean>;
}) {
  const { locale } = useI18n();
  const copy = airportTranslations[locale];
  const mCopy = MOBILE_COPY[locale];
  const path = localizedPath("/aeroport", locale);
  const [selected, setSelected] = useState<AirportId>(AIRPORTS[0].id);
  const mobileCtaRef = useRef<HTMLDivElement | null>(null);

  const airport = AIRPORTS.find((item) => item.id === selected) ?? AIRPORTS[0];
  const name = copy.names[airport.id].short;
  const chosenTabName = copy.names[airport.id].tab;
  /* Photo de l'aéroport choisi ; à défaut, la photo d'arrivée générique
     (ou un aplat d'encre, jamais une image cassée). */
  const photoSrc = tilePhotos[airport.id] ? TILE_PHOTO[airport.id] : hasPhoto ? "/images/arrivee-aeroport.jpg" : null;

  /* Masque la barre fixe du bas (Appeler / WhatsApp / Réserver) dès que le CTA
     mobile « Organiser mon arrivée » est visible à l'écran. */
  useEffect(() => {
    const node = mobileCtaRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const root = document.documentElement;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          root.toggleAttribute("data-airport-cta-visible", entry.isIntersecting);
        }
      },
      { threshold: 0.05 },
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
      root.removeAttribute("data-airport-cta-visible");
    };
  }, []);

  return (
    <section className="airport-home home-airport" data-surface="light" aria-labelledby="airport-home-title">
      <div className="home-shell">
        <SectionHeading
          id="airport-home-title"
          eyebrow={copy.eyebrow}
          title={copy.home.title}
          description={copy.home.subtitle}
        />

        {/* ==================== MOBILE UNIQUEMENT (< 768 px) ==================== */}
        <div className="airport-m">
          <div className="airport-m__card">
            <div className="airport-m__banner" data-airport={airport.id}>
              {photoSrc ? (
                <Image
                  key={photoSrc}
                  src={photoSrc}
                  alt=""
                  fill
                  sizes="100vw"
                  quality={82}
                  priority={false}
                  className="airport-m__banner-img"
                />
              ) : null}
              <span className="airport-m__banner-scrim" aria-hidden="true" />
              <span className="airport-m__badge">
                <span className="airport-m__badge-dot" aria-hidden="true" />
                {mCopy.arrivalsBadge}
              </span>
            </div>

            <div className="airport-m__body">
              <p className="airport-m__label" id="airport-m-choose-label">
                {mCopy.chooseLabel}
              </p>

              <div className="airport-m__rows" role="group" aria-labelledby="airport-m-choose-label">
                {AIRPORTS.map((item) => {
                  const active = item.id === airport.id;
                  const itemName = copy.names[item.id].tab;
                  const itemSub = mCopy.subtitles[item.id];
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className="airport-m__row"
                      aria-pressed={active}
                      onClick={() => setSelected(item.id)}
                    >
                      <span className="airport-m__code" dir="ltr">
                        {item.code}
                      </span>
                      <span className="airport-m__info">
                        <span className="airport-m__name">{itemName}</span>
                        <span className="airport-m__sub">{itemSub}</span>
                      </span>
                      <span className="airport-m__radio" aria-hidden="true">
                        <span className="airport-m__radio-dot" />
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="airport-m__meeting">
                <span className="airport-m__wa" aria-hidden="true">
                  <WhatsAppGlyph className="airport-m__wa-icon" />
                </span>
                <div className="airport-m__meeting-copy">
                  <p className="airport-m__meeting-kicker">
                    {mCopy.meetingPrefix} · {chosenTabName}
                  </p>
                  <p className="airport-m__meeting-note">{mCopy.meetingNote}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="airport-m__how">
            <h3 className="airport-m__how-title">{mCopy.howTitle}</h3>
            <ol className="airport-m__steps">
              {copy.home.steps.map((step, index) => {
                const isLast = index === copy.home.steps.length - 1;
                return (
                  <li className="airport-m__step" key={index}>
                    <span className="airport-m__step-rail" aria-hidden="true">
                      <span className="airport-m__step-circle">{index + 1}</span>
                      {!isLast ? <span className="airport-m__step-line" /> : null}
                    </span>
                    <span className={`airport-m__step-text${isLast ? " airport-m__step-text--last" : ""}`}>
                      {step}
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>

          <div className="airport-m__action" ref={mobileCtaRef} data-booking-cta>
            <Button asChild variant="primary" className="airport-m__cta">
              <Link href={path}>
                {copy.form.title}
                <ArrowUpRight
                  size={18}
                  strokeWidth={1.9}
                  className="rtl-flip airport-m__cta-arrow"
                  aria-hidden="true"
                />
              </Link>
            </Button>
            <p className="airport-m__reassurance">{mCopy.reassurance}</p>
          </div>
        </div>

        {/* ==================== DESKTOP INCHANGÉ (≥ 768 px) ==================== */}
        <div className="airport-shot airport-shot--desktop">
          <div className="airport-shot__stage">
            {photoSrc ? (
              <Image
                key={photoSrc}
                src={photoSrc}
                alt=""
                fill
                sizes="(min-width: 1024px) 1200px, 100vw"
                quality={82}
                priority={false}
                className="airport-shot__img"
              />
            ) : null}

            {/* Voile : le texte reste lisible sur n'importe quelle photo. */}
            <span className="airport-shot__scrim" aria-hidden="true" />

            {/* Segmented control RBA / CMN — change l'image, pas l'URL. */}
            <div className="airport-seg" role="group" aria-label={copy.eyebrow}>
              {AIRPORTS.map((item) => {
                /* `tab` est le libellé le plus court de la source
                   (« Casablanca », « الرباط-سلا ») : c'est lui qui tient
                   dans un segment, jamais `short` (« Casablanca · Mohammed V »). */
                const itemName = copy.names[item.id].tab;
                const active = item.id === airport.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className="airport-seg__btn"
                    aria-pressed={active}
                    onClick={() => setSelected(item.id)}
                  >
                    <span className="airport-seg__code" dir="ltr">
                      {item.code}
                    </span>
                    <span className="airport-seg__name">{itemName}</span>
                  </button>
                );
              })}
            </div>

            {/* Le nom et le code sont déjà portés par le contrôle
                segmenté : la légende ne garde que la phrase d'accueil
                (aucun doublon sur la photo). */}
            <div className="airport-shot__caption">
              <p className="airport-shot__meeting">{copy.meeting}</p>
            </div>

            <Link
              className="airport-shot__link"
              href={`${path}?airport=${airport.id}`}
              aria-label={`${name}, ${airport.code}`}
            >
              <span className="airport-shot__link-arrow" aria-hidden="true">
                <ArrowUpRight size={20} strokeWidth={1.8} className="rtl-flip" />
              </span>
            </Link>
          </div>

          {/* Étapes 01 / 02 / 03 — puces horizontales défilables. */}
          <ol className="airport-steps" aria-label={copy.eyebrow}>
            {copy.home.steps.map((step, index) => (
              <li className="airport-steps__item" key={index}>
                <span className="airport-steps__num" aria-hidden="true">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="airport-steps__text">{step}</span>
              </li>
            ))}
          </ol>

          <div className="airport-home__action" data-booking-cta>
            <Button asChild variant="primary" className="airport-home__button">
              <Link href={path}>
                {copy.form.title}
                <ArrowUpRight
                  size={18}
                  strokeWidth={1.8}
                  className="rtl-flip airport-home__button-arrow"
                  aria-hidden="true"
                />
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
