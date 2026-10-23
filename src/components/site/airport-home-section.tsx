"use client";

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
              sizes="100vw"
              loading="lazy"
              decoding="async"
              className="airport-home__photo-image"
            />
          </div>
        )}

        <div className="airport-home__inner mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="airport-home__intro">
            <SectionHeading
              id="airport-home-title"
              eyebrow={copy.eyebrow}
              title={copy.home.title}
              description={copy.home.subtitle}
            />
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
                        sizes="(min-width: 1280px) 600px, 48vw"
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
