"use client";

import { useCallback, useEffect, useRef, type MouseEvent as ReactMouseEvent } from "react";
import { ArrowRight, ChevronDown } from "lucide-react";
import { useI18n } from "@/components/site/i18n-provider";
import { HeroMobileCompactBar } from "@/components/site/hero-booking-bar";
import { HeroGlassBar } from "@/components/site/hero-glass-bar";

/**
 * VARIANTES DE LA PHOTOGRAPHIE
 * ------------------------------------------------------------
 * `sizes` décrit la place réelle des pixels utiles : sur téléphone la photo
 * panoramique est recadrée sur ~39 % de sa largeur (voir `--hero-crop-x`),
 * d'où le facteur 400vw. Le navigateur choisit ainsi 640 px au téléphone
 * au lieu de 3840 px.
 *
 * Trois encodages par palier : AVIF, WebP, JPEG. Le même cadrage dans les
 * trois — c'est la même photographie, simplement recompressée.
 */
const HERO_WIDTHS = [640, 960, 1280, 1774] as const;
const HERO_BASE = "/hero/cinema/bmw-sunset";
const HERO_SIZES = "(min-width: 1024px) 100vw, (min-width: 768px) 200vw, 400vw";
const heroSrcSet = (ext: "avif" | "webp" | "jpg") =>
  HERO_WIDTHS.map((w) => `${HERO_BASE}-${w}.${ext} ${w}w`).join(", ");

/**
 * Indice flou de la photographie (24 px, 464 octets, base64) : la photo a
 * sa couleur avant ses pixels, donc aucun bloc de chargement visible sous
 * le clip-path de l'intro.
 */
const HERO_BLUR =
  "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDABIMDRANCxIQDhAUExIVGywdGxgYGzYnKSAsQDlEQz85Pj1HUGZXR0thTT0+WXlaYWltcnNyRVV9hnxvhWZwcm7/2wBDARMUFBsXGzQdHTRuST5Jbm5ubm5ubm5ubm5ubm5ubm5ubm5ubm5ubm5ubm5ubm5ubm5ubm5ubm5ubm5ubm5ubm5ubm7/wAARCAAMABgDASIAAhEBAxEB/8QAFwAAAwEAAAAAAAAAAAAAAAAAAAUGBP/EAB8QAAICAgEFAAAAAAAAAAAAAAECABEDBSEEBhIxYf/EABUBAQEAAAAAAAAAAAAAAAAAAAIE/8QAGREAAgMBAAAAAAAAAAAAAAAAAAECESED/9oADAMBAAIRAxEAPwCPTMwa48121GFR5ivsQLNOIB6DeoWrFF0WPR9wKxriEmkUYVtODCTy57hQpKtR/9k=";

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

/**
 * HERO D'ACCUEIL — « L'élégance de choisir. » · refonte « Signature rouge »
 *
 * Une seule scène : la BMW rouge au coucher du soleil, plein cadre
 * (100svh), un titre éditorial en deux lignes dont la seconde porte le
 * dégradé or → rouge de marque, la barre de réservation en verre dépoli,
 * une lueur rouge sur la carrosserie et le bouton rouge verni.
 *
 * · Le texte et la barre sont dans le DOM dès le serveur : rien n'est
 *   fabriqué côté client, le premier rendu est complet (SEO, CLS = 0).
 * · L'intro GSAP est optionnelle : `data-intro="armed"` n'est posé que
 *   pour les visiteurs qui n'ont pas demandé à réduire les animations, et
 *   un repli CSS révèle tout après 2,8 s si le module ne charge pas.
 * · `prefers-reduced-motion` : aucune animation, le contenu est déjà là.
 */
export function HomepageHero() {
  const { t } = useI18n();
  const rootRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let disposed = false;
    let cleanup: (() => void) | undefined;
    let failsafe: number | undefined;

    const disarm = () => {
      if (failsafe !== undefined) {
        window.clearTimeout(failsafe);
        failsafe = undefined;
      }
      root.dataset.intro = "done";
    };

    const start = () => {
      if (preference.matches) {
        disarm();
        return;
      }
      root.dataset.intro = "armed";
      failsafe = window.setTimeout(disarm, 3000);

      void import("./hero-intro-motion")
        .then(({ createHeroMotion }) => {
          if (disposed || preference.matches) {
            disarm();
            return;
          }
          cleanup = createHeroMotion(root, { onIntroComplete: disarm });
        })
        .catch((error: unknown) => {
          // Décor, jamais un prérequis : le contenu reste lisible.
          disarm();
          if (process.env.NODE_ENV !== "production") {
            console.warn("Hero intro unavailable", error);
          }
        });
    };

    start();

    const onPreferenceChange = () => {
      cleanup?.();
      cleanup = undefined;
      if (failsafe !== undefined) {
        window.clearTimeout(failsafe);
        failsafe = undefined;
      }
      start();
    };

    preference.addEventListener("change", onPreferenceChange);

    return () => {
      disposed = true;
      preference.removeEventListener("change", onPreferenceChange);
      if (failsafe !== undefined) window.clearTimeout(failsafe);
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
      data-intro="armed"
      role="region"
      aria-labelledby="home-hero-title"
    >
      {/* 1. LA PHOTOGRAPHIE — plein cadre, étalonnée par les voiles ci-dessous. */}
      <div className="arc-hero__media" data-arc-media="">
        <div className="arc-hero__frame">
          {/* `<picture>` maîtrisé plutôt que `next/image` : le cadrage
              `object-view-box` de cette scène ne s'exprime pas dans
              l'optimiseur, et nous voulons un AVIF de 8 à 38 ko servi
              directement (préchargé depuis le <head>). L'image porte sa
              largeur et sa hauteur : aucun décalage de mise en page. */}
          <picture>
            <source type="image/avif" srcSet={heroSrcSet("avif")} sizes={HERO_SIZES} />
            <source type="image/webp" srcSet={heroSrcSet("webp")} sizes={HERO_SIZES} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`${HERO_BASE}-1774.jpg`}
              srcSet={heroSrcSet("jpg")}
              sizes={HERO_SIZES}
              alt={t.hero.slide1Alt}
              width={1774}
              height={887}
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
          <p className="arc-hero__eyebrow" data-arc-reveal="">
            <span className="arc-hero__eyebrow-rule" aria-hidden="true" />
            {t.hero.eyebrow}
          </p>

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

      {/* Sans JavaScript, aucun état « armé » ne doit masquer quoi que ce soit. */}
      <noscript>
        <style>{`.arc-hero[data-intro="armed"] [data-arc-reveal]{opacity:1!important}`}</style>
      </noscript>

      {/* Sentinelle observée par la navigation : le hero est-il encore à l'écran ? */}
      <span className="hero-sentinel" data-hero-sentinel="" aria-hidden="true" />
    </section>
  );
}
