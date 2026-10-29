"use client";

/**
 * Carrousel Hero d'accueil (3 slides) — effet de fond unifié.
 *
 * Réglage visuel par slide (`--bright` et `--pos`) :
 * - `--bright` (prop `brightness`, défaut `0.68`) : ajuste la luminosité du
 *   filtre statique appliqué directement sur chaque `<img>` :
 *   `filter: brightness(var(--bright, 0.68)) saturate(0.92) contrast(1.05)`.
 *   Diminuer `--bright` (ex. `0.56` à `0.64`) lorsque le haut ou le bas de la
 *   photo est très clair afin de préserver le contraste WCAG AA sur le titre,
 *   les pastilles de prix et les boutons ; l'augmenter (ex. `0.70` à `0.76`)
 *   si la photo source est déjà sombre.
 * - `--pos` (prop `pos`, défaut `"50% 55%"`) : règle `object-position` (`X% Y%`)
 *   de l'image en `object-fit: cover` pour cadrer le véhicule dans la fenêtre
 *   centrale dégagée du voile dégradé partagé (`.hero-slider__veil`), aussi
 *   bien sur mobile (390 px) qu'au format 16:9 sur ordinateur. Si un visuel
 *   exige un cadrage distinct entre mobile et 16:9 desktop, passer
 *   `{ mobile: "X% Y%", desktop: "X% Y%" }` (qui alimente `--pos` /
 *   `--hero-obj-pos` et `--pos-desktop` / `--hero-obj-pos-sm`).
 * - Flou progressif (prop `blur` sur chaque slide, posé sur `.hero-slide__media`
 *   au même endroit que `--hero-obj-pos`) :
 *   `--hero-blur` (`12px` mobile, `14px` dès `768 px`), `--hero-blur-car`
 *   (`0px` par défaut ; `2px` ou `3px` adoucit aussi le véhicule),
 *   `--blur-top-end` (défaut `30%`), `--blur-clear-start` (défaut `38%`),
 *   `--blur-clear-end` (défaut `66%`) et `--blur-bottom-start` (défaut `80%`).
 *
 * Les valeurs des 3 slides se règlent dans `SLIDE_VISUAL_TUNING` ci-dessous.
 */

import { preload } from "react-dom";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
} from "react";
import { Check } from "lucide-react";
import { useI18n } from "@/components/site/i18n-provider";
import { localizedPath } from "@/lib/i18n-routing";
import { airportTranslations } from "@/data/airports";
import { HeroPills } from "./hero-pills";
import {
  HeroSlideLayout,
  type HeroSlideBlurConfig,
  type HeroSlideObjectPosition,
  type HeroSlideState,
} from "./hero-slide-layout";
import { HERO_MOTION, heroMotionVars } from "./hero-motion";
import { HeroMobileCompactBar } from "./hero-booking-bar";
import { HeroScrollCue } from "./hero-scroll-cue";
import { useBookingSearchOptional } from "./fleet-search";

/** Réglages `--pos`, `--bright` et fenêtre de flou progressif par slide. */
const SLIDE_VISUAL_TUNING: Record<
  "suv-rouge" | "aeroport" | "coming-soon",
  {
    pos: string | HeroSlideObjectPosition;
    brightness: number;
    blur: HeroSlideBlurConfig;
  }
> = {
  "suv-rouge": {
    // La composition paysage garde le SUV à droite, dans le dégagement du titre.
    pos: { mobile: "50% 70%", tablet: "50% 68%", desktop: "60% 50%" },
    brightness: 0.88,
    blur: {
      topEnd: "21%",
      clearStart: "31%",
      clearEnd: "69%",
      bottomStart: "81%",
      desktop: {
        topEnd: "19%",
        clearStart: "27%",
        clearEnd: "72%",
        bottomStart: "84%",
      },
    },
  },
  aeroport: {
    pos: { mobile: "50% 49%", tablet: "50% 47%", desktop: "50% 42%" },
    brightness: 0.72,
    blur: {
      topEnd: "21%",
      clearStart: "31%",
      clearEnd: "67%",
      bottomStart: "80%",
      desktop: {
        topEnd: "19%",
        clearStart: "28%",
        clearEnd: "69%",
        bottomStart: "82%",
      },
    },
  },
  "coming-soon": {
    pos: { mobile: "50% 50%", tablet: "50% 50%", desktop: "50% 45%" },
    // Désert : l'assombrissement uniforme était trop lourd — le sable
    // perdait son éclat chaud et la carrosserie se fondait dans le décor.
    // On rend de la lumière à la photo (0.72 → 0.92) : les dégradés haut
    // (titre) et bas (pilule) restent seuls à assombrir, le sable redevient
    // chaud et le véhicule garde une arête visible.
    // Contraste du titre après changement : blanc 11.4:1 (≥ 4.5:1),
    // mot d'accent corail 3.9:1 (≥ 3:1).
    brightness: 0.92,
    blur: {
      topEnd: "21%",
      clearStart: "31%",
      clearEnd: "68%",
      bottomStart: "80%",
      desktop: {
        topEnd: "19%",
        clearStart: "27%",
        clearEnd: "71%",
        bottomStart: "83%",
      },
    },
  },
};

/** Seuil de swipe : 12 % de la largeur du héros (réactivité tactile à une main). */
const SWIPE_THRESHOLD_RATIO = 0.12;

const HERO1_KEY = "suv-rouge";
const HERO1_MOBILE_MEDIA =
  "(max-width: 767px), (min-width: 768px) and (max-width: 1023px) and (orientation: portrait)";
// Slide 1 — SUV sur la corniche de Rabat, avec un cadrage paysage/portrait dédié.
const HERO1_MOBILE_SRC = "/hero-bg-01-mobile.webp";
const HERO1_DESKTOP_SRC = "/hero-bg-01-wide.webp";
const HERO1_MOBILE_WIDTH = 896;
const HERO1_MOBILE_HEIGHT = 1200;
const HERO1_DESKTOP_WIDTH = 1920;
const HERO1_DESKTOP_HEIGHT = 1080;

const AIRPORT_IMAGE_SRC = "/travel-airport-rabat-sale.jpg";
// Slide 3 — Range Rover noir vu du ciel dans le désert (736×1308, WebP).
const HERO3_MOBILE_SRC = "/hero/hero-range-rover-desert.webp";
const HERO3_MOBILE_SRCSET = "/hero/hero-range-rover-desert.webp 736w";

const SLIDE_KEYS = [HERO1_KEY, "aeroport", "coming-soon"] as const;
const SLIDE_COUNT = SLIDE_KEYS.length;

/**
 * Diaporama du héros : un hook, une horloge requestAnimationFrame, aucune
 * librairie, aucun setInterval (logique, durées et autoplay intacts).
 */
/**
 * Chorégraphie du diaporama : une horloge requestAnimationFrame (aucun
 * setInterval), les trois états `idle | active | leaving`, un compteur
 * d'activations par slide (rejeu) et la lame de transition.
 *
 * Séquence d'un changement de slide (`go`) — calée sur `HERO_MOTION` :
 *   1. la lame balaie l'écran ;
 *   2. `blade.swap` (300 ms) plus tard, `swap` : l'ancienne passe
 *      `leaving` (550 ms, retour à `idle` à 650 ms), la nouvelle passe
 *      `active` et son sous-arbre animé est remonté (clé `run`) ;
 *   3. `DUR` (6 500 ms) après l'échange, `go` suivant.
 * Le premier chargement n'a pas de lame : la slide 1 joue son entrée.
 */
function useHeroChoreography(
  count: number,
  sectionRef: React.RefObject<HTMLElement | null>,
  externalPaused = false,
) {
  const [active, setActive] = useState(0);
  const [leaving, setLeaving] = useState<number | null>(null);
  /** Compteur d'activations par slide : sert de clé de remontage. */
  const [runs, setRuns] = useState<number[]>(() =>
    Array.from({ length: count }, () => 0),
  );
  /** Compteur de lames : chaque incrément remonte la lame (rejeu). */
  const [bladeRun, setBladeRun] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [tabHidden, setTabHidden] = useState(false);
  const [ready, setReady] = useState(false);
  const [mounted, setMounted] = useState<number[]>([0]);
  const activeRef = useRef(0);
  const elapsedRef = useRef(0);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener?.("change", sync);
    return () => mq.removeEventListener?.("change", sync);
  }, []);

  useEffect(() => {
    const sync = () => setTabHidden(document.hidden);
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, []);

  useEffect(() => {
    let timer = 0;
    const arm = () => {
      timer = window.setTimeout(() => setReady(true), 300);
    };
    if (document.readyState === "complete") arm();
    else window.addEventListener("load", arm, { once: true });
    return () => {
      window.removeEventListener("load", arm);
      window.clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

  const setProgress = useCallback(
    (value: number) => {
      sectionRef.current?.style.setProperty("--hero-pill-progress", String(value));
    },
    [sectionRef],
  );

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  /** Échange de slide : états, remontage de la sous-arborescence, horloge. */
  const swap = useCallback(
    (next: number) => {
      const target = ((next % count) + count) % count;
      const previous = activeRef.current;
      activeRef.current = target;
      elapsedRef.current = 0;
      setProgress(0);
      if (previous !== target) {
        setLeaving(previous);
        timersRef.current.push(
          window.setTimeout(() => {
            setLeaving((current) => (current === previous ? null : current));
          }, HERO_MOTION.leaving.idle),
        );
      }
      setActive(target);
      // Le visuel suivant est monté à l'avance : il a toute la durée de la
      // slide courante pour se charger, sans jamais retarder le LCP.
      setMounted((current) =>
        Array.from(new Set([...current, target, (target + 1) % count])),
      );
      setRuns((current) => {
        const draft = [...current];
        draft[target] = (current[target] ?? 0) + 1;
        return draft;
      });
    },
    [count, setProgress],
  );

  /** Transition complète : lame, puis échange. */
  const go = useCallback(
    (next: number) => {
      clearTimers();
      setBladeRun((run) => run + 1);
      timersRef.current.push(
        window.setTimeout(() => swap(next), HERO_MOTION.blade.swap),
      );
    },
    [clearTimers, swap],
  );

  const running = ready && !reduced && !paused && !externalPaused && !tabHidden && count > 1;

  useEffect(() => {
    if (!running) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = now - last;
      last = now;
      elapsedRef.current += dt;
      if (elapsedRef.current >= HERO_MOTION.DUR) {
        elapsedRef.current = 0;
        go(activeRef.current + 1);
      }
      setProgress(Math.min(1, elapsedRef.current / HERO_MOTION.DUR));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running, go, setProgress]);

  /** Montage initial : la slide courante et la suivante, sans lame. */
  useEffect(() => {
    if (!ready) return;
    setMounted((current) =>
      Array.from(new Set([...current, activeRef.current, (activeRef.current + 1) % count])),
    );
  }, [ready, count]);

  const stateOf = useCallback(
    (slide: number): HeroSlideState =>
      slide === active ? "active" : slide === leaving ? "leaving" : "idle",
    [active, leaving],
  );

  return {
    active,
    mounted,
    runs,
    bladeRun,
    go,
    swap,
    stateOf,
    setPaused,
    paused,
    tabHidden,
  };
}

function useHero1Preload() {
  // LCP de la page d'accueil : chaque cadrage reçoit une précharge responsive.
  preload(HERO1_MOBILE_SRC, {
    as: "image",
    imageSizes: "100vw",
    media: HERO1_MOBILE_MEDIA,
    fetchPriority: "high",
  });
  preload(HERO1_DESKTOP_SRC, {
    as: "image",
    imageSizes: "100vw",
    media: "(min-width: 1024px), (min-width: 768px) and (orientation: landscape)",
    fetchPriority: "high",
  });
}

export function HeroSlider() {
  useHero1Preload();
  const { locale, t } = useI18n();
  const airportT = airportTranslations[locale];
  const heroRef = useRef<HTMLElement>(null);
  const bookingCtx = useBookingSearchOptional();
  const overlayPaused = Boolean(
    bookingCtx?.sheetOpen || bookingCtx?.desktopPopoverOpen,
  );
  const {
    active: index,
    mounted,
    runs,
    bladeRun,
    go,
    swap,
    stateOf,
    setPaused,
    paused,
    tabHidden,
  } = useHeroChoreography(SLIDE_COUNT, heroRef, overlayPaused);
  /** Réglages de mouvement (durées, délais) posés sur la section. */
  const motionVars = useMemo(() => heroMotionVars(), []);

  const firstSlide = index === 0;
  const airportSlide = index === 1;
  const referenceSlide = index === 2;

  const s3 = t.hero.slide3Mobile;
  const mobile = t.hero.mobileFirst;

  const airportPath = useMemo(() => localizedPath("/aeroport", locale), [locale]);

  /** Indicateur « Découvrir » : même élément rendu dans chaque slide
      (les slides inactives sont `inert` + masquées). */
  const scrollCue = <HeroScrollCue />;

  useEffect(() => {
    if (!airportSlide) return;
    preload(HERO3_MOBILE_SRC, {
      as: "image",
      imageSrcSet: HERO3_MOBILE_SRCSET,
      imageSizes: "100vw",
      media: HERO1_MOBILE_MEDIA,
    });
  }, [airportSlide]);

  useEffect(() => {
    const section = heroRef.current;
    if (!section) return;
    let startX = 0;
    let startY = 0;
    let tracking = false;
    let horizontal = false;
    let decided = false;

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      tracking = true;
      horizontal = false;
      decided = false;
      section.dataset.dragging = "true";
      setPaused(true);
    };
    const onTouchMove = (e: TouchEvent) => {
      if (!tracking) return;
      const dx = e.touches[0].clientX - startX;
      const dy = e.touches[0].clientY - startY;
      if (!decided && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) {
        horizontal = Math.abs(dx) > Math.abs(dy);
        decided = true;
        if (!horizontal) {
          tracking = false;
          delete section.dataset.dragging;
          setPaused(false);
          return;
        }
      }
      if (!horizontal) return;
      if (e.cancelable) e.preventDefault();
      const contentShift = Math.round(Math.tanh(dx / 160) * 26 * 100) / 100;
      const mediaShift = Math.round(Math.tanh(dx / 220) * 12 * 100) / 100;
      section.style.setProperty("--hero-drag-x", `${contentShift}px`);
      section.style.setProperty("--hero-drag-media-x", `${mediaShift}px`);
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (!tracking) return;
      tracking = false;
      horizontal = false;
      delete section.dataset.dragging;
      section.style.removeProperty("--hero-drag-x");
      section.style.removeProperty("--hero-drag-media-x");
      setPaused(false);
      if (!decided) return;
      const endX = e.changedTouches[0]?.clientX ?? startX;
      const dx = endX - startX;
      const rtl = document.documentElement.dir === "rtl";
      const threshold = Math.max(36, section.offsetWidth * SWIPE_THRESHOLD_RATIO);
      if (rtl ? dx > threshold : dx < -threshold) {
        swap(index + 1);
      } else if (rtl ? dx < -threshold : dx > threshold) {
        swap(index - 1 + SLIDE_COUNT);
      }
    };

    section.addEventListener("touchstart", onTouchStart, { passive: true });
    section.addEventListener("touchmove", onTouchMove, { passive: false });
    section.addEventListener("touchend", onTouchEnd, { passive: true });
    section.addEventListener("touchcancel", onTouchEnd, { passive: true });
    return () => {
      section.removeEventListener("touchstart", onTouchStart);
      section.removeEventListener("touchmove", onTouchMove);
      section.removeEventListener("touchend", onTouchEnd);
      section.removeEventListener("touchcancel", onTouchEnd);
    };
  }, [swap, setPaused, index]);

  /** L'indicateur « Découvrir » disparaît en douceur dès le premier
      défilement, puis revient si l'utilisateur remonte tout en haut. */
  useEffect(() => {
    const section = heroRef.current;
    if (!section || typeof window === "undefined") return;
    let frame = 0;
    const sync = () => {
      frame = 0;
      section.dataset.scrolled = window.scrollY > 8 ? "true" : undefined;
    };
    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(sync);
    };
    sync();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  const onKeyDown = (e: ReactKeyboardEvent<HTMLElement>) => {
    const rtl = document.documentElement.dir === "rtl";
    const nextKey = rtl ? "ArrowLeft" : "ArrowRight";
    const prevKey = rtl ? "ArrowRight" : "ArrowLeft";
    if (e.key === nextKey) {
      e.preventDefault();
      go(index + 1);
    } else if (e.key === prevKey) {
      e.preventDefault();
      go(index - 1 + SLIDE_COUNT);
    }
  };

  const scrollToBooking = (event: ReactMouseEvent<HTMLAnchorElement>) => {
    const card = document.getElementById("reservation");
    if (!card) return;
    event.preventDefault();
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    card.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" });
    if (window.location.hash !== "#reservation") {
      window.history.pushState(null, "", "#reservation");
    }
  };

  const commonPills = useMemo(
    () =>
      [
        <>
          {mobile.from}{" "}
          <strong>
            <bdi dir="ltr">300 {t.common.mad}</bdi>
          </strong>{" "}
          <span>{mobile.perDay}</span>
        </>,
        <>
          <Check size={13} aria-hidden="true" />
          <span>{mobile.noCard}</span>
        </>,
      ] as const,
    [mobile.from, mobile.noCard, mobile.perDay, t.common.mad],
  );

  const indicators = (
    <HeroPills index={index} count={SLIDE_COUNT} select={go} />
  );

  return (
    <section
      ref={heroRef}
      className="hero-slider relative isolate overflow-hidden bg-[hsl(var(--hero-bg))] text-white"
      data-art-direction="cinematic"
      role="region"
      aria-roledescription={t.a11y.carousel}
      aria-label={t.a11y.heroImages}
      data-active-slide={SLIDE_KEYS[index]}
      data-paused={paused || overlayPaused || tabHidden ? "true" : undefined}
      data-hero-intro="true"
      style={motionVars as CSSProperties}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onKeyDown={onKeyDown}
    >
      {/* Voile unique partagé : au-dessus des 3 images (z-index 1) et sous le texte (z-index 20) */}
      <div className="hero-slider__veil" aria-hidden="true" />

      {/* Sentinelle d'intersection : un fil d'un pixel au ras du bord bas du
          hero. `Navbar` l'observe (rootMargin haut = hauteur de la barre)
          pour savoir si la photo est encore à l'écran et rester sans
          contenu le temps qu'elle y est. Aucun rôle, aucun focus, aucune
          interaction : purement géométrique. */}
      <span className="hero-sentinel" data-hero-sentinel="" aria-hidden="true" />

      {/* Lame de transition : remontée (clé) à chaque changement de slide.
          Absente au premier chargement (`bladeRun === 0`). */}
      {bladeRun > 0 ? (
        <span
          key={bladeRun}
          className="hero-slider__blade"
          aria-hidden="true"
        />
      ) : null}

      {/* Slide 1 — SUV sur la corniche de Rabat (H1 + priorité LCP) */}
      <HeroSlideLayout
        slideKey="suv-rouge"
        active={firstSlide}
        mounted={mounted.includes(0)}
        priority
        headingAs="h1"
        state={stateOf(0)}
        run={runs[0]}
        image={{
          src: HERO1_DESKTOP_SRC,
          width: HERO1_DESKTOP_WIDTH,
          height: HERO1_DESKTOP_HEIGHT,
          mobileSrcSet: `${HERO1_MOBILE_SRC} ${HERO1_MOBILE_WIDTH}w`,
          mobileMedia: HERO1_MOBILE_MEDIA,
          mobileWidth: HERO1_MOBILE_WIDTH,
          mobileHeight: HERO1_MOBILE_HEIGHT,
          desktopSrcSet: `${HERO1_DESKTOP_SRC} ${HERO1_DESKTOP_WIDTH}w`,
          desktopMedia: "(min-width: 768px)",
          desktopWidth: HERO1_DESKTOP_WIDTH,
          desktopHeight: HERO1_DESKTOP_HEIGHT,
          sizes: "100vw",
        }}
        imageAlt={t.hero.slide1Alt}
        eyebrow={t.hero.eyebrow}
        supportingCopy={t.hero.sliderSub}
        location={t.hero.geo}
        frameIndex={1}
        frameCount={SLIDE_COUNT}
        pos={SLIDE_VISUAL_TUNING["suv-rouge"].pos}
        brightness={SLIDE_VISUAL_TUNING["suv-rouge"].brightness}
        blur={SLIDE_VISUAL_TUNING["suv-rouge"].blur}
        titleLine1={t.hero.rentalSlide.title1}
        titleLine2={t.hero.rentalSlide.title2}
        pills={commonPills}
        primaryCta={{
          label: t.hero.ctaPrimary,
          href: "#reservation",
          onClick: scrollToBooking,
        }}
        mobileBookingSlot={<HeroMobileCompactBar isActive={firstSlide} run={runs[0]} />}
        scrollCue={scrollCue}
        indicators={indicators}
      />

      {/* Slide 2 — Aéroport */}
      <HeroSlideLayout
        slideKey="aeroport"
        active={airportSlide}
        mounted={mounted.includes(1)}
        state={stateOf(1)}
        run={runs[1]}
        image={{
          src: AIRPORT_IMAGE_SRC,
          width: 1200,
          height: 1200,
        }}
        imageAlt={airportT.page.heroAlt}
        eyebrow={t.hero.eyebrow}
        supportingCopy={t.hero.sliderSub}
        location={t.hero.geo}
        frameIndex={2}
        frameCount={SLIDE_COUNT}
        pos={SLIDE_VISUAL_TUNING.aeroport.pos}
        brightness={SLIDE_VISUAL_TUNING.aeroport.brightness}
        blur={SLIDE_VISUAL_TUNING.aeroport.blur}
        titleLine1={t.hero.airportSlide.title1}
        titleLine2={t.hero.airportSlide.title2}
        pills={commonPills}
        primaryCta={{
          label: airportT.form.title,
          href: `${airportPath}#arrivee`,
        }}
        scrollCue={scrollCue}
        indicators={indicators}
      />

      {/* Slide 3 — Range Rover noir vu du ciel dans le désert */}
      <HeroSlideLayout
        slideKey="coming-soon"
        active={referenceSlide}
        mounted={mounted.includes(2)}
        reserveCarZone
        state={stateOf(2)}
        run={runs[2]}
        image={{
          src: HERO3_MOBILE_SRC,
          width: 736,
          height: 1308,
        }}
        imageAlt={s3.alt}
        eyebrow={t.hero.eyebrow}
        supportingCopy={t.hero.sliderSub}
        location={t.hero.geo}
        frameIndex={3}
        frameCount={SLIDE_COUNT}
        pos={SLIDE_VISUAL_TUNING["coming-soon"].pos}
        brightness={SLIDE_VISUAL_TUNING["coming-soon"].brightness}
        blur={SLIDE_VISUAL_TUNING["coming-soon"].blur}
        titleLine1={s3.title1}
        titleLine2={s3.title2}
        pills={commonPills}
        primaryCta={{
          label: t.hero.ctaPrimary,
          href: "#reservation",
          onClick: scrollToBooking,
        }}
        mobileBookingSlot={<HeroMobileCompactBar isActive={referenceSlide} run={runs[2]} />}
        scrollCue={scrollCue}
        indicators={indicators}
      />

    </section>
  );
}
