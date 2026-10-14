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
import { Eyebrow } from "@/components/site/eyebrow";
import { WhatsAppGlyph } from "@/components/site/whatsapp-glyph";
// Visuels du diaporama :
//   01 — Rabat, calandre d'une berline grise (Unsplash, HamZa NOUASRIA) ;
//   02 — famille sur la plage (photo fournie par le client) ;
//   03 — « Coming soon » : trois voitures dans la pénombre, phares allumés
//        (public/images/hero-coming-soon*.webp, voir COMING_SOON_SRCSET).
import bg01Mobile from "@public/hero-rabat-01-mobile.webp";
import bg01Desktop from "@public/hero-rabat-01-wide.webp";
import bg02Mobile from "@public/hero-famille-mobile.webp";
import bg02Desktop from "@public/hero-famille-wide.webp";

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
] as const;

/** Visuel 03 « Coming soon » : il a SON propre contenu (voir `ComingSoonContent`). */
const COMING_SOON_KEY = "coming-soon";
const COMING_SOON_INDEX = SLIDES.length;
const COMING_SOON_SRCSET = [
  "/images/hero-coming-soon-828.webp 828w",
  "/images/hero-coming-soon-1280.webp 1280w",
  "/images/hero-coming-soon-1920.webp 1920w",
  "/images/hero-coming-soon.webp 2560w",
].join(", ");
/** Même numéro WhatsApp que le bouton flottant du site. */
const WHATSAPP_NUMBER = (process.env.NEXT_PUBLIC_WHATSAPP || "+212661412759").replace(/[^0-9]/g, "");

const SLIDE_KEYS = [...SLIDES.map((slide) => slide.key), COMING_SOON_KEY];
const SLIDE_COUNT = SLIDE_KEYS.length;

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
  const { index, mounted, select, setPaused } = useHeroSlideshow(SLIDE_COUNT);
  const comingSoon = index === COMING_SOON_INDEX;
  const cs = t.hero.comingSoon;
  const waHref = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(cs.whatsappMsg)}`;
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
      data-coming-soon={comingSoon ? "true" : undefined}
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
        {mounted.includes(COMING_SOON_INDEX) && (
          <div
            key={COMING_SOON_KEY}
            className="hero-slider__slide"
            data-active={comingSoon ? "true" : "false"}
            aria-hidden={comingSoon ? undefined : "true"}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- srcset WebP 828/1280/1920/2560 déjà optimisés */}
            <img
              src="/images/hero-coming-soon-1280.webp"
              srcSet={COMING_SOON_SRCSET}
              sizes="100vw"
              alt={cs.alt}
              width={2560}
              height={1707}
              loading="lazy"
              decoding="async"
              className="hero-cs__img absolute inset-0 h-full w-full object-cover"
            />
          </div>
        )}
      </div>

      {/* Voile de lisibilité : 35 % en haut → 60 % en bas. Aucun flou.
          Retiré sur le visuel 03 (photo déjà sombre, voir premium-v2.css). */}
      <div className="hero-slider__overlay" aria-hidden="true" />

      <div
        className="hero-slider__content hero-slider__layer relative z-20 mx-auto flex w-full max-w-7xl flex-col justify-between px-4 sm:px-6 lg:px-8 xl:px-10 2xl:max-w-[90rem] 2xl:px-12"
        data-active={comingSoon ? "false" : "true"}
        inert={comingSoon}
      >
        {/* Titre FIXE sur les visuels 01 et 02. */}
        <h1 className="hero-slider__title font-display tracking-display">{t.hero.subtitle}</h1>

        <div className="hero-slider__lower">
          <p className="hero-slider__sub">{t.hero.sliderSub}</p>
          <div className="hero-slider__actions">
            <a href="#reservation" onClick={scrollToBooking} className="btn-primary btn-primary--on-dark hero-slider__cta">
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

      {/* Visuel 03 « Coming soon » : kicker + titre AU-DESSUS des voitures,
          texte + boutons EN DESSOUS (bande 37–57 % de la photo laissée libre). */}
      <div
        className="hero-slider__content hero-slider__layer hero-cs absolute inset-0 z-20 mx-auto flex w-full max-w-7xl flex-col justify-between px-4 sm:px-6 lg:px-8 xl:px-10 2xl:max-w-[90rem] 2xl:px-12"
        data-active={comingSoon ? "true" : "false"}
        inert={!comingSoon}
      >
        <div className="hero-cs__upper">
          <Eyebrow tone="dark" className="hero-cs__kicker">{cs.kicker}</Eyebrow>
          <p className="hero-slider__title hero-cs__title font-display tracking-display">{cs.title}</p>
        </div>
        <div className="hero-slider__lower">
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

      <div
        className="hero-slider__dots"
        role="group"
        aria-label={locale === "ar" ? "صور الواجهة" : "Visuels du héros"}
      >
        {SLIDE_KEYS.map((key, i) => (
          <button
            key={key}
            type="button"
            className="hero-slider__dot"
            data-active={i === index ? "true" : "false"}
            aria-label={
              locale === "ar" ? `الصورة ${i + 1} من ${SLIDE_COUNT}` : `Visuel ${i + 1} sur ${SLIDE_COUNT}`
            }
            aria-pressed={i === index}
            onClick={() => select(i)}
          />
        ))}
      </div>
    </section>
  );
}
