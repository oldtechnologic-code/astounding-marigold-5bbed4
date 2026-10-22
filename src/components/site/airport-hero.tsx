"use client";

import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { airportTranslations } from "@/data/airports";
import { useI18n } from "@/components/site/i18n-provider";
import { Eyebrow } from "@/components/site/eyebrow";
import { Button } from "@/components/ui/button";
import { localizedPath } from "@/lib/i18n-routing";
import "./airport-arrival.css";

// La même photo sert la page et le visuel 02 de l'accueil. Le WebP demandé
// pourra remplacer cette seule référence lorsqu'il sera fourni.
const HERO_IMAGE = "/travel-airport-rabat-sale.jpg";

/** Un seul hero (visuel, texte, CTA et styles), sur /aeroport comme dans le diaporama. */
export function AirportHero({ slide = false }: { slide?: boolean }) {
  const { locale } = useI18n();
  const copy = airportTranslations[locale];
  const path = slide ? localizedPath("/aeroport", locale) : "";
  const titleId = slide ? "airport-slide-title" : "airport-hero-title";
  const Heading = slide ? "h2" : "h1";

  return (
    <section className={`airport-hero${slide ? " airport-hero--slide" : ""}`} aria-labelledby={titleId}>
      <div className="airport-hero__media">
        <Image
          src={HERO_IMAGE}
          alt={copy.page.heroAlt}
          fill
          sizes="100vw"
          priority={!slide}
          className="airport-hero__photo"
        />
      </div>
      <div className="airport-shell airport-hero__content">
        <Eyebrow tone="dark" className="airport-arrival__eyebrow">{copy.eyebrow}</Eyebrow>
        <Heading id={titleId} className="airport-hero__title">{copy.page.heroTitle}</Heading>
        <p className="airport-hero__subtitle">{copy.page.heroSubtitle}</p>
        <div className="airport-hero__actions">
          <Button asChild variant="primary" className="airport-hero__button btn-primary--on-dark">
            <a href={`${path}#arrivee`}>{copy.form.title}<ArrowRight className="rtl-flip" size={18} aria-hidden="true" /></a>
          </Button>
          <a className="airport-hero__secondary" href={`${path}#parcours`}>
            {copy.page.seeSteps}<ArrowRight className="rtl-flip" size={17} aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}
