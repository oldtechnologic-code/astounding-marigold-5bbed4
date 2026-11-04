"use client";

import { useCallback, useEffect, useRef, type MouseEvent as ReactMouseEvent } from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown } from "lucide-react";
import { localizedPath } from "@/lib/i18n-routing";
import { specLabels } from "@/lib/vehicle-labels";
import { HERO_DESKTOP_SRCSET, HERO_MOBILE_SRCSET } from "@/lib/hero-image";
import { useI18n } from "@/components/site/i18n-provider";
import { HeroMobileCompactBar } from "@/components/site/hero-booking-bar";
import { HeroGlassBar } from "@/components/site/hero-glass-bar";

/** Tiny neutral placeholder for the full-resolution, art-directed photograph. */
const HERO_BLUR =
  "data:image/jpeg;base64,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";

/** Raccourci clavier : jamais bloqué, jamais détourné. */
function smoothScrollTo(id: string, hash = true) {
  const target = document.getElementById(id);
  if (!target) return;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  if (hash && window.location.hash !== `#${id}`) {
    window.history.pushState(null, "", `#${id}`);
  }
}

/** Editorial campaign Hero. The booking controls remain the live site components. */
export function HomepageHero({ categories = [] }: { categories?: string[] }) {
  const { t, locale } = useI18n();
  const categoryLabels = specLabels(locale);
  const rootRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let disposed = false;
    let cleanup: (() => void) | undefined;

    const installMotion = () => {
      cleanup?.();
      cleanup = undefined;
      if (preference.matches) return;
      void import("./hero-intro-motion")
        .then(({ createHeroMotion }) => {
          if (disposed || preference.matches) return;
          cleanup = createHeroMotion(root);
        })
        .catch((error: unknown) => {
          if (process.env.NODE_ENV !== "production") console.warn("Hero motion unavailable", error);
        });
    };

    installMotion();
    preference.addEventListener("change", installMotion);
    return () => {
      disposed = true;
      preference.removeEventListener("change", installMotion);
      cleanup?.();
    };
  }, []);

  const goToFleet = useCallback((event: ReactMouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    smoothScrollTo("flotte");
  }, []);

  const goToReservation = useCallback(() => {
    smoothScrollTo("reservation");
  }, []);

  return (
    <section
      ref={rootRef}
      className="arc-hero"
      data-art-direction="cinema"
      data-hero-root=""
      role="region"
      aria-labelledby="home-hero-title"
    >
      {/* 1. LA PHOTOGRAPHIE — plein cadre, étalonnée par les voiles ci-dessous. */}
      <div className="arc-hero__media" data-arc-media="">
        <div className="arc-hero__frame">
          {/* Responsive derivatives are generated from the exact original;
              the full-resolution JPEG remains the final legacy fallback. */}
          <picture>
            <source
              media="(max-width: 767px)"
              srcSet={HERO_MOBILE_SRCSET}
              sizes="100vw"
            />
            <source
              media="(min-width: 768px)"
              srcSet={HERO_DESKTOP_SRCSET}
              sizes="100vw"
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/hero/cinema/genesis-gv70-original.jpg"
              alt={t.hero.slide1Alt}
              width={5000}
              height={3333}
              fetchPriority="high"
              decoding="async"
              style={{ backgroundImage: `url("${HERO_BLUR}")` }}
              className="arc-hero__img"
            />
          </picture>
        </div>
      </div>
      <div className="arc-hero__scrim" aria-hidden="true" />
      <div className="arc-hero__vignette" aria-hidden="true" />
      <div className="arc-hero__grain" aria-hidden="true" />
      <span className="arc-hero__hairline" aria-hidden="true" />

      {/* 2. LE CONTENU. */}
      <div className="arc-hero__inner">
        <div className="arc-hero__copy">
          <div className="arc-hero__brand" data-arc-reveal aria-label="Ahmed Red Cars">
            <span className="arc-hero__brand-emblem" aria-hidden="true">A</span>
            <span className="arc-hero__brand-lockup">
              <span className="arc-hero__brand-name">AHMED <span>RED</span> CARS</span>
              <span className="arc-hero__brand-place">{t.hero.eyebrow}</span>
            </span>
          </div>


          <h1 id="home-hero-title" className="arc-hero__title" dir="auto">
            <span className="arc-hero__line">
              <span className="arc-hero__line-inner" data-arc-line="" data-arc-reveal="">
                {t.hero.cinema.title1}
              </span>
            </span>{" "}
            <span className="arc-hero__line arc-hero__line--gold">
              <span className="arc-hero__line-inner" data-arc-line="" data-arc-reveal="">
                {t.hero.cinema.title2}
              </span>
            </span>
          </h1>

          <p className="arc-hero__sub" data-arc-reveal="" dir="auto">
            {t.hero.cinema.subtitle}
          </p>
        </div>

        <div className="arc-hero__foot">
          {/* Barre de réservation — téléphone et tablette : le déclencheur
              existant (feuille de réservation), habillé en verre dépoli. */}
          <div className="arc-hero__bar arc-hero__bar--sheet" data-arc-reveal="">
            <HeroMobileCompactBar />
          </div>

          {/* Barre de réservation — ordinateur : lieu + dates en direct. */}
          <div className="arc-hero__bar arc-hero__bar--glance" data-arc-reveal="">
            <HeroGlassBar />
          </div>

          <a
            href="#flotte"
            onClick={goToFleet}
            className="arc-hero__cta"
            data-hero-cta=""
            data-arc-reveal=""
          >
            <span className="arc-hero__cta-label">{t.hero.cinema.cta}</span>
            <span className="arc-hero__cta-arrow" aria-hidden="true">
              <ArrowRight size={18} strokeWidth={2.2} />
            </span>
          </a>
          {categories.length > 0 && (
            <nav className="arc-hero__categories" aria-label={t.home.categoriesTitle} data-arc-reveal="">
              <span className="arc-hero__categories-label">{t.home.categoriesEyebrow}</span>
              {categories.slice(0, 4).map((category) => (
                <Link
                  key={category}
                  href={localizedPath(`/vehicules?categorie=${encodeURIComponent(category)}`, locale)}
                  className="arc-hero__category-link"
                >
                  {categoryLabels.category(category)}
                  <ArrowRight size={12} aria-hidden="true" />
                </Link>
              ))}
            </nav>
          )}

          <div className="arc-hero__cue" data-arc-reveal="">
            <button
              type="button"
              className="arc-hero__cue-btn"
              onClick={goToReservation}
              aria-label={t.hero.scrollCue.ariaLabel}
            >
              <span className="arc-hero__cue-circle" aria-hidden="true">
                <ChevronDown size={15} strokeWidth={2.1} />
              </span>
              <span>{t.hero.scrollCue.label}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Sentinelle observée par la navigation : le hero est-il encore à l'écran ? */}
      <span className="hero-sentinel" data-hero-sentinel="" aria-hidden="true" />
    </section>
  );
}
