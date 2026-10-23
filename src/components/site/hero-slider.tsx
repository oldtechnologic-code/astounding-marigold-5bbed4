"use client";

import { preload } from "react-dom";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
} from "react";
import { useI18n } from "@/components/site/i18n-provider";
// Visuels du diaporama :
//   01 — voiture rouge : SUV Mercedes-AMG GTS en studio (≥ 640 px) /
//        SUV Genesis rouge, route de montagne au coucher du soleil,
//        en portrait (< 640 px), voir HERO1_SRCSET / HERO1_MOBILE_SRC ;
//   02 — arrivée aéroport : le même hero que /aeroport (AirportHero).
//   Le « Coming soon » n'est plus un visuel : il est devenu le bandeau
//   fin « Bientôt dans notre flotte », sous la carte de réservation.
import { RentalHeroContent } from "./rental-hero-content";
import { AirportHero } from "./airport-hero";
import { HeroPills } from "./hero-pills";
import "./hero-mobile-refinement.css";

/** Temps d'affichage d'un visuel (ms). */
const HERO_INTERVAL_MS = 5000;

/** Seuil de swipe : 15 % de la largeur du héros. */
const SWIPE_THRESHOLD_RATIO = 0.15;

/** Visuel 01 — art direction (alt via i18n, `t.hero.slide1Alt`) :
 *  - < 640 px (téléphone, héros portrait ≈ 0,66) : SUV Genesis rouge sur
 *    route de montagne désertique au coucher du soleil, portrait 9:16
 *    natif (`hero-mobile-genesis.webp`, unique fichier — le téléphone
 *    ne télécharge que celui-ci) ;
 *  - ≥ 640 px : photo paysage 16:9 historique (`hero-1-*.webp`), inchangée.
 *    Dès 640 px le héros devient paysage (min-block-size 580 px, ex. 767×580).
 *  Un seul fichier est téléchargé par écran (<picture> + preloads à media exclusifs). */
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

const SLIDES = [{ key: "aeroport" }] as const;

/** Même numéro WhatsApp que le bouton flottant du site. */
const WHATSAPP_NUMBER = (process.env.NEXT_PUBLIC_WHATSAPP || "+212661412759").replace(/[^0-9]/g, "");

/* DEUX VISUELS, PAS TROIS. Le visuel « Coming soon » ne vit plus dans le
   diaporama : son contenu est devenu le bandeau « Bientôt dans notre
   flotte » (`coming-soon-band.tsx`), placé sous la carte de réservation —
   il annonce la suite sans concurrencer le héros (brief, point 3). */
const SLIDE_KEYS = [HERO1_KEY, ...SLIDES.map((slide) => slide.key)];
const SLIDE_COUNT = SLIDE_KEYS.length;

/**
 * Diaporama du héros : un hook, une horloge requestAnimationFrame, aucune
 * librairie, aucun setInterval.
 *  - rotation toutes les 5 s, fondu d'opacité de 1 s (voir `.hero-slider__slide`) ;
 *  - aucune rotation sous `prefers-reduced-motion` ni onglet masqué ;
 *  - pause au survol, au focus clavier, au toucher (swipe) et onglet masqué ;
 *  - la pause GÈLE le temps écoulé : la reprise reprend exactement où le
 *    carrousel en était, sans décalage (l'ancien intervalle repartait de 0) ;
 *  - le remplissage doré des pastilles suit la MÊME horloge (variable CSS
 *    `--hero-pill-progress`, 0 → 1), posée sur la section à chaque image ;
 *  - seule l'image SUIVANTE est montée (donc téléchargée) à l'avance.
 */
function useHeroSlideshow(count: number, sectionRef: React.RefObject<HTMLElement | null>) {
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

  // Le premier visuel ne rivalise jamais avec la suite : on attend le chargement.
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

  // Monte le visuel courant et le suivant (les montés restent, pour le fondu sortant).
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

  // Horloge : requestAnimationFrame, jamais setInterval.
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

  return { index, mounted, select, setPaused, paused, tabHidden, reduced, running };
}

/** LCP : React ne précharge pas une <img> placée dans un <picture> ; on émet
 *  donc deux preloads aux media mutuellement exclusifs → un seul fichier
 *  téléchargé (le même que celui choisi par le <picture>), en priorité haute. */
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
  const { t } = useI18n();
  const heroRef = useRef<HTMLElement>(null);
  const { index, mounted, select, setPaused, paused, tabHidden, reduced } = useHeroSlideshow(
    SLIDE_COUNT,
    heroRef,
  );
  const airportSlide = index === 1;
  const firstSlide = index === 0;

  /* Swipe horizontal : le geste suit le doigt (photo + contenu actif
     translatés via `--hero-drag-x`), seuil de 15 % de la largeur pour
     enchaîner sur la slide voisine, retour élastique en dessous.
     Le scroll vertical n'est JAMAIS bloqué : `preventDefault` n'est appelé
     que lorsque l'intention du geste est horizontale (écouteur non passif).
     Le toucher met l'autoplay en pause ; au relâchement il reprend sans
     décalage. Sens inversé en RTL (le carrousel se lit de droite à gauche). */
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
          // Geste vertical : on rend la main au scroll, plus de suivi.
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

  /* Flèches du clavier (desktop) : sens inversé en RTL. */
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

  /* Même défilement fluide que l'ancien héros : l'ancre reste un vrai lien. */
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

  return (
    <section
      ref={heroRef}
      className="hero-slider relative isolate overflow-hidden bg-[hsl(var(--ink-photo))] text-white"
      role="region"
      aria-roledescription={t.a11y.carousel}
      aria-label={t.a11y.heroImages}
      data-first-slide={firstSlide ? "true" : undefined}
      /* Zone du bouton principal : la pilule mobile masque SON
         « Réserver » tant que le héros est à l'écran. */
      data-reserve-primary
      data-airport-slide={airportSlide ? "true" : undefined}
      /* Pause du carrousel (survol, focus clavier, onglet masqué) :
         `hero-mobile-refinement.css` gèle aussi le trait rouge animé. */
      data-paused={paused || tabHidden ? "true" : undefined}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onKeyDown={onKeyDown}
    >
      <div className="hero-slider__media">
        {/* Visuel 01 : image visible au chargement → eager + fetchpriority high. */}
        <div
          key={HERO1_KEY}
          className="hero-slider__slide"
          data-active={firstSlide ? "true" : "false"}
          aria-hidden={firstSlide ? undefined : "true"}
        >
          <picture>
            <source media={HERO1_MOBILE_MEDIA} srcSet={HERO1_MOBILE_SRC} sizes="100vw" width={720} height={1280} />
            <source media={HERO1_DESKTOP_MEDIA} srcSet={HERO1_SRCSET} sizes="100vw" width={1360} height={768} />
            {/* eslint-disable-next-line @next/next/no-img-element -- WebP déjà optimisés (mobile portrait 9:16, desktop 640→2560) */}
            <img
              src={HERO1_MOBILE_SRC}
              sizes="100vw"
              alt={t.hero.slide1Alt}
              width={720}
              height={1280}
              loading="eager"
              fetchPriority="high"
              decoding="async"
              className="hero-s1__img absolute inset-0 h-full w-full object-cover"
            />
          </picture>
        </div>
        {SLIDES.map((slide, si) => {
          const i = si + 1;
          if (!mounted.includes(i)) return null;
          const active = i === index;
          return (
            <div
              key={slide.key}
              className="hero-slider__slide hero-slider__slide--airport"
              data-active={active ? "true" : "false"}
              aria-hidden={active ? undefined : "true"}
              inert={!active}
            >
              <AirportHero slide />
              <HeroPills index={index} count={SLIDE_COUNT} select={select} />
            </div>
          );
        })}
      </div>

      {/* Voile de lisibilité : 35 % en haut → 60 % en bas. Aucun flou. */}
      <div className="hero-slider__overlay" aria-hidden="true" />
      {/* Visuel 01 : pas de voile global, seulement un dégradé léger hors voiture. */}
      <div className="hero-s1__shade" aria-hidden="true" />

      <RentalHeroContent
        firstSlide={firstSlide}
        inactive={!firstSlide}
        index={index}
        count={SLIDE_COUNT}
        select={select}
        onReserve={scrollToBooking}
        whatsappHref={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(t.common.whatsappMsg)}`}
      />
    </section>
  );
}
