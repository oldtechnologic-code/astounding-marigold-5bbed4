"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { AIRPORTS, airportTranslations, type AirportId } from "@/data/airports";
import { useI18n } from "@/components/site/i18n-provider";
import { Button } from "@/components/ui/button";
import { SectionHeading } from "@/components/ui/section-heading";
import { localizedPath } from "@/lib/i18n-routing";
import "./airport-arrival.css";

/** Photos 1200 × 1500 (4/5) attendues dans /public/images/aeroports. */
const TILE_PHOTO: Record<AirportId, string> = {
  "rabat-sale": "/images/aeroports/rabat-sale.webp",
  casablanca: "/images/aeroports/casablanca-mohammed-v.webp",
};

/**
 * ARRIVÉE AÉROPORT — UN SEUL GRAND VISUEL (surface `light`).
 * ------------------------------------------------------------
 * Un segmented control RBA / CMN change la photographie du visuel ; les
 * trois étapes (01 / 02 / 03) deviennent des puces horizontales
 * défilables juste dessous. Le visuel garde son lien vers la page
 * aéroport de l'aéroport ACTIF (même URL que la tuile d'avant) et le
 * bouton doré mène toujours à la page « Arrivée aéroport ».
 *
 * Aucun contenu n'est réécrit : le code et le nom viennent de
 * `airports.ts`, la phrase d'accueil et les étapes des traductions.
 * PRÉSENTATION SEULEMENT.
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
  const path = localizedPath("/aeroport", locale);
  const [selected, setSelected] = useState<AirportId>(AIRPORTS[0].id);

  const airport = AIRPORTS.find((item) => item.id === selected) ?? AIRPORTS[0];
  const name = copy.names[airport.id].short;
  /* Photo de l'aéroport choisi ; à défaut, la photo d'arrivée générique
     (ou un aplat d'encre, jamais une image cassée). */
  const photoSrc = tilePhotos[airport.id] ? TILE_PHOTO[airport.id] : hasPhoto ? "/images/arrivee-aeroport.jpg" : null;

  return (
    <section
      className="airport-home home-airport"
      data-surface="light"
      data-weight="standard"
      aria-labelledby="airport-home-title"
    >
      <div className="home-shell">
        <SectionHeading
          id="airport-home-title"
          eyebrow={copy.eyebrow}
          title={copy.home.title}
          description={copy.home.subtitle}
        />

        <div className="airport-shot">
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

          {/* NAVIGATION, PAS CONVERSION : « Organiser mon arrivée » est un
              bouton SECONDAIRE (contour fin). Le seul bouton doré de
              l'accueil reste « Réserver » — on ne lui laisse donc pas
              les marqueurs de CTA principal (`data-booking-cta`). */}
          <div className="airport-home__action">
            <Button asChild variant="secondary" className="airport-home__button">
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
