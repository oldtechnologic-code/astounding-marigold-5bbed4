"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from "react";

export const FIRST_STEP_DURATION_MS = 3000;
export const NEXT_STEP_DURATION_MS = 4500;
export const SLIDE_CROSSFADE_MS = 700;
/** Distance à franchir pour changer d'étape (après verrou de direction). */
const SWIPE_THRESHOLD_PX = 36;
/** Verrou de direction : en dessous, on ne sait pas encore si c'est un swipe. */
const SWIPE_LOCK_PX = 8;
/** Ratio de parallax : la photo suit le doigt à un quart du déplacement. */
const SWIPE_PARALLAX = 0.25;
/** Bornes du parallax, pour que rien ne « sorte » de la carte. */
const SWIPE_PARALLAX_MAX_PX = 18;
/** Durée d'appui avant de considérer que l'usager veut mettre en pause. */
const PRESS_HOLD_MS = 220;

export type AirportKey = "rba" | "cmn";

export interface AirportSlidePhoto {
  src: string;
  alt: string;
  objectPosition: string;
  blurDataURL: string;
  /** Point focal du Ken Burns, propre à la photo (voir airport-home-section). */
  focus?: string;
}

export interface AirportOption {
  key: AirportKey;
  label: string;
  iata: string;
  href: string;
}

export interface AirportStepItem {
  title: string;
  description: string;
}

export interface AirportCarouselLabels {
  selectorAria: string;
  progressGroupAria: string;
  stepAriaTemplate: string;
  pause: string;
  play: string;
  cta: string;
}

export interface AirportCarouselProps {
  isRtl: boolean;
  images: Record<AirportKey, readonly [AirportSlidePhoto, AirportSlidePhoto]>;
  airports: readonly [AirportOption, AirportOption];
  steps: readonly AirportStepItem[];
  labels: AirportCarouselLabels;
}

const CARD_IMAGE_SIZES = "(max-width: 520px) calc(100vw - 2.5rem), 448px";

function formatStepAria(template: string, n: number, total: number): string {
  return template.replace("{n}", String(n)).replace("{total}", String(total));
}

function slideId(airport: AirportKey, step: number): string {
  return `${airport}-${step}`;
}

function airportForTourStep(
  stepIndex: number,
  airports: readonly [AirportOption, AirportOption],
): AirportKey {
  return stepIndex < 2 ? airports[0].key : airports[1].key;
}

export function AirportCarousel({
  isRtl,
  images,
  airports,
  steps,
  labels,
}: AirportCarouselProps) {
  const totalSteps = steps.length;
  const cardRef = useRef<HTMLDivElement | null>(null);
  const radioRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const hasNudgedRef = useRef(false);
  const swipeStartRef = useRef<{
    pointerId: number;
    x: number;
    y: number;
    lockedAxis: "x" | "y" | null;
    dx: number;
  } | null>(null);

  const [mode, setMode] = useState<"tour" | "locked">("tour");
  const [activeAirport, setActiveAirport] = useState<AirportKey>("rba");
  const [activeStep, setActiveStep] = useState(0);
  const [leavingId, setLeavingId] = useState<string | null>(null);
  const [timerCycle, setTimerCycle] = useState(0);
  const [zoomParity, setZoomParity] = useState<"a" | "b">("a");
  const [stepAnimParity, setStepAnimParity] = useState<"a" | "b" | undefined>(
    undefined,
  );
  const [userInitiated, setUserInitiated] = useState(false);
  const [nudging, setNudging] = useState(false);
  const [swipeDx, setSwipeDx] = useState(0);

  /**
   * ÉTAT UNIQUE de la pause. Le carrousel ne connaît plus cinq booléens
   * dispersés : il tient le CONTRÔLE (`paused`, le bouton) et le CONTEXTE
   * (survol, appui, focus clavier, visibilité onglet), et n'en dérive qu'une
   * valeur : `isPaused`. Toute raison de pause est donc nommable à l'écran
   * comme dans les tests.
   */
  const [paused, setPaused] = useState(false); // action explicite de l'usager
  const [hovered, setHovered] = useState(false);
  const [touching, setTouching] = useState(false);
  const [keyboardFocus, setKeyboardFocus] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [visible, setVisible] = useState(false);
  const [pageVisible, setPageVisible] = useState(true);
  /**
   * Délai de lecture d'un appui maintenu. En dessous, c'est une tape : on
   * n'affiche jamais un état « pause » pour un geste de 80 ms.
   */
  const [heldDown, setHeldDown] = useState(false);
  const holdTimerRef = useRef<number | null>(null);

  const currentSlideId = slideId(activeAirport, activeStep);
  /**
   * L'icône ↗ du bouton noir n'a droit qu'à UN élan, quand l'étape 04 arrive :
   * c'est le point d'orgue de la carte, pas une animation de plus. Un drapeau
   * suffit, il n'est jamais remis à zéro.
   */
  const [arrowLaunched, setArrowLaunched] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const onVisibility = () =>
      setPageVisible(document.visibilityState === "visible");
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  useEffect(() => {
    const el = cardRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const isHalfVisible =
            entry.isIntersecting && entry.intersectionRatio >= 0.5;
          setVisible(isHalfVisible);
          if (isHalfVisible && !hasNudgedRef.current) {
            hasNudgedRef.current = true;
            if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
              setNudging(true);
            }
          }
        }
      },
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!leavingId) return;
    const timeoutId = window.setTimeout(() => {
      setLeavingId(null);
    }, SLIDE_CROSSFADE_MS);
    return () => window.clearTimeout(timeoutId);
  }, [leavingId, timerCycle]);

  /**
   * Préchargement borné à l'étape SUIVANTE — jamais au-delà. Pendant que
   * l'étape n s'affiche, l'image n+1 est chargée puis DÉCODÉE : le fondu
   * enchaîné ne montre donc ni écran vide, ni image qui « pop ». On passe par
   * un `Image()` détaché plutôt qu'un `<link rel="preload">`, qui entrerait en
   * concurrence avec la photo visible. Tout est annulé au démontage.
   */
  useEffect(() => {
    const nextStep = (activeStep + 1) % totalSteps;
    const nextAirport =
      mode === "tour"
        ? airportForTourStep(nextStep, airports)
        : activeAirport;
    const photo = images[nextAirport]?.[nextStep % 2];
    if (!photo) return;

    let cancelled = false;
    const img = document.createElement("img");
    img.decoding = "async";
    const decode = () => {
      if (cancelled) return;
      const ready =
        typeof img.decode === "function" ? img.decode() : Promise.resolve();
      void ready.catch(() => undefined);
    };
    img.addEventListener("load", decode, { once: true });
    img.src = photo.src;
    if (img.complete) decode();

    return () => {
      cancelled = true;
      img.removeEventListener("load", decode);
      img.src = "";
    };
  }, [activeAirport, activeStep, airports, images, mode, totalSteps]);

  const canAutoplay = !reducedMotion && totalSteps > 1;

  /**
   * Les raisons de pause, nommées. L'ordre va de la plus « humaine » à la plus
   * technique ; `hover` ne vaut que pour une souris (voir `handlePointerDown`).
   */
  const pauseReasons = [
    paused && "control",
    hovered && "hover",
    (touching || heldDown) && "press",
    keyboardFocus && "focus",
    !visible && "offscreen",
    !pageVisible && "hidden-tab",
  ].filter(Boolean) as string[];

  /**
   * `isPaused` est la SEULE vérité, lue par le DOM (`data-paused`) et par les
   * effets. Un seul attribut pilote donc `animation-play-state` du segment
   * actif ET du Ken Burns : les deux ne peuvent plus se désynchroniser.
   */
  const isPaused = pauseReasons.length > 0;
  const autoplay = canAutoplay && !isPaused;

  const transitionTo = useCallback(
    (nextAirport: AirportKey, nextStep: number, byUser: boolean) => {
      const prevId = slideId(activeAirport, activeStep);
      const nextId = slideId(nextAirport, nextStep);
      if (prevId !== nextId && !reducedMotion) {
        setLeavingId(prevId);
      } else {
        setLeavingId(null);
      }
      setActiveAirport(nextAirport);
      setActiveStep(nextStep);
      setUserInitiated(byUser);
      setTimerCycle((c) => c + 1);
      setZoomParity((p) => (p === "a" ? "b" : "a"));
      setStepAnimParity((p) => (p === "a" ? "b" : "a"));
    },
    [activeAirport, activeStep, reducedMotion],
  );

  const handleSelectAirport = useCallback(
    (nextKey: AirportKey) => {
      if (mode === "locked" && nextKey === activeAirport) return;
      setMode("locked");
      transitionTo(nextKey, 0, true);
    },
    [activeAirport, mode, transitionTo],
  );

  const handleSelectStep = useCallback(
    (index: number) => {
      const nextAirport =
        mode === "tour" ? airportForTourStep(index, airports) : activeAirport;
      transitionTo(nextAirport, index, true);
    },
    [activeAirport, airports, mode, transitionTo],
  );

  const handleRadioKeyDown = useCallback(
    (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
      let targetIndex: number | null = null;
      if (
        e.key === "ArrowRight" ||
        e.key === "ArrowLeft" ||
        e.key === "ArrowDown" ||
        e.key === "ArrowUp"
      ) {
        targetIndex = index === 0 ? 1 : 0;
      } else if (e.key === "Home") {
        targetIndex = 0;
      } else if (e.key === "End") {
        targetIndex = airports.length - 1;
      }
      if (targetIndex === null) return;
      e.preventDefault();
      const nextOption = airports[targetIndex];
      radioRefs.current[targetIndex]?.focus();
      if (nextOption && (mode !== "locked" || nextOption.key !== activeAirport)) {
        setMode("locked");
        transitionTo(nextOption.key, 0, true);
      }
    },
    [activeAirport, airports, mode, transitionTo],
  );

  const handlePointerDown = useCallback((e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (e.pointerType === "mouse") setHovered(true);
    else setTouching(true);

    const target = e.target as HTMLElement | null;
    const onControl = Boolean(target?.closest("button, a"));

    // Le doigt posé sur la PHOTO met en pause, sans changer d'étape : c'est le
    // geste naturel pour « laisser respirer » une image. Sur un bouton, on ne
    // fait rien — l'appui doit rester un tap.
    if (!onControl) {
      holdTimerRef.current = window.setTimeout(() => {
        holdTimerRef.current = null;
        setHeldDown(true);
      }, PRESS_HOLD_MS);
    }

    if (onControl) {
      swipeStartRef.current = null;
      return;
    }
    swipeStartRef.current = {
      pointerId: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      lockedAxis: null,
      dx: 0,
    };
  }, []);

  const handlePointerMove = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      const start = swipeStartRef.current;
      if (!start || start.pointerId !== e.pointerId) return;

      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;

      // VERROU DE DIRECTION à 8 px : on ne décide qu'une fois, et on ne
      // revient jamais dessus. Un geste vertical rend la main au navigateur
      // (défilement), un geste horizontal reste au carrousel.
      if (!start.lockedAxis) {
        if (Math.abs(dx) < SWIPE_LOCK_PX && Math.abs(dy) < SWIPE_LOCK_PX) return;
        start.lockedAxis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
        if (start.lockedAxis === "y") {
          swipeStartRef.current = null;
          setSwipeDx(0);
          return;
        }
        // Un vrai glissement annule la pause d'appui : on ne fait pas les deux.
        setHeldDown(false);
        if (holdTimerRef.current !== null) {
          window.clearTimeout(holdTimerRef.current);
          holdTimerRef.current = null;
        }
      }

      // PARALLAX : la photo suit le doigt à 0,25 × le déplacement. Assez pour
      // que le geste « prenne » sous le pouce, trop peu pour distraire.
      const damped = Math.max(-SWIPE_PARALLAX_MAX_PX, Math.min(SWIPE_PARALLAX_MAX_PX, dx * SWIPE_PARALLAX));
      setSwipeDx(damped);
    },
    [],
  );

  const handlePointerEnd = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      setTouching(false);
      setHeldDown(false);
      if (holdTimerRef.current !== null) {
        window.clearTimeout(holdTimerRef.current);
        holdTimerRef.current = null;
      }
      setSwipeDx(0);

      const start = swipeStartRef.current;
      swipeStartRef.current = null;
      if (!start || start.pointerId !== e.pointerId || totalSteps <= 1) return;
      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      if (start.lockedAxis !== "x") return;
      if (Math.abs(dx) < SWIPE_THRESHOLD_PX) return;

      // Sens du geste : côté droit d'un côté, côté gauche de l'autre — donc
      // inversé en RTL, où l'écriture elle-même va de droite à gauche.
      const swipedForward = isRtl ? dx > 0 : dx < 0;
      const nextStep = swipedForward
        ? (activeStep + 1) % totalSteps
        : (activeStep - 1 + totalSteps) % totalSteps;
      const nextAirport =
        mode === "tour"
          ? airportForTourStep(nextStep, airports)
          : activeAirport;
      transitionTo(nextAirport, nextStep, true);
    },
    [activeAirport, activeStep, airports, isRtl, mode, totalSteps, transitionTo],
  );

  const handlePointerCancel = useCallback(() => {
    setTouching(false);
    setHeldDown(false);
    setSwipeDx(0);
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    swipeStartRef.current = null;
  }, []);

  useEffect(() => {
    if (arrowLaunched) return;
    if (activeStep !== totalSteps - 1) return;
    if (reducedMotion) return;
    setArrowLaunched(true);
  }, [activeStep, arrowLaunched, reducedMotion, totalSteps]);

  const stepDurationMs =
    activeStep === 0 ? FIRST_STEP_DURATION_MS : NEXT_STEP_DURATION_MS;
  const activeAirportIndex = activeAirport === airports[1].key ? 1 : 0;
  const selectedAirportOption = airports[activeAirportIndex];
  const currentStep = steps[activeStep] ?? steps[0];
  const formattedStepNum = String(activeStep + 1).padStart(2, "0");
  const formattedCounter = `${formattedStepNum} / ${String(totalSteps).padStart(2, "0")}`;

  const timingStyle = {
    "--airport-step-ms": `${stepDurationMs}ms`,
  } as CSSProperties;

  return (
    <div className="airport-home__body grid gap-4">
      <div
        ref={cardRef}
        role="group"
        className="airport-card relative mx-auto flex aspect-[4/5] w-full max-w-[28rem] flex-col justify-between overflow-hidden rounded-[1.375rem] bg-[hsl(var(--ink-photo))] select-none touch-pan-y md:rounded-[1.75rem]"
        data-paused={isPaused ? "true" : "false"}
        data-nudge={nudging ? "true" : undefined}
        data-press={heldDown ? "true" : undefined}
        data-swiping={swipeDx === 0 ? undefined : "true"}
        data-arrow-launch={arrowLaunched ? "true" : undefined}
        style={
          swipeDx === 0
            ? timingStyle
            : ({
                ...timingStyle,
                "--airport-swipe-dx": `${swipeDx}px`,
              } as CSSProperties)
        }
        onAnimationEnd={(e) => {
          if (e.target === e.currentTarget && nudging) {
            setNudging(false);
          }
        }}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerCancel}
        onPointerLeave={handlePointerCancel}
        onFocusCapture={(e) => {
          if ((e.target as HTMLElement).matches?.(":focus-visible")) {
            setKeyboardFocus(true);
          }
        }}
        onBlurCapture={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setKeyboardFocus(false);
          }
        }}
        onKeyDown={(e) => {
          // Flèches = étape précédente / suivante (sens logique, donc inversé
          // en RTL). Espace = pause, comme partout ailleurs sur le Web.
          const target = e.target as HTMLElement;
          const onControl = Boolean(target.closest("button, a, input"));
          if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
            if (onControl) return;
            e.preventDefault();
            const forward =
              (e.key === "ArrowRight" && !isRtl) || (e.key === "ArrowLeft" && isRtl);
            const nextStep = forward
              ? (activeStep + 1) % totalSteps
              : (activeStep - 1 + totalSteps) % totalSteps;
            const nextAirport =
              mode === "tour"
                ? airportForTourStep(nextStep, airports)
                : activeAirport;
            transitionTo(nextAirport, nextStep, true);
            return;
          }
          if ((e.key === " " || e.key === "Spacebar") && !onControl) {
            if (!canAutoplay) return;
            e.preventDefault();
            setPaused((p) => !p);
          }
        }}
      >
        {/* 4 étapes × 2 aéroports empilés dans le DOM (alternance A, B, A, B) : zéro requête réseau au changement */}
        <div className="airport-card__stage pointer-events-none absolute inset-0 z-0">
          {airports.map((airportOption) =>
            steps.map((_, stepIndex) => {
              const id = slideId(airportOption.key, stepIndex);
              const photo = images[airportOption.key][stepIndex % 2];
              const isActive = id === currentSlideId;
              const isLeaving = id === leavingId && !isActive;
              const isPriority =
                airportOption.key === "rba" && stepIndex === 0;
              // Point focal propre à la photo affichée (et non à l'index de
              // l'étape) : la dérive du Ken Burns suit le sujet réellement
              // cadré, elle est donc déjà alternée gauche/droite.
              const focus = photo.focus;

              const slideDurationMs =
                stepIndex === 0 ? FIRST_STEP_DURATION_MS : NEXT_STEP_DURATION_MS;

              return (
                <div
                  key={id}
                  className="airport-card__slide absolute inset-0"
                  data-state={
                    isActive ? "active" : isLeaving ? "leaving" : "idle"
                  }
                  aria-hidden={!isActive}
                >
                  <div
                    className="airport-card__zoom relative h-full w-full will-change-transform"
                    data-zoom={
                      reducedMotion
                        ? undefined
                        : isActive
                          ? zoomParity
                          : isLeaving
                            ? zoomParity === "a"
                              ? "b"
                              : "a"
                            : undefined
                    }
                    style={
                      {
                        transformOrigin: focus,
                        "--airport-step-ms": `${slideDurationMs}ms`,
                        "--airport-focus": focus,
                      } as CSSProperties
                    }
                  >
                    <Image
                      src={photo.src}
                      alt={photo.alt}
                      fill
                      sizes={CARD_IMAGE_SIZES}
                      quality={82}
                      priority={isPriority}
                      loading={isPriority ? undefined : "eager"}
                      placeholder="blur"
                      blurDataURL={photo.blurDataURL}
                      className="object-cover"
                      style={{ objectPosition: photo.objectPosition }}
                    />
                  </div>
                </div>
              );
            }),
          )}
        </div>

        {/* Voile noir uniforme 11 % + dégradé haut (~25 %, noir 35 % → transparent) + dégradé bas */}
        <div
          className="airport-card__scrim pointer-events-none absolute inset-0 z-[3]"
          aria-hidden="true"
        />

        {/* Sélecteur Rabat-Salé / Casablanca */}
        <div className="relative z-[4] flex justify-center ps-4 pe-4 pt-4 sm:ps-5 sm:pe-5 sm:pt-5">
          <div
            role="radiogroup"
            aria-label={labels.selectorAria}
            data-active-index={activeAirportIndex}
            className="airport-tabs relative grid h-12 w-full max-w-[23rem] grid-cols-2 items-center rounded-full border border-[hsl(var(--neutral-100)/0.2)] bg-[hsl(var(--neutral-4)/0.54)] p-1 backdrop-blur-md"
          >
            <span
              aria-hidden="true"
              className="airport-tabs__thumb pointer-events-none absolute inset-y-1 start-1 z-0 w-[calc(50%-0.25rem)] rounded-full bg-[hsl(var(--neutral-100))] shadow-sm"
            />
            {airports.map((option, index) => {
              const isSelected = option.key === activeAirport;
              return (
                <button
                  key={option.key}
                  ref={(el) => {
                    radioRefs.current[index] = el;
                  }}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  tabIndex={isSelected ? 0 : -1}
                  onClick={() => handleSelectAirport(option.key)}
                  onKeyDown={(e) => handleRadioKeyDown(e, index)}
                  className={`relative z-[1] inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-full ps-2.5 pe-2.5 font-[family-name:var(--font-sans)] text-[0.9375rem] leading-none font-semibold tracking-normal transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ring rtl:font-[family-name:var(--font-arabic)] ${
                    isSelected
                      ? "text-[hsl(var(--neutral-4))]"
                      : "text-[hsl(var(--neutral-100)/0.9)] hover:text-[hsl(var(--neutral-100))]"
                  }`}
                >
                  <span className="truncate">{option.label}</span>
                  <span
                    className={`font-[family-name:var(--font-heading)] text-[0.6875rem] font-semibold tracking-[var(--label-tracking)] transition-colors duration-200 ${
                      isSelected
                        ? "text-brand-text-on-light"
                        : "text-[hsl(var(--neutral-100)/0.78)]"
                    }`}
                  >
                    {option.iata}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Bloc texte remonté + barres de progression + compteur condensé + bouton pause */}
        <div className="relative z-[4] mt-auto ps-5 pe-5 pt-8 pb-5 text-start sm:ps-6 sm:pe-6 sm:pb-6">
          {/*
            Les QUATRE contenus sont rendus, empilés dans la même cellule
            (`grid-area: 1/1`) : la hauteur du bloc est donc celle du texte le
            plus long, et elle ne bouge plus d'une étape à l'autre. Les inactifs
            sont `inert` (donc hors de l'arbre d'accessibilité et hors du focus)
            en plus d'être transparents.
          */}
          <div className="airport-card__stack">
            {steps.map((step, index) => {
              const isCurrent = index === activeStep;
              return (
                <div
                  key={index}
                  className="airport-card__step flex flex-col gap-1.5"
                  data-state={isCurrent ? "active" : "idle"}
                  data-anim={isCurrent ? stepAnimParity : undefined}
                  inert={!isCurrent}
                  aria-hidden={!isCurrent}
                >
                  <div className="flex items-baseline gap-2.5">
                    {/* Numéro roulant dans un masque : il glisse, il ne « saute » pas. */}
                    <span aria-hidden="true" className="airport-card__num-mask">
                      <span className="airport-card__num">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                    </span>
                    <h3 className="airport-card__title m-0 font-[family-name:var(--font-sans)] text-[clamp(1.125rem,4.6vw,1.3125rem)] leading-[1.22] font-semibold tracking-normal normal-case text-[hsl(var(--neutral-100))] rtl:font-[family-name:var(--font-arabic)]">
                      {step.title}
                    </h3>
                  </div>
                  <p className="airport-card__desc m-0 max-w-[36ch] font-[family-name:var(--font-sans)] text-[0.9375rem] leading-[1.42] text-[hsl(var(--neutral-100)/0.88)] rtl:font-[family-name:var(--font-arabic)]">
                    {step.description}
                  </p>
                </div>
              );
            })}
          </div>

          {/* `aria-live` reste dans le DOM même quand le texte est masqué : une
              région annoncée doit exister avant son changement. `off` pendant
              l'autoplay (on ne parle pas par-dessus l'usager), `polite` dès
              qu'il agit lui-même. */}
          <p className="sr-only" aria-live={userInitiated ? "polite" : "off"} aria-atomic="true">
            {`${formattedCounter} — ${currentStep.title}. ${currentStep.description}`}
          </p>

          <div className="mt-2.5 flex items-center gap-2.5">
            <div
              role="group"
              aria-label={labels.progressGroupAria}
              className="flex flex-1 items-center gap-1.5"
            >
              {steps.map((_, index) => {
                const isCurrent = index === activeStep;
                const isDone = index < activeStep;
                return (
                  <button
                    key={index}
                    type="button"
                    aria-label={formatStepAria(
                      labels.stepAriaTemplate,
                      index + 1,
                      totalSteps,
                    )}
                    aria-current={isCurrent ? "step" : undefined}
                    onClick={() => handleSelectStep(index)}
                    className="group flex h-11 flex-1 cursor-pointer items-center rounded-full bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ring"
                  >
                    <span className="block h-[0.21875rem] w-full overflow-hidden rounded-full bg-[hsl(var(--neutral-100)/0.32)] transition-colors group-hover:bg-[hsl(var(--neutral-100)/0.48)]">
                      {isCurrent ? (
                        <span
                          key={`${activeAirport}-${activeStep}-${timerCycle}`}
                          className="airport-card__bar-fill block h-full w-full rounded-full bg-brand-fill"
                          data-bar-state="active"
                          onAnimationEnd={(e) => {
                            if (e.target !== e.currentTarget || !autoplay) {
                              return;
                            }
                            const nextStep = (activeStep + 1) % totalSteps;
                            const nextAirport =
                              mode === "tour"
                                ? airportForTourStep(nextStep, airports)
                                : activeAirport;
                            transitionTo(nextAirport, nextStep, false);
                          }}
                        />
                      ) : (
                        <span
                          className="airport-card__bar-fill block h-full w-full rounded-full bg-[hsl(var(--neutral-100))]"
                          data-bar-state={isDone ? "done" : "idle"}
                        />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>

            <span
              dir="ltr"
              aria-hidden="true"
              className="shrink-0 font-[family-name:var(--font-heading)] text-[0.8125rem] leading-none font-medium tracking-[var(--label-tracking)] tabular-nums text-[hsl(var(--neutral-100)/0.88)]"
            >
              {formattedCounter}
            </span>

            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              disabled={!canAutoplay}
              aria-pressed={paused}
              aria-label={paused ? labels.play : labels.pause}
              className="ms-0.5 -me-1 grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-full bg-transparent p-0 text-[hsl(var(--neutral-100))] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ring disabled:cursor-not-allowed disabled:opacity-45"
            >
              <span className="grid h-8 w-8 place-items-center rounded-full border border-[hsl(var(--neutral-100)/0.34)] bg-[hsl(var(--neutral-4)/0.56)] backdrop-blur-sm transition-colors hover:border-[hsl(var(--neutral-100)/0.65)] hover:bg-[hsl(var(--neutral-4)/0.78)]">
                {paused ? (
                  <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                ) : (
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Seul CTA : bouton noir arrondi, flèche dorée */}
      <div className="airport-home__action" data-booking-cta>
        <Button asChild variant="primary" className="airport-home__button">
          <Link href={selectedAirportOption.href}>
            <span>{labels.cta}</span>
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
  );
}
