"use client";

import Link from "next/link";
import { preload } from "react-dom";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
} from "react";
import { ArrowRight } from "lucide-react";
import { useI18n } from "@/components/site/i18n-provider";
import { Eyebrow } from "@/components/site/eyebrow";
import { WhatsAppGlyph } from "@/components/site/whatsapp-glyph";
// Visuels du diaporama :
//   01 — voiture rouge : SUV Mercedes-AMG GTS en studio (≥ 640 px) /
//        SUV Genesis rouge, route de montagne au coucher du soleil,
//        en portrait (< 640 px), voir HERO1_SRCSET / HERO1_MOBILE_SRC ;
//   02 — voyage en famille, voiture rouge au bord de la mer (hero-slide-2.webp) ;
//   03 — « Coming soon » : trois voitures dans la pénombre, phares allumés
//        (public/images/hero-coming-soon*.webp, voir COMING_SOON_SRCSET).
import { RentalHeroContent } from "./rental-hero-content";
import { HeroPills } from "./hero-pills";
import { HeroLine } from "./hero-line";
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

const SLIDES = [
  {
    key: "famille",
    src: "/hero-slide-2.webp",
    width: 864,
    height: 1536,
  },
] as const;

/** Visuel 03 « Coming soon » : il a SON propre contenu (voir `ComingSoonContent`).
 *  Art direction : BMW X5 en paysage (≥ 1024 px) / en portrait (mobile). */
const COMING_SOON_KEY = "coming-soon";
const COMING_SOON_INDEX = SLIDES.length + 1;
const COMING_SOON_SRCSET_WIDE = [
  "/images/hero-coming-soon-bmw-1280.webp 1280w",
  "/images/hero-coming-soon-bmw-1920.webp 1920w",
  "/images/hero-coming-soon-bmw-2560.webp 2560w",
].join(", ");
// Portrait 9:16 : la BMW entière est dans la bande centrale, fond flouté autour.
const COMING_SOON_SRCSET_MOBILE = [
  "/images/hero-coming-soon-bmw-portrait-640.webp 640w",
  "/images/hero-coming-soon-bmw-portrait-828.webp 828w",
  "/images/hero-coming-soon-bmw-portrait-1080.webp 1080w",
  "/images/hero-coming-soon-bmw-portrait-1440.webp 1440w",
].join(", ");
/** Même numéro WhatsApp que le bouton flottant du site. */
const WHATSAPP_NUMBER = (process.env.NEXT_PUBLIC_WHATSAPP || "+212661412759").replace(/[^0-9]/g, "");

const SLIDE_KEYS = [HERO1_KEY, ...SLIDES.map((slide) => slide.key), COMING_SOON_KEY];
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
  const comingSoon = index === COMING_SOON_INDEX;
  const familySlide = index === 1;
  const cs = t.hero.comingSoon;
  const waHref = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(cs.whatsappMsg)}`;
  const firstSlide = index === 0;

  /* Ref sur le dernier span (dernière ligne) du titre de la slide 3,
   * pour mesurer sa largeur et placer la marche juste après la fin du texte. */
  const csTitleRef = useRef<HTMLSpanElement>(null);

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
      className="hero-slider relative isolate overflow-hidden bg-[#1a1416] text-white"
      role="region"
      aria-roledescription={t.a11y.carousel}
      aria-label={t.a11y.heroImages}
      data-coming-soon={comingSoon ? "true" : undefined}
      data-first-slide={firstSlide ? "true" : undefined}
      data-family-slide={familySlide ? "true" : undefined}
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
              className="hero-slider__slide hero-slide--2"
              data-active={active ? "true" : "false"}
              aria-hidden={active ? undefined : "true"}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- fichier hero WebP fourni, déjà optimisé */}
              <img
                src={slide.src}
                alt={t.hero.slide2Alt}
                width={slide.width}
                height={slide.height}
                decoding="async"
                loading="lazy"
                fetchPriority="low"
                className="absolute inset-0 h-full w-full object-cover"
              />
            </div>
          );
        })}
        {mounted.includes(COMING_SOON_INDEX) && (
          <div
            key={COMING_SOON_KEY}
            className="hero-slider__slide hero-slide--3"
            data-active={comingSoon ? "true" : "false"}
            aria-hidden={comingSoon ? undefined : "true"}
          >
            <picture>
              <source media="(min-width: 1024px), (orientation: landscape)" srcSet={COMING_SOON_SRCSET_WIDE} sizes="100vw" width={2560} height={1440} />
              {/* eslint-disable-next-line @next/next/no-img-element -- srcset WebP déjà optimisé */}
              <img
                src="/images/hero-coming-soon-bmw-portrait-828.webp"
                srcSet={COMING_SOON_SRCSET_MOBILE}
                sizes="100vw"
                alt={cs.alt}
                width={1440}
                height={2560}
                loading="lazy"
                decoding="async"
                className="hero-cs__img absolute inset-0 h-full w-full object-cover"
              />
            </picture>
          </div>
        )}
      </div>

      {/* Voile de lisibilité : 35 % en haut → 60 % en bas. Aucun flou.
          Retiré sur le visuel 03 (photo déjà sombre, voir premium-v2.css). */}
      <div className="hero-slider__overlay" aria-hidden="true" />
      {/* Visuel 01 : pas de voile global, seulement un dégradé léger hors voiture. */}
      <div className="hero-s1__shade" aria-hidden="true" />

      <RentalHeroContent
        firstSlide={firstSlide}
        familySlide={familySlide}
        inactive={comingSoon}
        index={index}
        count={SLIDE_COUNT}
        select={select}
        onReserve={scrollToBooking}
        whatsappHref={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(t.common.whatsappMsg)}`}
      />

      {/* Visuel 03 « Coming soon » : kicker + titre AU-DESSUS des voitures,
          texte + boutons EN DESSOUS (bande 37–57 % de la photo laissée libre). */}
      <div
        className="hero-slider__content hero-slider__layer hero-cs absolute inset-0 z-20 mx-auto flex w-full max-w-7xl flex-col justify-between px-4 sm:px-6 lg:px-8 xl:px-10 2xl:max-w-[90rem] 2xl:px-12"
        data-active={comingSoon ? "true" : "false"}
        inert={!comingSoon}
      >
        <div className="hero-cs__upper relative">
          <Eyebrow tone="dark" className="hero-cs__kicker">{cs.kicker}</Eyebrow>
          <p className="hero-slider__title hero-cs__title font-display tracking-display">
            <span>{cs.title}</span>
            <span ref={csTitleRef} className="hero-cs__accent" style={{ display: "inline-block" }}>{cs.titleAccent}</span>
          </p>
          {/* Trait rouge animé : ancré sous la dernière ligne du titre. */}
          <HeroLine
            restartKey={comingSoon ? "hero-line-3-active" : "hero-line-3-inactive"}
            lineAnchor="title"
            titleRef={csTitleRef}
          />
        </div>
        <div className="hero-slider__lower">
          {/* Pastilles du carrousel : en bas à gauche, au-dessus du texte. */}
          <HeroPills index={index} count={SLIDE_COUNT} select={select} />
          <p className="hero-slider__sub">{cs.text}</p>
          <div className="hero-slider__actions">
            <a href={waHref} target="_blank" rel="noopener noreferrer" className="hero-cs__cta">
              <WhatsAppGlyph className="h-5 w-5 shrink-0" />
              {cs.cta}
            </a>
            <Link href="/vehicules" className="hero-slider__link">
              {t.hero.ctaSecondary}
              <ArrowRight className="rtl-flip h-3.5 w-3.5" strokeWidth={2.2} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
