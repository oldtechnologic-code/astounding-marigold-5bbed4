"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { AIRPORTS, airportTranslations, type AirportId } from "@/data/airports";
import { useI18n } from "@/components/site/i18n-provider";
import { Eyebrow } from "@/components/site/eyebrow";
import { Button } from "@/components/ui/button";
import { localizedPath } from "@/lib/i18n-routing";
import "./airport-arrival.css";

/** Photos 1200 × 1500 (4/5) attendues dans /public/images/aeroports. */
const TILE_PHOTO: Record<AirportId, string> = {
  "rabat-sale": "/images/aeroports/rabat-sale.jpg",
  casablanca: "/images/aeroports/casablanca-mohammed-v.jpg",
};

/** Un seul chapitre de l'accueil, entre la réassurance et la sélection. */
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

  return (
    <section className="airport-home" aria-labelledby="airport-home-title">
      <div className="airport-home__panel">
        {hasPhoto && (
          <div className="airport-home__photo" aria-hidden="true">
            <Image
              src="/images/arrivee-aeroport.jpg"
              alt=""
              width={1600}
              height={1067}
              sizes="(min-width: 1024px) 62vw, 100vw"
              loading="lazy"
              decoding="async"
              className="airport-home__photo-image"
            />
          </div>
        )}

        <div className="airport-home__inner">
          <div className="airport-home__intro">
            <Eyebrow className="airport-arrival__eyebrow">{copy.eyebrow}</Eyebrow>
            <h2 id="airport-home-title" className="airport-home__title arc-section-title">{copy.home.title}</h2>
            <p className="airport-home__subtitle">{copy.home.subtitle}</p>
          </div>

          <div className="airport-home__board">
            <div className="airport-home__tiles">
              {AIRPORTS.map((airport) => {
                const name = copy.names[airport.id].short;

                return (
                  <Link
                    key={airport.id}
                    className="airport-home__tile"
                    data-photo={tilePhotos[airport.id] ? "true" : "false"}
                    href={`${path}?airport=${airport.id}`}
                    aria-label={`${name}, ${airport.code}`}
                  >
                    {tilePhotos[airport.id] && (
                      <Image
                        src={TILE_PHOTO[airport.id]}
                        alt=""
                        width={1200}
                        height={1500}
                        sizes="(min-width: 1024px) 24vw, (min-width: 640px) 36vw, 44vw"
                        loading="lazy"
                        decoding="async"
                        className="airport-home__tile-image"
                      />
                    )}
                    <span className="airport-home__tile-code" dir="ltr">{airport.code}</span>
                    <span className="airport-home__tile-name">{name}</span>
                    <span className="airport-home__tile-arrow" aria-hidden="true">
                      <ArrowUpRight size={18} strokeWidth={2} className="rtl-flip" />
                    </span>
                  </Link>
                );
              })}
            </div>
            <p className="airport-home__meeting">{copy.meeting}</p>
          </div>

          <ol className="airport-home__steps" aria-label={copy.eyebrow}>
            {copy.home.steps.map((step, index) => (
              <li className="airport-home__step" key={index}>
                <span className="airport-home__step-number" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
          <div className="airport-home__action" data-booking-cta>
            <Button asChild variant="primary" className="airport-home__button">
              <Link href={path}>
                {copy.form.title}
                <ArrowUpRight size={18} strokeWidth={1.8} className="rtl-flip" aria-hidden="true" />
              </Link>
            </Button>
            <p className="airport-home__note">{copy.home.reassurance}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
