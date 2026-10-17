"use client";

import Link from "next/link";
import { getImageProps } from "next/image";
import { preload } from "react-dom";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  type CSSProperties,
  useState,
  type MouseEvent as ReactMouseEvent,
} from "react";
import { ArrowRight, MapPin, Check } from "lucide-react";
import { useI18n } from "@/components/site/i18n-provider";
import { fill } from "@/lib/messages";
import { Eyebrow } from "@/components/site/eyebrow";
import { WhatsAppGlyph } from "@/components/site/whatsapp-glyph";
// Visuels du diaporama :
//   01 — voiture rouge en studio sombre : SUV (≥ 640 px) / coupé vu de face
//        en portrait (< 640 px), voir HERO1_SRCSET / HERO1_MOBILE_SRCSET ;
//   02 — famille sur la plage (photo fournie par le client) ;
//   03 — « Coming soon » : trois voitures dans la pénombre, phares allumés
//        (public/images/hero-coming-soon*.webp, voir COMING_SOON_SRCSET).
import "./hero-mobile-first.css";
import bg02Mobile from "@public/hero-famille-mobile.webp";
import bg02Desktop from "@public/hero-famille-wide.webp";

/** Temps d'affichage d'un visuel (ms). */
const HERO_INTERVAL_MS = 5000;

/** Visuel 01 — art direction (alt via i18n, `t.hero.slide1Alt`) :
 *  - < 640 px (téléphone, héros portrait ≈ 0,66) : coupé rouge vu de face,
 *    recadrage portrait 2:3 dédié (`hero-1-mobile-*.webp`, voir
 *    scripts/build-hero-1-mobile.sh) ;
 *  - ≥ 640 px : photo paysage 16:9 historique (`hero-1-*.webp`), inchangée.
 *    Dès 640 px le héros devient paysage (min-block-size 580 px, ex. 767×580) :
 *    un portrait y serait zoomé et couperait phares + bouclier sous le texte.
 *  Un seul fichier est téléchargé par écran (<picture> + preloads à media exclusifs). */
const HERO1_KEY = "suv-rouge";
const HERO1_DESKTOP_MEDIA = "(min-width: 640px)";
const HERO1_MOBILE_MEDIA = "not all and (min-width: 640px)";
const HERO1_MOBILE_SRC = "/images/hero-1-mobile-750.webp";
const HERO1_MOBILE_SRCSET = [
  "/images/hero-1-mobile-750.webp 750w",
  "/images/hero-1-mobile-1080.webp 1080w",
].join(", ");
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
    mobile: bg02Mobile,
    desktop: bg02Desktop,
    // Mobile : le titre occupe le haut (ciel), la famille reste libre.
    position: "object-[50%_100%] lg:object-[42%_50%]",
    alt: "Une famille joue sur une plage : le père soulève sa fille, la mère ouvre les bras, à côté d'un SUV blanc",
    altAr: "عائلة تلهو على الشاطئ: الأب يرفع ابنته والأم تفتح ذراعيها بجانب سيارة دفع رباعي بيضاء",
    altEn: "A family playing on a beach: the father lifts his daughter, the mother opens her arms, next to a white SUV",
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
 * Diaporama du héros : un hook, un timer, aucune librairie.
 *  - rotation toutes les 5 s, fondu d'opacité de 1 s (voir `.hero-slider__slide`) ;
 *  - aucune rotation sous `prefers-reduced-motion` ni onglet masqué ;
 *  - pause au survol et au focus clavier ;
 *  - seule l'image SUIVANTE est montée (donc téléchargée) à l'avance.
 */
function useHeroSlideshow(count: number) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [touching, setTouching] = useState(false);
  const remaining = useRef(HERO_INTERVAL_MS);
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

  const running = idle && !reduced && !paused && !touching && !tabHidden && count > 1;
  useEffect(() => { remaining.current = HERO_INTERVAL_MS; }, [index]);
  useEffect(() => {
    if (!running) return;
    const started = performance.now();
    const id = window.setTimeout(() => setIndex((i) => (i + 1) % count), remaining.current);
    return () => {
      window.clearTimeout(id);
      remaining.current = window.matchMedia("(max-width: 639px)").matches
        ? Math.max(0, remaining.current - (performance.now() - started))
        : HERO_INTERVAL_MS;
    };
  }, [running, count, index]);

  const select = useCallback((next: number) => {
    setMounted((cur) => Array.from(new Set([...cur, next])));
    setIndex(next);
  }, []);

  return { index, mounted, select, setPaused, setTouching, reduced, running };
}

/** LCP : React ne précharge pas une <img> placée dans un <picture> ; on émet
 *  donc deux preloads aux media mutuellement exclusifs → un seul fichier
 *  téléchargé (le même que celui choisi par le <picture>), en priorité haute. */
function useHero1Preload() {
  preload(HERO1_MOBILE_SRC, {
    as: "image",
    imageSrcSet: HERO1_MOBILE_SRCSET,
    imageSizes: "100vw",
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
  const { t, locale } = useI18n();
  const { index, mounted, select, setPaused, setTouching, running } = useHeroSlideshow(SLIDE_COUNT);
  const pointerStart = useRef<number | null>(null);
  const comingSoon = index === COMING_SOON_INDEX;
  const cs = t.hero.comingSoon;
  const waHref = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(cs.whatsappMsg)}`;
  const plates = useMemo(() => SLIDES.map((_, i) => sources(i)), []);
  const firstSlide = index === 0;
  const mobile = t.hero.mobileFirst;
  const splitAt = locale === "ar" ? t.hero.subtitle.indexOf("،") + 1 : t.hero.subtitle.indexOf(".") + 1;
  const titleLead = t.hero.subtitle.slice(0, splitAt);
  const titleEnd = t.hero.subtitle.slice(splitAt).trimStart();
  // Same rental enquiry URL/message as the existing mobile booking bar.
  const mobileWaHref = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(t.common.whatsappMsg)}`;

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
      data-first-slide={firstSlide ? "true" : undefined}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false);
      }}
      onPointerDown={(event) => {
        if (event.pointerType === "mouse" || !window.matchMedia("(max-width: 639px)").matches) return;
        setTouching(true);
        pointerStart.current = (event.target as HTMLElement).closest("a,button") ? null : event.clientX;
      }}
      onPointerUp={(event) => {
        setTouching(false);
        if (pointerStart.current !== null && Math.abs(event.clientX - pointerStart.current) > 45) {
          const forward = (event.clientX < pointerStart.current) !== (locale === "ar");
          select((index + (forward ? 1 : -1) + SLIDE_COUNT) % SLIDE_COUNT);
        }
        pointerStart.current = null;
      }}
      onPointerCancel={() => { setTouching(false); pointerStart.current = null; }}
    >
      <div className="hero-slider__media" aria-hidden={undefined}>
        {/* Visuel 01 : image visible au chargement → eager + fetchpriority high. */}
        <div
          key={HERO1_KEY}
          className="hero-slider__slide"
          data-active={firstSlide ? "true" : "false"}
          aria-hidden={firstSlide ? undefined : "true"}
        >
          <picture>
            <source media={HERO1_DESKTOP_MEDIA} srcSet={HERO1_SRCSET} sizes="100vw" width={1360} height={768} />
            {/* eslint-disable-next-line @next/next/no-img-element -- srcset WebP déjà optimisés (mobile 750/1080, desktop 640→2560) */}
            <img
              src={HERO1_MOBILE_SRC}
              srcSet={HERO1_MOBILE_SRCSET}
              sizes="100vw"
              alt={t.hero.slide1Alt}
              width={750}
              height={1125}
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
              className="hero-slider__slide"
              data-active={active ? "true" : "false"}
              aria-hidden={active ? undefined : "true"}
            >
              <picture>
                <source media="(min-width: 1024px)" srcSet={plates[si].desktop} sizes="100vw" />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={plates[si].fallback}
                  srcSet={plates[si].mobile}
                  sizes="100vw"
                  alt={locale === "ar" ? slide.altAr : locale === "en" ? slide.altEn : slide.alt}
                  width={896}
                  height={1200}
                  decoding="async"
                  loading="lazy"
                  fetchPriority="low"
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
            <picture>
              <source media="(min-width: 1024px), (orientation: landscape)" srcSet={COMING_SOON_SRCSET_WIDE} sizes="100vw" width={2560} height={1440} />
              {/* eslint-disable-next-line @next/next/no-img-element -- srcset WebP déjà optimisés */}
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
            {/* Neige claire sous le texte : dégradé local, jamais sur la voiture. */}
            <div className="hero-cs__shade" aria-hidden="true" />
          </div>
        )}
      </div>

      {/* Voile de lisibilité : 35 % en haut → 60 % en bas. Aucun flou.
          Retiré sur le visuel 03 (photo déjà sombre, voir premium-v2.css). */}
      <div className="hero-slider__overlay" aria-hidden="true" />
      {/* Visuel 01 : pas de voile global, seulement un dégradé léger hors voiture. */}
      <div className="hero-s1__shade" aria-hidden="true" />

      <div
        className="hero-slider__content hero-slider__layer relative z-20 mx-auto flex w-full max-w-7xl flex-col justify-between px-4 sm:px-6 lg:px-8 xl:px-10 2xl:max-w-[90rem] 2xl:px-12"
        data-active={comingSoon ? "false" : "true"}
        inert={comingSoon}
      >
        {/* One semantic h1; same words on desktop and slide 2. */}
        <h1 className="hero-slider__title font-display tracking-display"><span className="hero-m1__lead">{titleLead}</span>{" "}<span className="hero-m1__accent">{titleEnd}</span></h1>

        <div className="hero-slider__lower">
          <div className="hero-m1__details">
            <div className="hero-m1__price-line">
              <p className="hero-m1__price">{mobile.from} <strong><bdi dir="ltr">300 {t.common.mad}</bdi></strong> <span>{mobile.perDay}</span></p>
              <span className="hero-m1__price-divider" aria-hidden="true" />
              <p className="hero-m1__no-card"><Check size={14} aria-hidden="true" />{mobile.noCard}</p>
            </div>
            <div className="hero-m1__actions">
              <a href="#reservation" onClick={scrollToBooking} className="hero-m1__reserve">{t.hero.ctaPrimary}<ArrowRight className="rtl-flip" size={20} aria-hidden="true" /></a>
              <a href={mobileWaHref} target="_blank" rel="noopener noreferrer" className="hero-m1__wa" aria-label={mobile.whatsappLabel}><WhatsAppGlyph className="h-6 w-6" /></a>
            </div>
            <Link href="/vehicules" className="hero-m1__fleet">{t.hero.ctaSecondary}</Link>
            <p className="hero-m1__trust">{mobile.trust.map((item, i) => <span key={item}>{i > 0 && <span aria-hidden="true"> · </span>}{item}</span>)}</p>
          </div>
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

      <div className="hero-m1__top">
        <div className="hero-m1__story-row">
          <div className="hero-m1__stories" role="group" aria-label={t.a11y.heroImages}>
            {SLIDE_KEYS.map((key, i) => <button key={key} type="button" className="hero-m1__story" aria-label={fill(t.a11y.heroImageN, { n: i + 1, total: SLIDE_COUNT })} aria-pressed={i === index} onClick={() => select(i)}>
              <span className="hero-m1__track"><span key={`${key}-${index}`} className="hero-m1__fill" data-current={i === index} data-complete={i < index} style={{ "--story-duration": `${HERO_INTERVAL_MS}ms`, animationPlayState: running ? "running" : "paused" } as CSSProperties} /></span>
            </button>)}
          </div>
          <span className="hero-m1__counter" aria-hidden="true">{String(index + 1).padStart(2, "0")} / {String(SLIDE_COUNT).padStart(2, "0")}</span>
        </div>
        <p className="hero-m1__chip"><MapPin size={13} aria-hidden="true" />{mobile.location}</p>
      </div>

      <div
        className="hero-slider__dots"
        role="group"
        aria-label={t.a11y.heroImages}
      >
        {SLIDE_KEYS.map((key, i) => (
          <button
            key={key}
            type="button"
            className="hero-slider__dot"
            data-active={i === index ? "true" : "false"}
            aria-label={
              fill(t.a11y.heroImageN, { n: i + 1, total: SLIDE_COUNT })
            }
            aria-pressed={i === index}
            onClick={() => select(i)}
          />
        ))}
      </div>
    </section>
  );
}
