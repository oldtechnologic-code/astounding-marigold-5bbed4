"use client";

import { useEffect, useId, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useI18n } from "@/components/site/i18n-provider";
import { formatMAD } from "@/lib/format";
// Vue frontale UNIQUE et propre de la Peugeot 208 noire (déjà présente dans
// le dépôt) : l'ancien visuel du teaser (peugeot-208-studio.webp) est le
// collage incliné à trois pans — inutilisable tel quel dans un cadre 1:1.
// L'image n'est NI retouchée NI réétalonnée : seul le cadrage par
// transform/scale change d'une diapositive à l'autre.
import peugeot208Front from "@public/images/peugeot-208-2026.webp";

/**
 * SelectionCarousel — remplace le teaser « Notre sélection » (badge +
 * capsule « PEUGEOT 208 2026. » + flèche) par une petite carte-carrousel
 * à 4 volets (Capacité / Transmission / Motorisation / Tarif).
 *
 * - Même média sur les 4 volets ; seul le CADRAGE change (scale +
 *   transform-origin sur le wrapper, 900 ms). Pas d'autoplay.
 * - Les 4 blocs de texte vivent dans UNE cellule de grille (grid-area 1/1,
 *   min-height fixe) : la carte ne change jamais de hauteur (zéro CLS).
 * - Volet 4 : le bouton large devient un vrai <a> « Réserver » vers la
 *   destination de l'ancien teaser (/vehicules/peugeot-208).
 * - Entrée : une seule révélation via IntersectionObserver (seuil .25) ;
 *   l'état pré-révélation n'est masqué que sous @media (scripting: enabled)
 *   + garde-fou CSS (2,2 s) — le texte reste visible sans JavaScript.
 * - A11y / RTL : vraies balises <button>/<a>, aria-live="polite" sur la
 *   pile de textes, groupe étiqueté par le titre, propriétés logiques,
 *   flèches miroitées par `.rtl-flip`, chiffres occidentaux, <bdi> autour
 *   des noms latins.
 */

const SLIDE_COUNT = 4;
const FLEET_FROM_PRICE = 300; // même prix d'appel que le reste de la page

export function SelectionCarousel() {
  const { t, locale } = useI18n();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [index, setIndex] = useState(0);
  const headingId = useId();

  // Révélation d'entrée, UNE seule fois (seuil 25 %). Sans observer,
  // la classe est posée directement — et le garde-fou CSS (2,2 s)
  // couvre le cas où l'observer ne se déclenche jamais.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (typeof IntersectionObserver === "undefined") {
      root.classList.add("is-in");
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          root.classList.add("is-in");
          io.disconnect();
        }
      },
      { threshold: 0.25 }
    );
    io.observe(root);
    return () => io.disconnect();
  }, []);

  const x = t.homeExtra;
  // Volets : libellé / titre / description. Les valeurs « 5 places »,
  // « Manuelle », « Diesel », le prix 300 MAD / jour et la ligne
  // d'annulation RÉUTILISENT les clés existantes du site.
  const slides = [
    {
      label: x.selectionSlideCapacity,
      title: `5 ${t.travelAdvisor.seatsLabel}`,
      desc: x.selectionSlideCapacityDesc,
    },
    {
      label: x.selectionSlideTransmission,
      title: t.fleet.manual,
      desc: x.selectionSlideTransmissionDesc,
    },
    {
      label: x.selectionSlideEngine,
      title: t.travelAdvisor.fuelLabels["diesel"] ?? "Diesel",
      desc: x.selectionSlideEngineDesc,
    },
    {
      label: x.selectionSlideRate,
      title: `${formatMAD(FLEET_FROM_PRICE, locale)} ${t.home.fleetCardPerDay}`,
      desc: t.home.fleetReassurance,
    },
  ];

  const isLast = index === SLIDE_COUNT - 1;

  return (
    <div ref={rootRef} className="sel-carousel">
      {/* 1. Rang d'amorce : point lime cerclé d'encre + chaîne existante. */}
      <p className="sel-carousel__eyebrow">
        <span className="sel-carousel__dot" aria-hidden="true" />
        {x.selectionKicker}
      </p>

      {/* 2. Titre — même niveau h2 que l'ancienne capsule. */}
      <h2 id={headingId} className="sel-carousel__heading">
        <bdi>{x.selectionHeading}</bdi>
      </h2>

      {/* 3. Filet. */}
      <div className="sel-carousel__rule" aria-hidden="true" />

      {/* 4. Carte sombre : média carré + pile de textes superposés. */}
      <div className="sel-carousel__reveal">
        <div className="sel-carousel__card" role="group" aria-labelledby={headingId}>
          <div className="sel-carousel__media">
            <div className="sel-carousel__frame" data-slide={index + 1}>
              <Image
                src={peugeot208Front}
                alt=""
                width={1092}
                height={1441}
                loading="lazy"
                decoding="async"
                sizes="306px"
                quality={82}
              />
            </div>
          </div>

          <div className="sel-carousel__stack" aria-live="polite">
            {slides.map((slide, i) => {
              const active = i === index;
              return (
                <div
                  key={i}
                  className={`sel-carousel__slide${active ? " is-active" : ""}`}
                  aria-hidden={!active}
                  inert={!active}
                >
                  <p className="sel-carousel__label">{slide.label}</p>
                  <div className="sel-carousel__sep" aria-hidden="true" />
                  <p className="sel-carousel__title">
                    {i === SLIDE_COUNT - 1 ? <bdi>{slide.title}</bdi> : slide.title}
                  </p>
                  <p className="sel-carousel__desc">{slide.desc}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* 5. Rang de boutons : retour carré + bouton large lime. */}
        <div className="sel-carousel__nav">
          <button
            type="button"
            className="sel-carousel__back"
            aria-label={x.selectionPrev}
            disabled={index === 0}
            onClick={() => setIndex((i) => Math.max(0, i - 1))}
          >
            <ArrowLeft size={20} strokeWidth={1.75} aria-hidden="true" className="rtl-flip" />
          </button>
          {isLast ? (
            <Link href="/vehicules/peugeot-208" className="sel-carousel__wide sel-carousel__wide--cta">
              {t.common.reserve}
              <ArrowRight size={20} strokeWidth={1.75} aria-hidden="true" className="rtl-flip" />
            </Link>
          ) : (
            <button
              type="button"
              className="sel-carousel__wide"
              onClick={() => setIndex((i) => Math.min(SLIDE_COUNT - 1, i + 1))}
            >
              {x.selectionNext}
              <ArrowRight size={20} strokeWidth={1.75} aria-hidden="true" className="rtl-flip" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
