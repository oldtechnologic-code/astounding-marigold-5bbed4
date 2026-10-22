"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { AIRPORTS, airportTranslations } from "@/data/airports";
import { useI18n } from "@/components/site/i18n-provider";
import { Eyebrow } from "@/components/site/eyebrow";
import { Button } from "@/components/ui/button";
import { localizedPath } from "@/lib/i18n-routing";
import "./airport-arrival.css";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

/** Dernière lettre visible dès le SSR ; le lien fournit aussi son code final aux lecteurs d'écran. */
function CodeFlap({ code, row, flipping }: { code: string; row: number; flipping: boolean }) {
  return (
    <span className="airport-home__code" dir="ltr" aria-label={code}>
      {[...code].map((letter, column) => {
        const position = ALPHABET.indexOf(letter);
        const frames = [7, 15, 22].map((step) => ALPHABET[(position + step + column) % ALPHABET.length]);
        frames.push(letter);

        return (
          <span
            className="airport-home__cell"
            aria-hidden="true"
            key={column}
            style={{ "--flap-delay": `${row * 150 + column * 60}ms` } as CSSProperties}
          >
            <span className="airport-home__reel" data-flipping={flipping}>
              {frames.map((frame, frameIndex) => (
                <span className="airport-home__frame" key={frameIndex}>{frame}</span>
              ))}
            </span>
          </span>
        );
      })}
    </span>
  );
}

/** Un seul chapitre de l'accueil, entre la réassurance et la sélection. */
export function AirportHomeSection({ hasPhoto }: { hasPhoto: boolean }) {
  const { locale } = useI18n();
  const copy = airportTranslations[locale];
  const path = localizedPath("/aeroport", locale);
  const boardRef = useRef<HTMLDivElement>(null);
  const [flipping, setFlipping] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !boardRef.current || !("IntersectionObserver" in window)) return;

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && entry.intersectionRatio >= 0.4) {
        setFlipping(true);
        observer.disconnect();
      }
    }, { threshold: 0.4 });
    observer.observe(boardRef.current);
    return () => observer.disconnect();
  }, []);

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

          <div className="airport-home__board" ref={boardRef}>
            {AIRPORTS.map((airport, index) => (
              <Link
                key={airport.id}
                className="airport-home__row"
                href={`${path}?airport=${airport.id}`}
                aria-label={`${airport.code} — ${copy.home.cardAria.replace("{airport}", copy.names[airport.id].full)}. ${copy.meeting}`}
              >
                <CodeFlap code={airport.code} row={index} flipping={flipping} />
                <span className="airport-home__details">
                  <span className="airport-home__name">{copy.names[airport.id].full}</span>
                  <span className="airport-home__meeting">{copy.meeting}</span>
                </span>
                <span className="airport-home__arrow" aria-hidden="true">
                  <ArrowUpRight size={20} strokeWidth={1.8} className="rtl-flip" />
                </span>
              </Link>
            ))}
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
