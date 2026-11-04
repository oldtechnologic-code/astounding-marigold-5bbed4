"use client";

/**
 * CARROUSEL DU HERO D'ACCUEIL — TROIS SLIDES, UN SEUL ÉCRAN
 * ------------------------------------------------------------
 * Restauré depuis la version à trois slides (`hero-slider.tsx`,
 * `hero-slide-layout.tsx`, `hero-pills.tsx`, `hero-scroll-cue.tsx` de
 * `6780a79^`), puis réécrit en composant autonome pour la base actuelle :
 *
 *   · slide 01 — « Louez simplement. Conduisez sereinement. » (route au
 *     coucher du soleil), chargée en priorité (LCP, `fetchpriority=high`) ;
 *   · slide 02 — « Atterrissez. Prenez les clés. » (livraison aéroport) ;
 *   · slide 03 — « Découvrez le Maroc. Prenez la route. » (SUV dans les
 *     dunes), mot d'accent « route. » en italique rouge souligné.
 *
 * Commun aux trois slides : compteur « 01 / 03 » entre ses deux filets,
 * ligne de lieu, pastilles tarifaires, carte blanche de réservation
 * (`HeroMobileCompactBar`, rouverte dans la feuille existante), bouton
 * WhatsApp rond — entièrement statique, aucun halo — et lien « Voir la
 * flotte → ». Sous les slides : trois points de progression dont le point
 * actif est une barre rouge qui se remplit au rythme de l'autoplay, puis
 * l'indicateur « Découvrir ».
 *
 * COMPORTEMENT
 *   · autoplay 6,5 s, fondu enchaîné ; `img.decode()` est attendu avant de
 *     basculer (aucun flash de pixels non décodés) ;
 *   · balayage tactile horizontal, pause pendant le toucher ;
 *   · clic sur un point → slide correspondante ; boucle infinie ;
 *   · survol, focus et onglet caché mettent l'autoplay en pause ;
 *   · `prefers-reduced-motion` : pas d'autoplay, pas de zoom, pas de
 *     remplissage animé — un fondu rapide de 160 ms ;
 *   · RTL : sens du balayage, des flèches clavier et du remplissage
 *     inversés, textes isolés en `dir="auto"`.
 *
 * Aucune dépendance ajoutée, aucun flou ni `backdrop-filter` sur les
 * photos (décision de lisibilité conservée).
 */

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import Link from "next/link";
import { ArrowRight, Check, ChevronDown, MapPin } from "lucide-react";
import { useI18n } from "@/components/site/i18n-provider";
import { HeroMobileCompactBar } from "@/components/site/hero-booking-bar";
import { WhatsAppGlyph } from "@/components/site/whatsapp-glyph";
import { airportTranslations } from "@/data/airports";
import { fill } from "@/lib/messages";
import { localizedPath } from "@/lib/i18n-routing";
import "./hero-carousel.css";

/** Durée d'affichage d'une slide (identique à l'ancien carrousel). */
const SLIDE_DURATION = 6500;
/** Seuil de balayage : 12 % de la largeur du hero (une main). */
const SWIPE_THRESHOLD_RATIO = 0.12;

type HeroSlideId = "location" | "aeroport" | "maroc";

interface HeroSlideSpec {
  id: HeroSlideId;
  title1: string;
  title2: string;
  /** Dernier mot du titre 2 mis en accent (italique rouge souligné). */
  accentLastWord?: boolean;
  location: string;
  alt: string;
  image: {
    src: string;
    width: number;
    height: number;
    /** Variante panoramique (≥ 768 px) — même photo, cadrage large. */
    wideSrc?: string;
    wideWidth?: number;
    wideHeight?: number;
    /** Cadrage `object-position` mobile / ordinateur. */
    pos: string;
    posWide: string;
  };
}

/** Numéro de scène « 01 » sur « 03 » (compteur du hero). */
function sceneNumber(index: number, total: number): string {
  return String(index + 1).padStart(2, "0");
}

/** Sépare le dernier mot d'une phrase pour l'accent éditorial. */
function splitAccentWord(raw: string): { prefix: string; accent: string } {
  const sentence = raw.trim();
  const lastSpace = sentence.lastIndexOf(" ");
  if (lastSpace === -1) return { prefix: "", accent: sentence };
  return {
    prefix: sentence.slice(0, lastSpace + 1),
    accent: sentence.slice(lastSpace + 1),
  };
}

export function HomeHeroCarousel() {
  const { t, locale } = useI18n();
  const airportT = airportTranslations[locale];

  const rootRef = useRef<HTMLElement | null>(null);
  const imgRefs = useRef<(HTMLImageElement | null)[]>([]);
  const indexRef = useRef(0);

  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [hidden, setHidden] = useState(false);
  /** Slides 02 et 03 : images montées en différé (hors du chemin LCP). */
  const [deferredReady, setDeferredReady] = useState(false);

  const slides = useMemo<HeroSlideSpec[]>(() => {
    const location = t.hero.slide3Mobile.location;
    return [
      {
        id: "location",
        title1: t.hero.rentalSlide.title1,
        title2: t.hero.rentalSlide.title2,
        location,
        alt: t.hero.slide1Alt,
        image: {
          src: "/images/hero/slide-1-mobile.webp",
          width: 896,
          height: 1200,
          wideSrc: "/images/hero/slide-1-wide.webp",
          wideWidth: 1920,
          wideHeight: 1080,
          pos: "62% 58%",
          posWide: "52% 56%",
        },
      },
      {
        id: "aeroport",
        title1: t.hero.airportSlide.title1,
        title2: t.hero.airportSlide.title2,
        location,
        alt: airportT.page.heroAlt,
        image: {
          src: "/travel-airport-rabat-sale.jpg",
          width: 1200,
          height: 1200,
          pos: "50% 46%",
          posWide: "50% 42%",
        },
      },
      {
        id: "maroc",
        title1: t.hero.slide3Mobile.title1,
        title2: t.hero.slide3Mobile.title2,
        accentLastWord: true,
        location: t.hero.slide3Mobile.location,
        alt: t.hero.slide3Mobile.alt,
        image: {
          src: "/images/hero/slide-3-mobile.webp",
          width: 736,
          height: 1308,
          pos: "50% 42%",
          posWide: "50% 38%",
        },
      },
    ];
  }, [
    airportT.page.heroAlt,
    t.hero.airportSlide.title1,
    t.hero.airportSlide.title2,
    t.hero.rentalSlide.title1,
    t.hero.rentalSlide.title2,
    t.hero.slide1Alt,
    t.hero.slide3Mobile.alt,
    t.hero.slide3Mobile.location,
    t.hero.slide3Mobile.title1,
    t.hero.slide3Mobile.title2,
  ]);

  const total = slides.length;
  const fleetPath = useMemo(() => localizedPath("/vehicules", locale), [locale]);

  const whatsappHref = useMemo(() => {
    const raw = (process.env.NEXT_PUBLIC_WHATSAPP || "+212661412759").replace(/[^\d]/g, "");
    return `https://wa.me/${raw}?text=${encodeURIComponent(t.common.whatsappMsg)}`;
  }, [t.common.whatsappMsg]);

  /* ---------------------------------------------
     1. PRÉFÉRENCES ET VISIBILITÉ
     --------------------------------------------- */
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener?.("change", sync);
    return () => mq.removeEventListener?.("change", sync);
  }, []);

  useEffect(() => {
    const sync = () => setHidden(document.hidden);
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, []);

  /* Les deux visuels suivants n'entrent dans le document qu'après la
     première peinture : l'image du LCP reste seule sur le chemin critique. */
  useEffect(() => {
    const idle = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    const arm = () => setDeferredReady(true);
    const id = idle.requestIdleCallback
      ? idle.requestIdleCallback(arm, { timeout: 2500 })
      : window.setTimeout(arm, 1200);
    return () => {
      if (idle.cancelIdleCallback) idle.cancelIdleCallback(id);
      else window.clearTimeout(id);
    };
  }, []);

  /* ---------------------------------------------
     2. CHANGEMENT DE SLIDE (decode() D'ABORD)
     --------------------------------------------- */
  const go = useCallback((target: number) => {
    // Une bascule manuelle peut précéder le montage différé : on monte
    // alors les visuels restants pour que `decode()` ait quelque chose à
    // attendre.
    setDeferredReady(true);
    const count = slides.length;
    const next = ((target % count) + count) % count;
    if (next === indexRef.current) return;

    const apply = () => {
      indexRef.current = next;
      setIndex(next);
    };

    const root = rootRef.current;
    root?.style.setProperty("--hhc-progress", "0");

    const img = imgRefs.current[next];
    if (img && typeof img.decode === "function") {
      img
        .decode()
        .catch(() => undefined)
        .then(() => {
          apply();
        });
      return;
    }
    apply();
  }, [slides.length]);

  const select = useCallback((next: number) => go(next), [go]);

  /* ---------------------------------------------
     3. AUTOPLAY — une horloge requestAnimationFrame
     --------------------------------------------- */
  const running = !reduced && !paused && !hidden && total > 1;

  useEffect(() => {
    if (!running) return;
    const root = rootRef.current;
    let raf = 0;
    let start = performance.now();

    const step = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / SLIDE_DURATION);
      root?.style.setProperty("--hhc-progress", progress.toFixed(4));
      if (progress >= 1) {
        start = now;
        go(indexRef.current + 1);
      }
      raf = window.requestAnimationFrame(step);
    };

    raf = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(raf);
      root?.style.setProperty("--hhc-progress", "0");
    };
  }, [go, index, running]);

  /* ---------------------------------------------
     4. BALAYAGE TACTILE — pause pendant le toucher
     --------------------------------------------- */
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    let startX = 0;
    let startY = 0;
    let tracking = false;
    let axis: "x" | "y" | null = null;

    const onStart = (event: TouchEvent) => {
      if (event.touches.length !== 1) return;
      startX = event.touches[0].clientX;
      startY = event.touches[0].clientY;
      tracking = true;
      axis = null;
      root.dataset.dragging = "true";
      setPaused(true);
    };

    const onMove = (event: TouchEvent) => {
      if (!tracking) return;
      const dx = event.touches[0].clientX - startX;
      const dy = event.touches[0].clientY - startY;
      if (!axis && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) {
        axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
        if (axis === "y") {
          tracking = false;
          delete root.dataset.dragging;
          setPaused(false);
          return;
        }
      }
      if (axis !== "x") return;
      if (event.cancelable) event.preventDefault();
      const shift = Math.round(Math.tanh(dx / 160) * 22 * 100) / 100;
      root.style.setProperty("--hhc-drag", `${shift}px`);
    };

    const onEnd = (event: TouchEvent) => {
      if (!tracking) return;
      tracking = false;
      delete root.dataset.dragging;
      root.style.removeProperty("--hhc-drag");
      setPaused(false);
      if (!axis) return;
      axis = null;
      const endX = event.changedTouches[0]?.clientX ?? startX;
      const dx = endX - startX;
      const rtl = document.documentElement.dir === "rtl";
      const threshold = Math.max(36, root.offsetWidth * SWIPE_THRESHOLD_RATIO);
      if (rtl ? dx > threshold : dx < -threshold) go(indexRef.current + 1);
      else if (rtl ? dx < -threshold : dx > threshold) go(indexRef.current - 1);
    };

    root.addEventListener("touchstart", onStart, { passive: true });
    root.addEventListener("touchmove", onMove, { passive: false });
    root.addEventListener("touchend", onEnd, { passive: true });
    root.addEventListener("touchcancel", onEnd, { passive: true });
    return () => {
      root.removeEventListener("touchstart", onStart);
      root.removeEventListener("touchmove", onMove);
      root.removeEventListener("touchend", onEnd);
      root.removeEventListener("touchcancel", onEnd);
    };
  }, [go]);

  /* L'indicateur « Découvrir » s'efface dès le premier défilement. */
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let frame = 0;
    const sync = () => {
      frame = 0;
      if (window.scrollY > 8) root.dataset.scrolled = "true";
      else delete root.dataset.scrolled;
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

  /* ---------------------------------------------
     5. CLAVIER — flèches, sens de lecture respecté
     --------------------------------------------- */
  const onKeyDown = (event: ReactKeyboardEvent<HTMLElement>) => {
    const rtl = document.documentElement.dir === "rtl";
    const nextKey = rtl ? "ArrowLeft" : "ArrowRight";
    const prevKey = rtl ? "ArrowRight" : "ArrowLeft";
    if (event.key === nextKey) {
      event.preventDefault();
      go(indexRef.current + 1);
    } else if (event.key === prevKey) {
      event.preventDefault();
      go(indexRef.current - 1);
    }
  };

  const scrollToNextSection = useCallback(() => {
    const target = document.getElementById("reservation");
    if (!target) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    if (window.location.hash !== "#reservation") {
      window.history.pushState(null, "", "#reservation");
    }
  }, []);

  const pills = (
    <>
      <span className="hhc__pill" dir="auto">
        {t.hero.mobileFirst.from}{" "}
        <strong className="hhc__pill-price">300 {t.common.mad}</strong>{" "}
        <span className="hhc__pill-unit">{t.hero.mobileFirst.perDay}</span>
      </span>
      <span className="hhc__pill hhc__pill--plain">
        <Check size={13} strokeWidth={2.6} aria-hidden="true" />
        <span dir="auto">{t.hero.mobileFirst.noCard}</span>
      </span>
    </>
  );

  return (
    <section
      ref={rootRef}
      className="hhc"
      data-hero-root=""
      data-hero-carousel=""
      data-active-slide={slides[index]?.id}
      role="region"
      aria-roledescription={t.a11y.carousel}
      aria-labelledby="home-hero-title"
      style={{ "--hhc-progress": 0 } as CSSProperties}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") setPaused(true);
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") setPaused(false);
      }}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onKeyDown={onKeyDown}
    >
      {/* 1 · LES TROIS PHOTOGRAPHIES — fondu enchaîné, aucun flou. */}
      <div className="hhc__media-stack" aria-hidden="true">
        {slides.map((slide, i) => {
          const mounted = i === 0 || deferredReady;
          return (
            <div
              key={slide.id}
              className="hhc__media"
              data-active={i === index ? "true" : "false"}
              data-zoom={reduced ? "off" : i === index ? "on" : "off"}
              style={
                {
                  "--hhc-pos": slide.image.pos,
                  "--hhc-pos-wide": slide.image.posWide,
                } as CSSProperties
              }
            >
              {mounted ? (
                <picture>
                  {slide.image.wideSrc ? (
                    <source
                      media="(min-width: 768px)"
                      srcSet={slide.image.wideSrc}
                      width={slide.image.wideWidth}
                      height={slide.image.wideHeight}
                    />
                  ) : null}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    ref={(node) => {
                      imgRefs.current[i] = node;
                    }}
                    src={slide.image.src}
                    alt=""
                    width={slide.image.width}
                    height={slide.image.height}
                    loading={i === 0 ? "eager" : "lazy"}
                    fetchPriority={i === 0 ? "high" : undefined}
                    decoding="async"
                    className="hhc__img"
                  />
                </picture>
              ) : null}
            </div>
          );
        })}
      </div>

      {/* 2 · VOILES DE LISIBILITÉ — aucun `backdrop-filter`. */}
      <div className="hhc__scrim" aria-hidden="true" />

      {/* 3 · CONTENU — une pile de slides, un seul exemplaire visible. */}
      <div className="hhc__inner">
        <div className="hhc__stack">
          {slides.map((slide, i) => {
            const active = i === index;
            const Heading = i === 0 ? "h1" : "p";
            const accent = slide.accentLastWord ? splitAccentWord(slide.title2) : null;
            return (
              <article
                key={slide.id}
                className="hhc__slide"
                data-active={active ? "true" : "false"}
                aria-hidden={active ? undefined : "true"}
                inert={!active}
                role="group"
                aria-roledescription={t.a11y.slide}
                aria-label={fill(t.a11y.heroImageN, { n: i + 1, total })}
              >
                <div className="hhc__copy">
                  <p className="hhc__chapter" aria-hidden="true">
                    <span className="hhc__chapter-rule" />
                    <span className="hhc__chapter-num">
                      <strong>{sceneNumber(i, total)}</strong>
                      <span className="hhc__chapter-sep">/</span>
                      <span>{String(total).padStart(2, "0")}</span>
                    </span>
                    <span className="hhc__chapter-rule" />
                  </p>

                  <Heading
                    id={i === 0 ? "home-hero-title" : undefined}
                    className="hhc__title"
                    dir="auto"
                  >
                    <span className="hhc__line">{slide.title1}</span>
                    <span className="hhc__line">
                      {accent ? (
                        <>
                          {accent.prefix}
                          <em className="hhc__accent">{accent.accent}</em>
                        </>
                      ) : (
                        slide.title2
                      )}
                    </span>
                  </Heading>
                </div>

                <div className="hhc__lower">
                  <p className="hhc__location">
                    <MapPin size={13} strokeWidth={2.2} aria-hidden="true" />
                    <span dir="auto">{slide.location}</span>
                  </p>

                  <div className="hhc__pills">{pills}</div>

                  <div className="hhc__booking">
                    <HeroMobileCompactBar />
                  </div>

                  <div className="hhc__actions">
                    <a
                      className="hhc__whatsapp"
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={t.hero.mobileFirst.whatsappLabel}
                    >
                      <WhatsAppGlyph className="hhc__whatsapp-glyph" />
                    </a>

                    <Link className="hhc__fleet" href={fleetPath}>
                      <span dir="auto">{t.hero.ctaSecondary}</span>
                      <ArrowRight
                        className="hhc__fleet-arrow rtl-flip"
                        size={15}
                        strokeWidth={2.2}
                        aria-hidden="true"
                      />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* 4 · POINTS DE PROGRESSION + « DÉCOUVRIR ». */}
        <div className="hhc__foot">
          <div className="hhc__dots" role="group" aria-label={t.a11y.heroImages}>
            {slides.map((slide, i) => (
              <button
                key={slide.id}
                type="button"
                className="hhc__dot"
                data-active={i === index ? "true" : "false"}
                aria-current={i === index ? "true" : undefined}
                aria-label={fill(t.a11y.heroImageN, { n: i + 1, total })}
                onClick={() => select(i)}
              >
                <span className="hhc__dot-track" aria-hidden="true">
                  <span className="hhc__dot-fill" />
                </span>
              </button>
            ))}
          </div>

          <button
            type="button"
            className="hhc__cue"
            aria-label={t.hero.scrollCue.ariaLabel}
            onClick={scrollToNextSection}
          >
            <span className="hhc__cue-circle" aria-hidden="true">
              <ChevronDown size={15} strokeWidth={2.2} />
            </span>
            <span className="hhc__cue-label">{t.hero.scrollCue.label}</span>
          </button>
        </div>
      </div>

      {/* Sentinelle observée par la navigation et la pilule mobile. */}
      <span className="hero-sentinel" data-hero-sentinel="" aria-hidden="true" />
    </section>
  );
}
