"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
// `getImageProps` sert l'art direction par `<picture>` : un seul fichier
// téléchargé par format (portrait sur téléphone, paysage à partir de
// lg), tout en gardant l'optimiseur Next (AVIF/WebP, variantes
// responsives).
import { getImageProps } from "next/image";
import type { StaticImageData } from "next/image";
import { useHeroSlides } from "@/components/site/hero-slides";
import { useI18n } from "@/components/site/i18n-provider";
// ------------------------------------------------------------
// LES DEUX PHOTOGRAPHIES DU HÉROS — une configuration TYPÉE.
// Chaque scène déclare son image portrait, son image paysage, son
// point de fuite (portrait ET paysage) et l'index de sa copie dans
// `t.hero.slides` : la photographie et le texte ne peuvent plus se
// désynchroniser, et ajouter une scène = ajouter une entrée ici.
//
// 01 — « corniche dorée » : la côte de Rabat-Salé au couchant, le
//      véhicule posé face à l'Atlantique (photographie historique).
// 02 — « signature rouge » : studio sombre, aile et jante en lumière
//      rasante (master conservé : hero-source-thecar.jpg).
//
// CADRAGE — le point de fuite est COMPOSÉ, jamais « center » :
//   · portrait : le véhicule tient la bande basse, la coupe se prend
//     sur l'excédent de ciel ;
//   · paysage : le véhicule reste posé sur sa route, la colonne de
//     lecture garde son ciel calme.
// En RTL le point de fuite se DÉPLACE (100 − x) : la photographie
// n'est JAMAIS miroitée.
//
// Le reflet spéculaire de la scène 02 est maté par le cadrage + le
// dégradé bas du voile (globals.css) : rien n'est recuit dans les
// fichiers (le brief de regrade est dans le rapport final).
// ------------------------------------------------------------
import bg01Mobile from "@public/hero-bg-01-mobile.jpg";
import bg01Desktop from "@public/hero-bg-01-wide.jpg";
import bg02Mobile from "@public/hero-bg-02-mobile.jpg";
import bg02Desktop from "@public/hero-bg-02-wide.jpg";

export type HeroSlideConfig = {
  id: string;
  imageMobile: StaticImageData;
  imageDesktop: StaticImageData;
  /** Point de fuite portrait, en % (x horizontal, y vertical). */
  focalMobile: { x: number; y: number };
  /** Point de fuite paysage, en %. */
  focal: { x: number; y: number };
  /** Cadre portrait : hauteur de la boîte image (% du héros) et son
      décalage haut — le recadrage vertical composé du téléphone. */
  frameMobile: { h: number; top: number };
  /** Cadre paysage. */
  frame: { h: number; top: number };
  /** Index de la copie dans `t.hero.slides` (eyebrow / titre / phrase). */
  eyebrowKey: number;
  titleKey: number;
  subKey: number;
  /** Scène 01 = LCP : elle porte le seul alt descriptif du héros. */
  alt: string;
};

export const HERO_SLIDES: HeroSlideConfig[] = [
  {
    id: "corniche",
    imageMobile: bg01Mobile,
    imageDesktop: bg01Desktop,
    focalMobile: { x: 75, y: 50 },
    focal: { x: 50, y: 52 },
    frameMobile: { h: 130, top: -37 },
    // Paysage : on remonte le cadre pour que le véhicule tienne sa
    // bande au-dessus de la carte de réservation.
    frame: { h: 118, top: -22 },
    eyebrowKey: 0,
    titleKey: 0,
    subKey: 0,
    alt: "Au coucher du soleil sur la corniche de Rabat-Salé, un SUV compact gris perle garé face à l'océan Atlantique — remparts dorés, maisons blanches de la kasbah et palmiers en arrière-plan",
  },
  {
    id: "signature",
    imageMobile: bg02Mobile,
    imageDesktop: bg02Desktop,
    // Portrait : cadre remonté — le reflet spéculaire reste sous la
    // zone d'action, dans le dégradé bas du voile.
    focalMobile: { x: 50, y: 50 },
    // Paysage : l'aile et la jante restent à droite, loin de la
    // colonne de lecture ; le reflet file sous la carte.
    focal: { x: 62, y: 40 },
    frameMobile: { h: 118, top: -6 },
    frame: { h: 100, top: 0 },
    eyebrowKey: 1,
    titleKey: 1,
    subKey: 1,
    // Second plan décoratif : la scène 02 porte son propre texte à
    // l'écran. Un alt vide évite de doubler l'annonce au lecteur
    // d'écran.
    alt: "",
  },
];

export const HERO_ALT = HERO_SLIDES[0].alt;

/** Art direction : un seul visuel téléchargé selon le format. */
function plateSources(index: number) {
  const plate = HERO_SLIDES[index];
  const common = { alt: plate.alt, sizes: "100vw", quality: 74 };
  const desktop = getImageProps({ ...common, src: plate.imageDesktop });
  const mobile = getImageProps({ ...common, src: plate.imageMobile });
  return {
    desktop: desktop.props.srcSet,
    mobile: mobile.props.srcSet,
    mobileFallback: mobile.props.src,
  };
}

/** Variables CSS de point de fuite, miroir RTL compris. */
function focalVars(slide: HeroSlideConfig, rtl: boolean): CSSProperties {
  const mx = rtl ? 100 - slide.focalMobile.x : slide.focalMobile.x;
  const dx = rtl ? 100 - slide.focal.x : slide.focal.x;
  return {
    "--focal-x-m": `${mx}%`,
    "--focal-y-m": `${slide.focalMobile.y}%`,
    "--focal-x-d": `${dx}%`,
    "--focal-y-d": `${slide.focal.y}%`,
    "--frame-h-m": `${slide.frameMobile.h}%`,
    "--frame-top-m": `${slide.frameMobile.top}%`,
    "--frame-h-d": `${slide.frame.h}%`,
    "--frame-top-d": `${slide.frame.top}%`,
  } as CSSProperties;
}

/**
 * HERO BACKDROP — la photographie du héros, et rien d'autre.
 *
 *   1. LE FOND ET LE TEXTE CHANGENT ENSEMBLE : ce composant lit l'index
 *      de `HeroSlidesProvider`, le même que celui de la copie.
 *   2. LE FONDU EST LE SEUL MOUVEMENT DE TRANSITION : opacité 1,2 s,
 *      aucun glissement, aucune bascule de mise en page (zéro CLS).
 *      La pose 1,05 → 1,00 partage l'horloge de la barre de
 *      progression ; elle se fige avec elle.
 *   3. ON N'ANIME PAS DANS LE VIDE : hors écran ou onglet masqué, tout
 *      se pause ; sous `prefers-reduced-motion` rien ne tourne.
 *
 * Performance : la scène 01 est le LCP (<img> réel, fetchpriority
 * high) ; la scène 02 n'entre dans le DOM qu'après le chargement, et
 * la rotation n'est armée qu'une fois son `decode()` terminé.
 */
export function HeroBackdrop() {
  const { index, paused, reportVisible, markSecondaryReady } = useHeroSlides();
  const { dir } = useI18n();
  const mediaRef = useRef<HTMLDivElement | null>(null);
  const secondaryRef = useRef<HTMLImageElement | null>(null);
  /** La seconde plaque n'entre dans le DOM qu'après le chargement. */
  const [secondaryMounted, setSecondaryMounted] = useState(false);

  const plates = useMemo(() => HERO_SLIDES.map((_, i) => plateSources(i)), []);

  // --- Héros hors écran : l'horloge commune se met en pause. ---
  useEffect(() => {
    const el = mediaRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => reportVisible(entry.isIntersecting),
      { threshold: 0.05 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [reportVisible]);

  // --- Le second visuel arrive après le premier rendu, jamais avant. ---
  useEffect(() => {
    let timer = 0;
    const arm = () => {
      const idle = (
        window as typeof window & {
          requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
        }
      ).requestIdleCallback;
      if (idle) idle(() => setSecondaryMounted(true), { timeout: 1200 });
      else timer = window.setTimeout(() => setSecondaryMounted(true), 600);
    };
    if (document.readyState === "complete") arm();
    else window.addEventListener("load", arm, { once: true });
    return () => {
      window.removeEventListener("load", arm);
      if (timer) window.clearTimeout(timer);
    };
  }, []);

  // --- Le second visuel est décodé AVANT le premier fondu : jamais
  //     de trou ni de saccade au premier changement de scène. ---
  useEffect(() => {
    const img = secondaryRef.current;
    if (!img) return;
    let alive = true;
    const ready = () => {
      if (alive) markSecondaryReady();
    };
    const afterDecode = () => {
      if (img.decode) img.decode().then(ready, ready);
      else ready();
    };
    if (img.complete && img.naturalWidth > 0) afterDecode();
    else {
      img.addEventListener("load", afterDecode, { once: true });
      img.addEventListener("error", ready, { once: true });
    }
    return () => {
      alive = false;
    };
  }, [markSecondaryReady, secondaryMounted]);

  return (
    <div ref={mediaRef} className="absolute inset-0" aria-hidden="true">
      {/* Photographie — deux plaques superposées, une seule visible. */}
      <div className="hero-media" data-paused={paused || undefined}>
        {HERO_SLIDES.map((slide, i) => {
          const active = i === index;
          if (i === 1 && !secondaryMounted) {
            // Réservation de place uniquement : aucune requête réseau
            // tant que la page n'a pas fini de charger.
            return (
              <div key={slide.id} className="hero-plate hero-plate--02" aria-hidden="true" />
            );
          }
          return (
            <div
              key={slide.id}
              className={`hero-plate hero-plate--0${i + 1}`}
              data-active={active ? "true" : "false"}
              data-mounted="true"
              style={focalVars(slide, dir === "rtl")}
            >
              <picture>
                <source media="(min-width: 1024px)" srcSet={plates[i].desktop} sizes="100vw" />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  ref={i === 1 ? secondaryRef : undefined}
                  src={plates[i].mobileFallback}
                  srcSet={plates[i].mobile}
                  sizes="100vw"
                  alt={slide.alt}
                  width={896}
                  height={1200}
                  decoding="async"
                  fetchPriority={i === 0 ? "high" : "low"}
                  loading="eager"
                  className="hero-media__frame absolute inset-x-0 w-full object-cover"
                />
              </picture>
            </div>
          );
        })}
      </div>

      {/* Voile de lisibilité — IDENTIQUE sur les deux scènes : seules
          la photographie et la copie changent. */}
      <div className="hero-scrim absolute inset-0" />
      {/* Lattice zellige — un motif, une bande, 5 % : il ne porte rien. */}
      <div className="hero-lattice pointer-events-none absolute inset-0" />
      {/* Vignette — elle ferme les coins sans manger le véhicule. */}
      <div className="hero-vignette pointer-events-none absolute inset-0" />
    </div>
  );
}

/**
 * PROGRESSION + PAUSE — l'horloge visible du héros.
 * Deux segments de 2 px ; le segment actif remplit linéairement la
 * pose et SON `animationend` fait avancer le carrousel : la barre EST
 * le minuteur. Pause visuelle = pause réelle (`animation-play-state`
 * suspend le remplissage ET la pose de l'image), sans setInterval.
 * Rendu dans le flux du contenu (sections.tsx) pour partager l'arête
 * de début de ligne du message et des CTA.
 */
export function HeroProgress() {
  const { index, count, holdMs, armed, paused, userPaused, select, advance, togglePause } =
    useHeroSlides();
  const { t } = useI18n();

  return (
    <div
      className="hero-progress"
      data-paused={paused || undefined}
      role="group"
      aria-label={t.hero.progressAria}
    >
      {Array.from({ length: count }).map((_, i) => {
        const active = i === index;
        return (
          <button
            key={i}
            type="button"
            className="hero-progress__seg"
            data-active={active ? "true" : "false"}
            data-done={i < index ? "true" : "false"}
            aria-current={active ? "true" : undefined}
            aria-label={`${t.hero.slideAria} ${i + 1}/${count}`}
            onClick={() => select(i)}
          >
            <span className="hero-progress__track" aria-hidden="true">
              {active && (
                <span
                  /* `key` = index : le remplissage repart de zéro à
                     chaque scène, y compris après un choix manuel. Une
                     pause, elle, ne le remonte pas. */
                  key={index}
                  className="hero-progress__fill"
                  data-running={armed && !userPaused ? "true" : "false"}
                  style={{ animationDuration: `${holdMs}ms` }}
                  onAnimationEnd={() => {
                    if (armed && !paused) advance();
                  }}
                />
              )}
            </span>
          </button>
        );
      })}
      <button
        type="button"
        className="hero-pause"
        aria-pressed={userPaused}
        aria-label={userPaused ? t.hero.playAria : t.hero.pauseAria}
        onClick={togglePause}
      >
        {/* Les DEUX glyphes restent dans le DOM : le bouton focalisé
            n'est jamais re-monté (un remontage pendant l'entrée de la
            plaque 02 rendait la main au navigateur, qui scrollait).
            Seul l'affichage bascule. */}
        <svg
          viewBox="0 0 24 24"
          className={userPaused ? "hidden h-5 w-5" : "h-5 w-5"}
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M7 5h3.4v14H7zM13.6 5H17v14h-3.4z" />
        </svg>
        <svg
          viewBox="0 0 24 24"
          className={userPaused ? "h-5 w-5" : "hidden h-5 w-5"}
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M8 5.5v13l11-6.5z" />
        </svg>
      </button>
    </div>
  );
}
