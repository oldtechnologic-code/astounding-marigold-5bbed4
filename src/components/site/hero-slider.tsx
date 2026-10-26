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
} from "./hero-slide-layout";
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
    pos: { mobile: "50% 55%", tablet: "50% 54%", desktop: "53% 54%" },
    brightness: 0.76,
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
    pos: { mobile: "50% 51%", tablet: "50% 51%", desktop: "50% 49%" },
    brightness: 0.72,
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

/** Temps d'affichage d'un visuel (ms). */
const HERO_INTERVAL_MS = 5000;

/** Seuil de swipe : 12 % de la largeur du héros (réactivité tactile à une main). */
const SWIPE_THRESHOLD_RATIO = 0.12;

const HERO1_KEY = "suv-rouge";
const HERO1_DESKTOP_MEDIA =
  "(min-width: 960px), (min-width: 640px) and (orientation: landscape)";
const HERO1_MOBILE_MEDIA =
  "(max-width: 639px), (max-width: 959px) and (orientation: portrait)";
const HERO1_MOBILE_SRC = "/images/hero-mobile-genesis.webp";
const HERO1_SRCSET = [
  "/images/hero-1-640.webp 640w",
  "/images/hero-1-828.webp 828w",
  "/images/hero-1-1080.webp 1080w",
  "/images/hero-1-1440.webp 1440w",
  "/images/hero-1-1920.webp 1920w",
  "/images/hero-1-2560.webp 2560w",
].join(", ");

const AIRPORT_IMAGE_SRC = "/travel-airport-rabat-sale.jpg";
const HERO3_MOBILE_SRC = "/hero/slide-3-mobile-736.webp";
const HERO3_MOBILE_SRCSET = "/hero/slide-3-mobile-736.webp 736w";

/** Même numéro WhatsApp que le bouton flottant du site. */
const WHATSAPP_NUMBER = (
  process.env.NEXT_PUBLIC_WHATSAPP || "+212661412759"
).replace(/[^0-9]/g, "");

const SLIDE_KEYS = [HERO1_KEY, "aeroport", "coming-soon"] as const;
const SLIDE_COUNT = SLIDE_KEYS.length;

function buildWhatsAppHref(message: string): string {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

/**
 * Diaporama du héros : un hook, une horloge requestAnimationFrame, aucune
 * librairie, aucun setInterval (logique, durées et autoplay intacts).
 */
function useHeroSlideshow(
  count: number,
  sectionRef: React.RefObject<HTMLElement | null>,
  externalPaused = false,
) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [tabHidden, setTabHidden] = useState(false);
  const [idle, setIdle] = useState(false);
  const [mounted, setMounted] = useState<number[]>([0]);
  const elapsedRef = useRef(0);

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
      timer = window.setTimeout(() => setIdle(true), 300);
    };
    if (document.readyState === "complete") arm();
    else window.addEventListener("load", arm, { once: true });
    return () => {
      window.removeEventListener("load", arm);
      window.clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    if (!idle) return;
    const next = (index + 1) % count;
    setMounted((cur) => Array.from(new Set([...cur, index, next])));
  }, [idle, index, count]);

  const setProgress = useCallback(
    (value: number) => {
      sectionRef.current?.style.setProperty("--hero-pill-progress", String(value));
    },
    [sectionRef],
  );

  const running = idle && !reduced && !paused && !externalPaused && !tabHidden && count > 1;

  useEffect(() => {
    if (!running) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = now - last;
      last = now;
      elapsedRef.current += dt;
      if (elapsedRef.current >= HERO_INTERVAL_MS) {
        elapsedRef.current = 0;
        setIndex((i) => (i + 1) % count);
      }
      setProgress(Math.min(1, elapsedRef.current / HERO_INTERVAL_MS));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running, count, setProgress]);

  const select = useCallback(
    (next: number) => {
      elapsedRef.current = 0;
      setProgress(0);
      setMounted((cur) => Array.from(new Set([...cur, next])));
      setIndex(next);
    },
    [setProgress],
  );

  return { index, mounted, select, setPaused, paused, tabHidden };
}

function useHero1Preload() {
  preload(HERO1_MOBILE_SRC, {
    as: "image",
    media: HERO1_MOBILE_MEDIA,
    fetchPriority: "high",
  });
  preload("/images/hero-1-1080.webp", {
    as: "image",
    imageSrcSet: HERO1_SRCSET,
    imageSizes: "100vw",
    media: HERO1_DESKTOP_MEDIA,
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
  const { index, mounted, select, setPaused, paused, tabHidden } =
    useHeroSlideshow(SLIDE_COUNT, heroRef, overlayPaused);

  const firstSlide = index === 0;
  const airportSlide = index === 1;
  const referenceSlide = index === 2;

  const s3 = t.hero.slide3Mobile;
  const mobile = t.hero.mobileFirst;

  const rentalWaHref = useMemo(
    () => buildWhatsAppHref(t.common.whatsappMsg),
    [t.common.whatsappMsg],
  );
  const airportWaHref = useMemo(
    () => buildWhatsAppHref(airportT.form.messageIntro),
    [airportT.form.messageIntro],
  );

  const fleetPath = useMemo(() => localizedPath("/vehicules", locale), [locale]);
  const airportPath = useMemo(() => localizedPath("/aeroport", locale), [locale]);

  const [visits, setVisits] = useState<[number, number, number]>([1, 0, 0]);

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
    setVisits((prev) => {
      const next: [number, number, number] = [prev[0], prev[1], prev[2]];
      next[index] = prev[index] === 1 ? 2 : 1;
      return next;
    });
  }, [index]);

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
        select((index + 1) % SLIDE_COUNT);
      } else if (rtl ? dx < -threshold : dx > threshold) {
        select((index - 1 + SLIDE_COUNT) % SLIDE_COUNT);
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
  }, [select, setPaused, index]);

  const onKeyDown = (e: ReactKeyboardEvent<HTMLElement>) => {
    const rtl = document.documentElement.dir === "rtl";
    const nextKey = rtl ? "ArrowLeft" : "ArrowRight";
    const prevKey = rtl ? "ArrowRight" : "ArrowLeft";
    if (e.key === nextKey) {
      e.preventDefault();
      select((index + 1) % SLIDE_COUNT);
    } else if (e.key === prevKey) {
      e.preventDefault();
      select((index - 1 + SLIDE_COUNT) % SLIDE_COUNT);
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
    <HeroPills index={index} count={SLIDE_COUNT} select={select} />
  );

  return (
    <section
      ref={heroRef}
      className="hero-slider relative isolate overflow-hidden bg-[hsl(var(--hero-bg))] text-white"
      role="region"
      aria-roledescription={t.a11y.carousel}
      aria-label={t.a11y.heroImages}
      data-active-slide={SLIDE_KEYS[index]}
      data-paused={paused || overlayPaused || tabHidden ? "true" : undefined}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onKeyDown={onKeyDown}
    >
      {/* Voile unique partagé : au-dessus des 3 images (z-index 1) et sous le texte (z-index 20) */}
      <div className="hero-slider__veil" aria-hidden="true" />

      {/* Slide 1 — SUV rouge (H1 + priorité LCP) */}
      <HeroSlideLayout
        slideKey="suv-rouge"
        chapterIndex={1}
        chapterTotal={SLIDE_COUNT}
        active={firstSlide}
        mounted={mounted.includes(0)}
        priority
        headingAs="h1"
        visit={visits[0]}
        image={{
          src: HERO1_MOBILE_SRC,
          width: 720,
          height: 1280,
          mobileSrcSet: HERO1_MOBILE_SRC,
          mobileMedia: HERO1_MOBILE_MEDIA,
          mobileWidth: 720,
          mobileHeight: 1280,
          desktopSrcSet: HERO1_SRCSET,
          desktopMedia: HERO1_DESKTOP_MEDIA,
          desktopWidth: 1360,
          desktopHeight: 768,
          sizes: "100vw",
        }}
        imageAlt={t.hero.slide1Alt}
        pos={SLIDE_VISUAL_TUNING["suv-rouge"].pos}
        brightness={SLIDE_VISUAL_TUNING["suv-rouge"].brightness}
        blur={SLIDE_VISUAL_TUNING["suv-rouge"].blur}
        titleLine1={t.hero.rentalSlide.title1}
        titleLine2={t.hero.rentalSlide.title2}
        locationLine={s3.location}
        pills={commonPills}
        primaryCta={{
          label: t.hero.ctaPrimary,
          href: "#reservation",
          onClick: scrollToBooking,
        }}
        mobileBookingSlot={<HeroMobileCompactBar isActive={firstSlide} />}
        whatsappHref={rentalWaHref}
        whatsappLabel={mobile.whatsappLabel}
        secondaryLink={{
          label: t.hero.ctaSecondary,
          href: fleetPath,
        }}
        indicators={indicators}
      />

      {/* Slide 2 — Aéroport */}
      <HeroSlideLayout
        slideKey="aeroport"
        chapterIndex={2}
        chapterTotal={SLIDE_COUNT}
        active={airportSlide}
        mounted={mounted.includes(1)}
        visit={visits[1]}
        image={{
          src: AIRPORT_IMAGE_SRC,
          width: 1200,
          height: 1200,
        }}
        imageAlt={airportT.page.heroAlt}
        pos={SLIDE_VISUAL_TUNING.aeroport.pos}
        brightness={SLIDE_VISUAL_TUNING.aeroport.brightness}
        blur={SLIDE_VISUAL_TUNING.aeroport.blur}
        titleLine1={t.hero.airportSlide.title1}
        titleLine2={t.hero.airportSlide.title2}
        locationLine={s3.location}
        pills={commonPills}
        primaryCta={{
          label: airportT.form.title,
          href: `${airportPath}#arrivee`,
        }}
        whatsappHref={airportWaHref}
        whatsappLabel={mobile.whatsappLabel}
        secondaryLink={{
          label: airportT.page.seeSteps,
          href: `${airportPath}#parcours`,
        }}
        indicators={indicators}
      />

      {/* Slide 3 — SUV noir désert */}
      <HeroSlideLayout
        slideKey="coming-soon"
        chapterIndex={3}
        chapterTotal={SLIDE_COUNT}
        active={referenceSlide}
        mounted={mounted.includes(2)}
        reserveCarZone
        visit={visits[2]}
        image={{
          src: HERO3_MOBILE_SRC,
          width: 736,
          height: 1308,
        }}
        imageAlt={s3.alt}
        pos={SLIDE_VISUAL_TUNING["coming-soon"].pos}
        brightness={SLIDE_VISUAL_TUNING["coming-soon"].brightness}
        blur={SLIDE_VISUAL_TUNING["coming-soon"].blur}
        titleLine1={s3.title1}
        titleLine2={s3.title2}
        locationLine={s3.location}
        pills={commonPills}
        primaryCta={{
          label: t.hero.ctaPrimary,
          href: "#reservation",
          onClick: scrollToBooking,
        }}
        mobileBookingSlot={<HeroMobileCompactBar isActive={referenceSlide} />}
        whatsappHref={rentalWaHref}
        whatsappLabel={mobile.whatsappLabel}
        secondaryLink={{
          label: t.hero.ctaSecondary,
          href: fleetPath,
        }}
        indicators={indicators}
      />

      {/* Indicateur de défilement indépendant des slides (zéro ré-animation au changement de slide) */}
      <HeroScrollCue />
    </section>
  );
}
