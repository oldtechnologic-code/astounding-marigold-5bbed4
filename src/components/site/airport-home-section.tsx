"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { AIRPORTS, airportTranslations, type AirportId } from "@/data/airports";
import { useI18n } from "@/components/site/i18n-provider";
import { Button } from "@/components/ui/button";
import { SectionHeading } from "@/components/ui/section-heading";
import { localizedPath } from "@/lib/i18n-routing";
import "./airport-arrival.css";

const ROTATION_INTERVAL_MS = 3500;
const TEXT_TRANSITION_CLEANUP_MS = 560;
const PHOTO_TRANSITION_CLEANUP_MS = 620;

/** Photos 1200 × 1500 (4/5) attendues dans /public/images/aeroports. */
const TILE_PHOTO: Record<AirportId, string> = {
  "rabat-sale": "/images/aeroports/rabat-sale.webp",
  casablanca: "/images/aeroports/casablanca-mohammed-v.webp",
};

type RotatorSlide =
  | { kind: "meeting"; text: string; ariaLabel: string }
  | { kind: "step"; num: string; text: string; ariaLabel: string };

function RotatorSlideView({
  slide,
  phase,
}: {
  slide: RotatorSlide;
  phase: "idle" | "enter" | "exit";
}) {
  return (
    <div
      className={`airport-rotator__slide airport-rotator__slide--${phase}`}
      aria-hidden={phase === "exit" ? true : undefined}
    >
      {slide.kind === "meeting" ? (
        <p className="airport-rotator__meeting">{slide.text}</p>
      ) : (
        <p className="airport-rotator__step">
          <span className="airport-rotator__num" dir="ltr" aria-hidden="true">
            {slide.num}
          </span>
          <span className="airport-rotator__step-text">{slide.text}</span>
        </p>
      )}
    </div>
  );
}

/**
 * ARRIVÉE AÉROPORT — UN SEUL GRAND VISUEL (surface `light`).
 * ------------------------------------------------------------
 * · Desktop (≥ 768 px) : visuel inchangé, étapes horizontales sous la photo
 *   et bouton primaire doré.
 * · Mobile (< 768 px) : deux photos empilées et préchargées (fondu enchaîné
 *   600 ms + léger zoom / glissement), contrôle segmenté en verre avec
 *   pastille ivoire glissante, bloc de texte fixe (3 lignes, 20–22 px) placé
 *   dans le tiers bas de la photo et pilule noire pleine largeur.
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
  const [prevAirport, setPrevAirport] = useState<AirportId | null>(null);
  const [photoAnimTick, setPhotoAnimTick] = useState(0);

  const selectedRef = useRef<AirportId>(AIRPORTS[0].id);
  const photoCleanupRef = useRef<number | null>(null);

  const slides: RotatorSlide[] = [
    { kind: "meeting", text: copy.meeting, ariaLabel: copy.meeting },
    ...copy.home.steps.map((step, index): RotatorSlide => {
      const num = String(index + 1).padStart(2, "0");
      return { kind: "step", num, text: step, ariaLabel: `${num} — ${step}` };
    }),
  ];
  const slidesCount = slides.length;

  const [activeIndex, setActiveIndex] = useState(0);
  const [exitingIndex, setExitingIndex] = useState<number | null>(null);
  const [hasAnimated, setHasAnimated] = useState(false);
  const [transitionTick, setTransitionTick] = useState(0);
  const [timerEpoch, setTimerEpoch] = useState(0);
  const [userInteracted, setUserInteracted] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const activeRef = useRef(0);
  const cleanupTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mqMobile = window.matchMedia("(max-width: 767.98px)");
    const mqMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    const syncMobile = () => setIsMobile(mqMobile.matches);
    const syncMotion = () => setReducedMotion(mqMotion.matches);

    syncMobile();
    syncMotion();
    mqMobile.addEventListener("change", syncMobile);
    mqMotion.addEventListener("change", syncMotion);
    return () => {
      mqMobile.removeEventListener("change", syncMobile);
      mqMotion.removeEventListener("change", syncMotion);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (cleanupTimerRef.current !== null) {
        window.clearTimeout(cleanupTimerRef.current);
      }
      if (photoCleanupRef.current !== null) {
        window.clearTimeout(photoCleanupRef.current);
      }
    };
  }, []);

  const chooseAirport = useCallback((nextId: AirportId) => {
    const prev = selectedRef.current;
    if (nextId === prev) return;
    selectedRef.current = nextId;

    if (photoCleanupRef.current !== null) {
      window.clearTimeout(photoCleanupRef.current);
      photoCleanupRef.current = null;
    }

    setPrevAirport(prev);
    setSelected(nextId);
    setPhotoAnimTick((t) => t + 1);

    photoCleanupRef.current = window.setTimeout(() => {
      setPrevAirport(null);
      photoCleanupRef.current = null;
    }, PHOTO_TRANSITION_CLEANUP_MS);
  }, []);

  const advanceTo = useCallback((nextIndex: number) => {
    const prev = activeRef.current;
    if (nextIndex === prev) return;
    activeRef.current = nextIndex;

    if (cleanupTimerRef.current !== null) {
      window.clearTimeout(cleanupTimerRef.current);
      cleanupTimerRef.current = null;
    }

    setExitingIndex(prev);
    setActiveIndex(nextIndex);
    setHasAnimated(true);
    setTransitionTick((t) => t + 1);
    cleanupTimerRef.current = window.setTimeout(() => {
      setExitingIndex(null);
      cleanupTimerRef.current = null;
    }, TEXT_TRANSITION_CLEANUP_MS);
  }, []);

  useEffect(() => {
    if (!isMobile || reducedMotion || slidesCount <= 1) return;
    const id = window.setInterval(() => {
      advanceTo((activeRef.current + 1) % slidesCount);
    }, ROTATION_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [isMobile, reducedMotion, timerEpoch, slidesCount, advanceTo]);

  const handleBarSelect = (index: number) => {
    setUserInteracted(true);
    setTimerEpoch((n) => n + 1);
    advanceTo(index);
  };

  const selectedAirportIndex = Math.max(
    0,
    AIRPORTS.findIndex((item) => item.id === selected),
  );
  const airport = AIRPORTS[selectedAirportIndex] ?? AIRPORTS[0];
  const name = copy.names[airport.id].short;

  const photoByAirport: Record<AirportId, string | null> = {
    "rabat-sale": tilePhotos["rabat-sale"]
      ? TILE_PHOTO["rabat-sale"]
      : hasPhoto
        ? "/images/arrivee-aeroport.jpg"
        : null,
    casablanca: tilePhotos.casablanca
      ? TILE_PHOTO.casablanca
      : hasPhoto
        ? "/images/arrivee-aeroport.jpg"
        : null,
  };

  const safeActive = activeIndex < slidesCount ? activeIndex : 0;
  const safeExiting = exitingIndex !== null && exitingIndex < slidesCount ? exitingIndex : null;
  const isMeetingActive = safeActive === 0;
  const isMeetingExiting = safeExiting === 0;
  const meetingPhase: "idle" | "enter" | "exit" | "hidden" = isMeetingActive
    ? hasAnimated
      ? "enter"
      : "idle"
    : isMeetingExiting
      ? "exit"
      : "hidden";
  const meetingKey = isMeetingActive
    ? `meeting-active-${transitionTick}`
    : isMeetingExiting
      ? `meeting-exit-${transitionTick}`
      : "meeting-hidden";

  return (
    <section className="airport-home home-airport" data-surface="light" aria-labelledby="airport-home-title">
      <div className="home-shell">
        <SectionHeading
          id="airport-home-title"
          eyebrow={copy.eyebrow}
          title={copy.home.title}
          description={copy.home.subtitle}
        />

        <div className="airport-shot">
          <div className="airport-shot__stage">
            {/* Deux photos empilées en position absolue et préchargées :
                changement par fondu enchaîné de 600 ms sur mobile. */}
            <div className="airport-shot__media" aria-hidden="true">
              {AIRPORTS.map((item) => {
                const src = photoByAirport[item.id];
                if (!src) return null;
                const isActive = item.id === airport.id;
                const isLeaving = prevAirport === item.id && !isActive;
                let layerState: "active" | "enter-cmn" | "enter-rba" | "leaving" | "hidden" = "hidden";
                if (isActive) {
                  layerState =
                    photoAnimTick === 0
                      ? "active"
                      : item.id === "casablanca"
                        ? "enter-cmn"
                        : "enter-rba";
                } else if (isLeaving) {
                  layerState = "leaving";
                }
                return (
                  <div
                    key={item.id}
                    className="airport-shot__photo-layer"
                    data-photo-state={layerState}
                  >
                    <Image
                      src={src}
                      alt=""
                      fill
                      sizes="(min-width: 1024px) 1200px, 100vw"
                      quality={82}
                      loading="eager"
                      className="airport-shot__img"
                    />
                  </div>
                );
              })}
            </div>

            {/* Voile : le texte reste lisible sur n'importe quelle photo. */}
            <span className="airport-shot__scrim" aria-hidden="true" />

            {/* Segmented control RBA / CMN — change l'image, pas l'URL. */}
            <div
              className="airport-seg"
              role="group"
              aria-label={copy.eyebrow}
              data-active-index={selectedAirportIndex}
            >
              <span className="airport-seg__thumb" aria-hidden="true" />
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
                    onClick={() => chooseAirport(item.id)}
                  >
                    <span className="airport-seg__code" dir="ltr">
                      {item.code}
                    </span>
                    <span className="airport-seg__name">{itemName}</span>
                  </button>
                );
              })}
            </div>

            {/* Texte principal sans numéro (mobile < 768 px) : centré au milieu
                de la photo, s'efface en fondu vers les étapes 01 → 02 → 03 en bas. */}
            <div
              className="airport-shot__center"
              data-active={isMeetingActive ? "true" : "false"}
              aria-live={userInteracted && isMeetingActive ? "polite" : "off"}
            >
              <p
                key={meetingKey}
                className={`airport-rotator__meeting airport-rotator__meeting--${meetingPhase}`}
                aria-hidden={meetingPhase === "hidden" || meetingPhase === "exit" ? true : undefined}
              >
                {copy.meeting}
              </p>
            </div>

            {/* Légende :
                · Desktop (≥ 768 px) : phrase d'accueil statique d'origine.
                · Mobile (< 768 px) : 4 traits immobiles + étapes 01 → 02 → 03
                  ancrées en bas à gauche (~28 px). */}
            <div className="airport-shot__caption">
              <p className="airport-shot__meeting airport-shot__meeting--desktop">{copy.meeting}</p>

              <div className="airport-rotator">
                <div className="airport-rotator__bars" role="group" aria-label={copy.eyebrow}>
                  {slides.map((slide, index) => {
                    const active = index === safeActive;
                    return (
                      <button
                        key={index}
                        type="button"
                        className="airport-rotator__bar"
                        aria-pressed={active}
                        aria-label={slide.ariaLabel}
                        onClick={() => handleBarSelect(index)}
                      >
                        <span className="airport-rotator__bar-line" aria-hidden="true" />
                      </button>
                    );
                  })}
                </div>

                <div
                  className="airport-rotator__viewport"
                  aria-live={userInteracted && !isMeetingActive ? "polite" : "off"}
                >
                  {safeExiting !== null && slides[safeExiting].kind === "step" ? (
                    <RotatorSlideView
                      key={`exit-${safeExiting}-${transitionTick}`}
                      slide={slides[safeExiting]}
                      phase="exit"
                    />
                  ) : null}
                  {slides[safeActive].kind === "step" ? (
                    <RotatorSlideView
                      key={`active-${safeActive}-${transitionTick}`}
                      slide={slides[safeActive]}
                      phase={hasAnimated ? "enter" : "idle"}
                    />
                  ) : null}
                </div>
              </div>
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

          {/* Étapes 01 / 02 / 03 — puces horizontales défilables (desktop ≥ 768 px). */}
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
