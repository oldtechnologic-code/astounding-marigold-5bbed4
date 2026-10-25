"use client";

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
import { HeroSlideLayout } from "./hero-slide-layout";

/** Temps d'affichage d'un visuel (ms). */
const HERO_INTERVAL_MS = 5000;

/** Seuil de swipe : 15 % de la largeur du héros. */
const SWIPE_THRESHOLD_RATIO = 0.15;

const HERO1_KEY = "suv-rouge";
const HERO1_DESKTOP_MEDIA = "(min-width: 640px)";
const HERO1_MOBILE_MEDIA = "not all and (min-width: 640px)";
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

  const running = idle && !reduced && !paused && !tabHidden && count > 1;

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
  const { index, mounted, select, setPaused, paused, tabHidden } =
    useHeroSlideshow(SLIDE_COUNT, heroRef);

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
      const damped = Math.round(dx * 0.85 * 100) / 100;
      section.style.setProperty("--hero-drag-x", `${damped}px`);
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (!tracking) return;
      tracking = false;
      horizontal = false;
      delete section.dataset.dragging;
      section.style.removeProperty("--hero-drag-x");
      setPaused(false);
      if (!decided) return;
      const endX = e.changedTouches[0]?.clientX ?? startX;
      const dx = endX - startX;
      const rtl = document.documentElement.dir === "rtl";
      const threshold = section.offsetWidth * SWIPE_THRESHOLD_RATIO;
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
      className="hero-slider relative isolate overflow-hidden bg-[hsl(var(--ink-photo))] text-white"
      role="region"
      aria-roledescription={t.a11y.carousel}
      aria-label={t.a11y.heroImages}
      data-active-slide={SLIDE_KEYS[index]}
      data-paused={paused || tabHidden ? "true" : undefined}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onKeyDown={onKeyDown}
    >
      {/* Slide SUV rouge (H1 + priorité LCP) */}
      <HeroSlideLayout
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
        objectPosition={{ mobile: "52% 62%", desktop: "50% 50%" }}
        titleLine1={t.hero.rentalSlide.title1}
        titleLine2={t.hero.rentalSlide.title2}
        titleScale={locale === "fr" ? 0.9 : 1}
        locationLine={s3.location}
        pills={commonPills}
        primaryCta={{
          label: t.hero.ctaPrimary,
          href: "#reservation",
          onClick: scrollToBooking,
        }}
        whatsappHref={rentalWaHref}
        whatsappLabel={mobile.whatsappLabel}
        secondaryLink={{
          label: t.hero.ctaSecondary,
          href: fleetPath,
        }}
        indicators={indicators}
      />

      {/* Slide Aéroport */}
      <HeroSlideLayout
        active={airportSlide}
        mounted={mounted.includes(1)}
        visit={visits[1]}
        image={{
          src: AIRPORT_IMAGE_SRC,
          width: 1200,
          height: 1200,
        }}
        imageAlt={airportT.page.heroAlt}
        objectPosition="50.5% 40%"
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

      {/* Slide SUV noir désert (SLIDE DE RÉFÉRENCE — inchangée au pixel près) */}
      <HeroSlideLayout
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
        objectPosition="52.5% 48%"
        titleLine1={s3.title1}
        titleLine2={s3.title2}
        locationLine={s3.location}
        pills={commonPills}
        primaryCta={{
          label: t.hero.ctaPrimary,
          href: "#reservation",
          onClick: scrollToBooking,
        }}
        whatsappHref={rentalWaHref}
        whatsappLabel={mobile.whatsappLabel}
        secondaryLink={{
          label: t.hero.ctaSecondary,
          href: fleetPath,
        }}
        indicators={indicators}
      />
    </section>
  );
}
