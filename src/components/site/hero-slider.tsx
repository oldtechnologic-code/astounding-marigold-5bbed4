"use client";

import Link from "next/link";
import { getImageProps } from "next/image";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type MouseEvent as ReactMouseEvent,
} from "react";
import { ArrowRight } from "lucide-react";
import { useI18n } from "@/components/site/i18n-provider";
// Visuels déjà présents dans le dépôt (aucune nouvelle image) :
//   01 — Rabat, calandre d'une berline grise (Unsplash, HamZa NOUASRIA) ;
//   02 — famille sur la plage (photo fournie par le client) ;
//   03 — Rabat, feu arrière rouge dans l'avenue.
import bg01Mobile from "@public/hero-rabat-01-mobile.webp";
import bg01Desktop from "@public/hero-rabat-01-wide.webp";
import bg02Mobile from "@public/hero-famille-mobile.webp";
import bg02Desktop from "@public/hero-famille-wide.webp";
import bg03Mobile from "@public/hero-sunset-fleet-mobile.webp";
import bg03Desktop from "@public/hero-sunset-fleet-wide.webp";

/** Temps d'affichage d'un visuel (ms). */
const HERO_INTERVAL_MS = 5000;

const SLIDES = [
  {
    key: "rabat-berline",
    mobile: bg01Mobile,
    desktop: bg01Desktop,
    position: "object-[50%_55%] lg:object-[50%_45%]",
    alt: "Calandre d'une berline grise garée dans une rue de Rabat",
    altAr: "واجهة سيارة سيدان رمادية متوقفة في أحد شوارع الرباط",
  },
  {
    key: "famille",
    mobile: bg02Mobile,
    desktop: bg02Desktop,
    // Mobile : le titre occupe le haut (ciel), la famille reste libre.
    position: "object-[50%_100%] lg:object-[42%_50%]",
    alt: "Une famille joue sur une plage : le père soulève sa fille, la mère ouvre les bras, à côté d'un SUV blanc",
    altAr: "عائلة تلهو على الشاطئ: الأب يرفع ابنته والأم تفتح ذراعيها بجانب سيارة دفع رباعي بيضاء",
  },
  {
    key: "flotte-coucher-soleil",
    mobile: bg03Mobile,
    desktop: bg03Desktop,
    // Mobile : recadrage portrait déjà centré sur la BMW noire (à gauche).
    position: "object-[0%_50%] lg:object-[50%_50%]",
    alt: "Une file de berlines BMW alignées sur une route au coucher du soleil, la berline noire au premier plan",
    altAr: "صف من سيارات بي إم دبليو سيدان على طريق عند الغروب، والسيارة السوداء في المقدمة",
  },
] as const;

/** Art direction : un seul fichier téléchargé selon le format (portrait / paysage). */
function sources(index: number) {
  const slide = SLIDES[index];
  const common = { alt: slide.alt, sizes: "100vw", quality: 74 };
  const desktop = getImageProps({ ...common, src: slide.desktop });
  const mobile = getImageProps({ ...common, src: slide.mobile });
  return {
    desktop: desktop.props.srcSet,
    mobile: mobile.props.srcSet,
    fallback: mobile.props.src,
  };
}

/**
 * Diaporama du héros : un hook, un intervalle, aucune librairie.
 *  - rotation toutes les 5 s, fondu d'opacité de 1 s (voir `.hero-slider__slide`) ;
 *  - aucune rotation sous `prefers-reduced-motion` ni onglet masqué ;
 *  - pause au survol et au focus clavier ;
 *  - seule l'image SUIVANTE est montée (donc téléchargée) à l'avance.
 */
function useHeroSlideshow(count: number) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [tabHidden, setTabHidden] = useState(false);
  const [idle, setIdle] = useState(false);
  const [mounted, setMounted] = useState<number[]>([0]);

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

  const running = idle && !reduced && !paused && !tabHidden && count > 1;
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % count), HERO_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [running, count, index]);

  const select = useCallback((next: number) => {
    setMounted((cur) => Array.from(new Set([...cur, next])));
    setIndex(next);
  }, []);

  return { index, mounted, select, setPaused, reduced };
}

export function HeroSlider() {
  const { t, locale } = useI18n();
  const { index, mounted, select, setPaused } = useHeroSlideshow(SLIDES.length);
  const plates = useMemo(() => SLIDES.map((_, i) => sources(i)), []);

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
      className="hero-slider relative isolate overflow-hidden bg-[#1a1416] text-white"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="hero-slider__media" aria-hidden={undefined}>
        {SLIDES.map((slide, i) => {
          if (!mounted.includes(i)) return null;
          const active = i === index;
          return (
            <div
              key={slide.key}
              className="hero-slider__slide"
              data-active={active ? "true" : "false"}
              aria-hidden={active ? undefined : "true"}
            >
              <picture>
                <source media="(min-width: 1024px)" srcSet={plates[i].desktop} sizes="100vw" />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={plates[i].fallback}
                  srcSet={plates[i].mobile}
                  sizes="100vw"
                  alt={locale === "ar" ? slide.altAr : slide.alt}
                  width={896}
                  height={1200}
                  decoding="async"
                  loading={i === 0 ? "eager" : "lazy"}
                  fetchPriority={i === 0 ? "high" : "low"}
                  className={`absolute inset-0 h-full w-full object-cover ${slide.position}`}
                />
              </picture>
            </div>
          );
        })}
      </div>

      {/* Voile de lisibilité : 35 % en haut → 60 % en bas. Aucun flou. */}
      <div className="hero-slider__overlay" aria-hidden="true" />

      <div className="hero-slider__content relative z-20 mx-auto flex w-full max-w-7xl flex-col justify-between px-4 sm:px-6 lg:px-8 xl:px-10 2xl:max-w-[90rem] 2xl:px-12">
        {/* Titre FIXE : seules les images changent. */}
        <h1 className="hero-slider__title font-display tracking-display">{t.hero.subtitle}</h1>

        <div className="hero-slider__lower">
          <p className="hero-slider__sub">{t.hero.sliderSub}</p>
          <div className="hero-slider__actions">
            <a href="#reservation" onClick={scrollToBooking} className="btn-satin btn-main btn-main--on-dark hero-slider__cta">
              {t.hero.ctaPrimary}
              <ArrowRight className="rtl-flip h-4 w-4" strokeWidth={2.4} aria-hidden="true" />
            </a>
            <Link href="/vehicules" className="hero-slider__link">
              {t.hero.ctaSecondary}
              <ArrowRight className="rtl-flip h-3.5 w-3.5" strokeWidth={2.2} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>

      <div
        className="hero-slider__dots"
        role="group"
        aria-label={locale === "ar" ? "صور الواجهة" : "Visuels du héros"}
      >
        {SLIDES.map((slide, i) => (
          <button
            key={slide.key}
            type="button"
            className="hero-slider__dot"
            data-active={i === index ? "true" : "false"}
            aria-label={
              locale === "ar" ? `الصورة ${i + 1} من ${SLIDES.length}` : `Visuel ${i + 1} sur ${SLIDES.length}`
            }
            aria-pressed={i === index}
            onClick={() => select(i)}
          />
        ))}
      </div>
    </section>
  );
}
