"use client";

/**
 * Carrousel Hero d'accueil (3 slides) — effet de fond unifié.
 *
 * Transition entre les slides : un seul fondu enchaîné (opacité, 500 ms,
 * ease-in-out). Le visuel, le texte et les CTA changent ensemble : aucune
 * autre animation (ni zoom / Ken Burns, ni parallaxe, ni glissement, ni
 * flou de mouvement, ni lame de transition, ni reflet / halo / particules,
 * ni apparition lettre par lettre). Autoplay, indicateurs et barre de
 * progression restent inchangés ; `prefers-reduced-motion: reduce` coupe
 * toute transition (le diaporama se met alors en pause).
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
import { Check, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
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
import { HeroAirportLinkBar, HeroMobileCompactBar } from "./hero-booking-bar";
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

/** Seuil de swipe : 12 % de la largeur du héros (réactivité tactile à une main). */
const SWIPE_THRESHOLD_RATIO = 0.12;

const HERO1_KEY = "suv-rouge";
const HERO1_DESKTOP_MEDIA =
  "(min-width: 960px), (min-width: 640px) and (orientation: landscape)";
const HERO1_MOBILE_MEDIA =
  "(max-width: 639px), (max-width: 959px) and (orientation: portrait)";
/**
 * LCP DU HERO — la photo de la slide 1 est PEINTE, pas composée :
 *   · AVIF servi aux navigateurs qui l'annoncent (39,6 Ko en 720 px, contre
 *     80 Ko en WebP) et repli WebP transparent pour les autres ;
 *   · `sizes="100vw"` et un `srcset` à deux paliers mobiles : le téléphone ne
 *     télécharge jamais le fichier de bureau ;
 *   · couleur dominante extraite de la photo (#454a4f) en `background-color`
 *     du cadre : l'emplacement est déjà peint quand l'image arrive, et il ne
 *     reste jamais de trou blanc si elle tarde ;
 *   · `fetchpriority="high"` + `<picture>` sans `opacity: 0` initiale : rien
 *     ne retarde le départ du téléchargement ni la peinture.
 */
const HERO1_MOBILE_SRC = "/images/hero-mobile-genesis.webp";
const HERO1_MOBILE_AVIF_SRCSET =
  "/images/hero-mobile-genesis.avif 720w, /images/hero-mobile-genesis-1080.avif 1080w";
const HERO1_MOBILE_WEBP_SRCSET =
  "/images/hero-mobile-genesis.webp 720w";
/** Couleur dominante mesurée de la photo (sharp .stats().dominant) — pas une estimation. */
const HERO1_DOMINANT_HEX = "#454a4f";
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

const SLIDE_KEYS = [HERO1_KEY, "aeroport", "coming-soon"] as const;
const SLIDE_COUNT = SLIDE_KEYS.length;

/** Durée d'affichage d'une slide (ms) — rythme l'autoplay et la barre rouge. */
const SLIDE_DURATION_MS = 6500;

/** Durée du fondu enchaîné entre deux slides (ms) — opacité uniquement. */
const SLIDE_FADE_MS = 500;

/**
 * Diaporama du héros : un hook, une horloge requestAnimationFrame, aucune
 * librairie, aucun setInterval (logique, durées et autoplay intacts).
 */
/**
 * Chorégraphie du diaporama : une horloge requestAnimationFrame (aucun
 * setInterval) et les trois états `idle | active | leaving`.
 *
 * Séquence d'un changement de slide (`go`) :
 *   1. la slide entrante passe `active`, la sortante passe `leaving` ;
 *   2. les deux se croisent en opacité sur `SLIDE_FADE_MS` (CSS) : visuel,
 *      texte et CTA changent ensemble, sans effet additionnel ;
 *   3. la sortante repasse `idle` (masquée) à la fin du fondu ;
 *   4. `SLIDE_DURATION_MS` après l'échange, le slide suivant démarre.
 * Le premier chargement n'a aucune animation d'entrée.
 */
function useHeroChoreography(
  count: number,
  sectionRef: React.RefObject<HTMLElement | null>,
  externalPaused = false,
) {
  const [active, setActive] = useState(0);
  const [leaving, setLeaving] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  /** Pause décidée par l'utilisateur (bouton pause/lecture) : elle prime
      sur le survol / le focus, qui ne font que suspendre temporairement. */
  const [userPaused, setUserPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [tabHidden, setTabHidden] = useState(false);
  const [ready, setReady] = useState(false);
  const [mounted, setMounted] = useState<number[]>([0]);
  const activeRef = useRef(0);
  const elapsedRef = useRef(0);
  const fadeTimerRef = useRef<number | null>(null);
  /** Le focus était-il dans le hero au moment du changement de slide ?
      Si oui, il faut le replacer ensuite (voir l'effet sous `go`) : la
      slide sortante devient `inert` et le focus tomberait sinon sur
      `<body>`, ce qui couperait la navigation clavier (flèches). */
  const heroFocusRef = useRef(false);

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
    // L'autoplay ne dépend plus du `load` de toute la page : une ressource
    // lente hors hero (image eager sous le pli, transcodage à froid)
    // retardait — voire bloquait — le démarrage du diaporama sur
    // ordinateur. 300 ms après le montage, la première slide
    // (prioritaire) est en place : le décompte peut démarrer.
    const timer = window.setTimeout(() => setReady(true), 300);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    return () => {
      if (fadeTimerRef.current !== null) {
        window.clearTimeout(fadeTimerRef.current);
        fadeTimerRef.current = null;
      }
    };
  }, []);

  const setProgress = useCallback(
    (value: number) => {
      sectionRef.current?.style.setProperty("--hero-pill-progress", String(value));
    },
    [sectionRef],
  );

  /** Échange de slide : états (fondu croisé) et remise à zéro de l'horloge. */
  const go = useCallback(
    (next: number) => {
      const target = ((next % count) + count) % count;
      const previous = activeRef.current;
      heroFocusRef.current =
        sectionRef.current?.contains(document.activeElement) ?? false;
      activeRef.current = target;
      elapsedRef.current = 0;
      setProgress(0);
      if (previous !== target) {
        setLeaving(previous);
        if (fadeTimerRef.current !== null) {
          window.clearTimeout(fadeTimerRef.current);
        }
        fadeTimerRef.current = window.setTimeout(() => {
          fadeTimerRef.current = null;
          setLeaving((current) => (current === previous ? null : current));
        }, SLIDE_FADE_MS);
      }
      setActive(target);
      // Le visuel suivant est monté à l'avance : il a toute la durée de la
      // slide courante pour se charger, sans jamais retarder le LCP.
      setMounted((current) =>
        Array.from(new Set([...current, target, (target + 1) % count])),
      );
    },
    [count, setProgress],
  );

  /** Après un changement de slide, si le focus était dans le hero, on le
      replace sur le bouton pause/lecture de la nouvelle slide active :
      sans cela, la slide sortante devenant `inert`, le focus est perdu
      (`<body>`) et les flèches clavier ne répondent plus. Le bouton est
      le même sur les 3 slides, la navigation reprend immédiatement. */
  useEffect(() => {
    if (!heroFocusRef.current) return;
    heroFocusRef.current = false;
    sectionRef.current
      ?.querySelector<HTMLElement>(
        '.hero-slide[data-state="active"] .hero-slide__pause',
      )
      ?.focus({ preventScroll: true });
  }, [active, sectionRef]);

  const running =
    ready &&
    !reduced &&
    !paused &&
    !userPaused &&
    !externalPaused &&
    !tabHidden &&
    count > 1;

  useEffect(() => {
    if (!running) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = now - last;
      last = now;
      elapsedRef.current += dt;
      if (elapsedRef.current >= SLIDE_DURATION_MS) {
        elapsedRef.current = 0;
        go(activeRef.current + 1);
      }
      setProgress(Math.min(1, elapsedRef.current / SLIDE_DURATION_MS));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running, go, setProgress]);

  /** Montage initial : la slide courante et la suivante. */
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
    go,
    stateOf,
    setPaused,
    paused,
    userPaused,
    toggleUserPaused: useCallback(() => setUserPaused((v) => !v), []),
    tabHidden,
  };
}


function useHero1Preload() {
  // Un seul préchargement pour la vue mobile : l'AVIF (le plus léger) pour
  // les navigateurs qui l'annoncent, le WebP pour les autres. Les deux
  // `media` s'excluent, donc le fichier inutile n'est jamais demandé.
  preload(HERO1_MOBILE_SRC, {
    as: "image",
    imageSrcSet: HERO1_MOBILE_AVIF_SRCSET,
    imageSizes: "100vw",
    type: "image/avif",
    media: HERO1_MOBILE_MEDIA,
    fetchPriority: "high",
  });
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
  const {
    active: index,
    mounted,
    go,
    stateOf,
    setPaused,
    paused,
    userPaused,
    toggleUserPaused,
    tabHidden,
  } = useHeroChoreography(SLIDE_COUNT, heroRef, overlayPaused);

  const firstSlide = index === 0;
  const airportSlide = index === 1;
  const referenceSlide = index === 2;

  const s3 = t.hero.slide3Mobile;
  const mobile = t.hero.mobileFirst;

  const fleetPath = useMemo(() => localizedPath("/vehicules", locale), [locale]);
  const airportPath = useMemo(() => localizedPath("/aeroport", locale), [locale]);

  /**
   * Les visuels des slides 2 et 3 ne doivent JAMAIS concurrencer la photo du
   * LCP. Leur préchargement attend donc que la page soit chargée (événement
   * `load`, ou tout de suite si `load` est déjà passé) : sur un Android en
   * 4G, la photo du hero garde toute la bande passante des premières
   * secondes, et les autres visuels se préparent bien avant leur slide.
   */
  useEffect(() => {
    if (!airportSlide) return;
    let cancelled = false;
    const run = () => {
      if (cancelled) return;
      preload(HERO3_MOBILE_SRC, {
        as: "image",
        imageSrcSet: HERO3_MOBILE_SRCSET,
        imageSizes: "100vw",
        media: HERO1_MOBILE_MEDIA,
        fetchPriority: "low",
      });
    };
    // `load` passé (retour sur la page, cache chaud) : on prépare tout de suite.
    if (document.readyState === "complete") run();
    else window.addEventListener("load", run, { once: true });
    return () => {
      cancelled = true;
      window.removeEventListener("load", run);
    };
  }, [airportSlide]);

  /**
   * Swipe tactile : on ne fait que MESURER le geste (aucun suivi du doigt à
   * l'écran, aucune translation du visuel ni du texte) ; au relâchement,
   * au-delà du seuil, on passe simplement à la slide suivante ou précédente
   * — le fondu enchaîné CSS fait le reste.
   */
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
      setPaused(true);
    };
    const onTouchMove = (e: TouchEvent) => {
      if (!tracking || decided) return;
      const dx = e.touches[0].clientX - startX;
      const dy = e.touches[0].clientY - startY;
      if (Math.abs(dx) > 8 || Math.abs(dy) > 8) {
        decided = true;
        horizontal = Math.abs(dx) > Math.abs(dy);
        if (!horizontal) {
          tracking = false;
          setPaused(false);
        }
      }
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (!tracking) return;
      tracking = false;
      setPaused(false);
      if (!decided || !horizontal) {
        horizontal = false;
        return;
      }
      horizontal = false;
      const endX = e.changedTouches[0]?.clientX ?? startX;
      const dx = endX - startX;
      const rtl = document.documentElement.dir === "rtl";
      const threshold = Math.max(36, section.offsetWidth * SWIPE_THRESHOLD_RATIO);
      if (rtl ? dx > threshold : dx < -threshold) {
        go(index + 1);
      } else if (rtl ? dx < -threshold : dx > threshold) {
        go(index - 1 + SLIDE_COUNT);
      }
    };

    section.addEventListener("touchstart", onTouchStart, { passive: true });
    section.addEventListener("touchmove", onTouchMove, { passive: true });
    section.addEventListener("touchend", onTouchEnd, { passive: true });
    section.addEventListener("touchcancel", onTouchEnd, { passive: true });
    return () => {
      section.removeEventListener("touchstart", onTouchStart);
      section.removeEventListener("touchmove", onTouchMove);
      section.removeEventListener("touchend", onTouchEnd);
      section.removeEventListener("touchcancel", onTouchEnd);
    };
  }, [go, setPaused, index]);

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

  /** Bouton pause/lecture : le même nœud sur les 3 slides, dans la rangée
      des indicateurs. Il ne suspend l'autoplay que sur décision de
      l'utilisateur (le survol / le focus ne le réactivent pas). */
  const pauseControl = (
    <button
      type="button"
      className="hero-slide__pause"
      onClick={toggleUserPaused}
      aria-pressed={userPaused}
      aria-label={userPaused ? t.a11y.playAutoplay : t.a11y.pauseAutoplay}
    >
      {userPaused ? (
        <Play size={16} strokeWidth={2.4} aria-hidden="true" />
      ) : (
        <Pause size={16} strokeWidth={2.4} aria-hidden="true" />
      )}
    </button>
  );

  /** Villes de la ligne de lieux, réutilisées comme sous-titre de la barre
      lien de la slide aéroport (« Rabat-Salé · Casablanca »). */
  const airportCities = useMemo(
    () =>
      s3.location
        .split("·")
        .slice(0, 2)
        .map((part) => part.trim())
        .filter(Boolean)
        .join(" · "),
    [s3.location],
  );

  return (
    <section
      ref={heroRef}
      className="hero-slider relative isolate overflow-hidden bg-[hsl(var(--hero-bg))] text-white"
      role="region"
      aria-roledescription={t.a11y.carousel}
      aria-label={t.a11y.heroImages}
      data-active-slide={SLIDE_KEYS[index]}
      data-paused={paused || userPaused || overlayPaused || tabHidden ? "true" : undefined}
      style={{ "--hero-fade": `${SLIDE_FADE_MS}ms` } as CSSProperties}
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
        wordIn
        headingAs="h1"
        state={stateOf(0)}
        image={{
          src: HERO1_MOBILE_SRC,
          width: 720,
          height: 1280,
          mobileSrcSet: HERO1_MOBILE_WEBP_SRCSET,
          mobileMedia: HERO1_MOBILE_MEDIA,
          mobileWidth: 720,
          mobileHeight: 1280,
          // AVIF d'abord (39,6 Ko au lieu de 80 Ko) ; le WebP ci-dessus sert
          // de repli. Aucun navigateur ne télécharge les deux.
          formats: [
            {
              type: "image/avif",
              srcSet: HERO1_MOBILE_AVIF_SRCSET,
              media: HERO1_MOBILE_MEDIA,
              width: 720,
              height: 1280,
            },
          ],
          background: HERO1_DOMINANT_HEX,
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
        eyebrow={t.hero.eyebrow}
        desktopAlign="left"
        locationLine={s3.location}
        pills={commonPills}
        primaryCta={{
          label: t.hero.ctaPrimary,
          href: "#reservation",
          onClick: scrollToBooking,
        }}
        mobileBookingSlot={<HeroMobileCompactBar isActive={firstSlide} />}
        secondaryLink={{
          label: t.hero.ctaSecondary,
          href: fleetPath,
        }}
        indicators={indicators}
        pauseControl={pauseControl}
      />

      {/* Slide 2 — Aéroport */}
      <HeroSlideLayout
        slideKey="aeroport"
        chapterIndex={2}
        chapterTotal={SLIDE_COUNT}
        active={airportSlide}
        mounted={mounted.includes(1)}
        state={stateOf(1)}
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
        eyebrow={t.hero.airportSlide.eyebrow}
        desktopAlign="left"
        locationLine={s3.location}
        pills={commonPills}
        primaryCta={{
          label: airportT.form.title,
          href: `${airportPath}#arrivee`,
        }}
        mobileBookingSlot={
          <HeroAirportLinkBar
            href={`${airportPath}#arrivee`}
            title={airportT.form.title}
            subtitle={airportCities}
          />
        }
        secondaryLink={{
          label: airportT.page.seeSteps,
          href: `${airportPath}#parcours`,
        }}
        indicators={indicators}
        pauseControl={pauseControl}
      />

      {/* Slide 3 — SUV noir désert */}
      <HeroSlideLayout
        slideKey="coming-soon"
        chapterIndex={3}
        chapterTotal={SLIDE_COUNT}
        active={referenceSlide}
        mounted={mounted.includes(2)}
        reserveCarZone
        state={stateOf(2)}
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
        eyebrow={t.hero.tagline}
        desktopAlign="left"
        locationLine={s3.location}
        pills={commonPills}
        primaryCta={{
          label: t.hero.ctaPrimary,
          href: "#reservation",
          onClick: scrollToBooking,
        }}
        mobileBookingSlot={<HeroMobileCompactBar isActive={referenceSlide} />}
        secondaryLink={{
          label: t.hero.ctaSecondary,
          href: fleetPath,
        }}
        indicators={indicators}
        pauseControl={pauseControl}
      />

      {/* Flèches prev/next — ordinateur uniquement (CSS), discrètes, en bas
          à droite au-dessus de la barre de réservation. En RTL, les icônes
          s'inversent (`rtl-flip`) et les touches clavier sont déjà inversées. */}
      <div className="hero-slider__nav" role="group" aria-label={t.a11y.heroImages}>
        <button
          type="button"
          className="hero-slider__nav-btn"
          onClick={() => go(index - 1 + SLIDE_COUNT)}
          aria-label={t.a11y.previousSlide}
        >
          <ChevronLeft className="rtl-flip" size={20} strokeWidth={2.2} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="hero-slider__nav-btn"
          onClick={() => go(index + 1)}
          aria-label={t.a11y.nextSlide}
        >
          <ChevronRight className="rtl-flip" size={20} strokeWidth={2.2} aria-hidden="true" />
        </button>
      </div>

      {/* Indicateur de défilement indépendant des slides (zéro ré-animation au changement de slide) */}
      <HeroScrollCue />
    </section>
  );
}
