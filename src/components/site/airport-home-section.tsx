"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { AIRPORTS, airportTranslations } from "@/data/airports";
import { useI18n } from "@/components/site/i18n-provider";
import { Eyebrow } from "@/components/site/eyebrow";
import { Reveal, stagger } from "@/components/site/reveal";
import { Button } from "@/components/ui/button";
import { localizedPath } from "@/lib/i18n-routing";
import "./airport-arrival.css";

/** Le seul nouveau chapitre de l'accueil, entre la réassurance et la sélection. */
export function AirportHomeSection() {
  const { locale } = useI18n();
  const copy = airportTranslations[locale];
  const path = localizedPath("/aeroport", locale);

  return (
    <section className="airport-home" aria-labelledby="airport-home-title">
      <div className="airport-home__inner">
        <Reveal variant="none" className="airport-arrival__reveal">
          <Eyebrow tone="dark" className="airport-arrival__eyebrow">{copy.eyebrow}</Eyebrow>
          <h2 id="airport-home-title" className="airport-home__title arc-section-title">{copy.home.title}</h2>
          <p className="airport-home__subtitle">{copy.home.subtitle}</p>
        </Reveal>

        <div className="airport-home__cards">
          {AIRPORTS.map((airport, index) => (
            <Reveal key={airport.id} variant="none" className="airport-arrival__reveal" delay={stagger(index)}>
              <Link
                className="airport-home__card"
                href={`${path}?airport=${airport.id}`}
                aria-label={copy.home.cardAria.replace("{airport}", copy.names[airport.id].full)}
              >
                <span className="airport-home__code" dir="ltr">{airport.code}</span>
                <span className="airport-home__name">{copy.names[airport.id].short}</span>
                <span className="airport-home__arrow" aria-hidden="true">
                  <ArrowUpRight size={20} strokeWidth={1.8} className="rtl-flip" />
                </span>
              </Link>
            </Reveal>
          ))}
        </div>

        <Reveal variant="none" className="airport-arrival__reveal">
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
        </Reveal>
      </div>
    </section>
  );
}
