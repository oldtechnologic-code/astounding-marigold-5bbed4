"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
// `getImageProps` sert l'art direction par `<picture>` : un seul fichier
// téléchargé par format (portrait sur téléphone, paysage à partir de lg),
// tout en gardant l'optimiseur Next (AVIF/WebP, variantes responsives).
import { getImageProps } from "next/image";
// ------------------------------------------------------------
// LES DEUX PHOTOGRAPHIES DU HÉROS — même univers visuel.
// 01 — « corniche dorée » : LA PHOTOGRAPHIE HISTORIQUE DU SITE,
//      inchangée (copie à l'octet près de hero-corniche-*-hd.jpg,
//      eux-mêmes conservés dans public/, ainsi que
//      hero-original-corniche-*.jpg et les hero-arche-* d'origine).
// 02 — « signature rouge » : le visuel `thecar.jpg` fourni par la
//      marque (studio sombre, aile et jante en lumière rasante),
//      recadré ici en 16/9 desktop et en portrait 896 × 1200 mobile
//      depuis le master 2160 × 3840 (conservé : hero-source-thecar.jpg).
// RIEN N'A ÉTÉ DÉTRUIT — tous les visuels historiques du hero restent
// dans public/, intacts et servables :
//   · hero-corniche-wide-hd.jpg / hero-corniche-mobile-hd.jpg (hero
//     précédent, dont 01 est la copie à l'octet près) ;
//   · hero-original-corniche-wide.jpg / -mobile.jpg (sauvegarde
//     explicite de ces deux-là) ;
//   · hero-original-backup-wide.jpg / -mobile.jpg et les hero-arche-*
//     (hero « arche mauresque », encore antérieur).
// Les quatre candidats du visuel 02 sont conservés eux aussi :
// hero-candidate-01…04.jpg.
// POUR REVENIR AU HÉRO SIMPLE VISUEL : il suffit de ne garder que
// l'entrée 01 dans `HERO_BACKDROPS` — rien d'autre à toucher, le
// fondu, le minuteur et l'indicateur disparaissent d'eux-mêmes.
// ------------------------------------------------------------
import bg01Mobile from "@public/hero-bg-01-mobile.jpg";
import bg01Desktop from "@public/hero-bg-01-wide.jpg";
import bg02Mobile from "@public/hero-bg-02-mobile.jpg";
import bg02Desktop from "@public/hero-bg-02-wide.jpg";

/** Temps d'affichage d'un visuel avant le fondu (ms) — lent, premium. */
const HOLD_MS = 11000;
/* Le fondu enchaîné dure 1,2 s — il est déclaré une seule fois, dans
   `.hero-plate` (globals.css) : le JS ne pilote que l'état actif. */

const HERO_BACKDROPS = [
  {
    key: "corniche",
    label: "01",
    mobile: bg01Mobile,
    desktop: bg01Desktop,
    alt:
      "Au coucher du soleil sur la corniche de Rabat-Salé, un SUV compact gris perle garé face à l'océan Atlantique — remparts dorés, maisons blanches de la kasbah et palmiers en arrière-plan",
  },
  {
    key: "route",
    label: "02",
    mobile: bg02Mobile,
    desktop: bg02Desktop,
    // Second plan décoratif : le premier visuel porte déjà la
    // description de la scène. Un alt vide évite de doubler
    // l'annonce au lecteur d'écran.
    alt: "",
  },
] as const;

export const HERO_ALT = HERO_BACKDROPS[0].alt;

/** Art direction : un seul visuel téléchargé selon le format. */
function plateSources(index: number) {
  const plate = HERO_BACKDROPS[index];
  const common = { alt: plate.alt, sizes: "100vw", quality: 74 };
  const desktop = getImageProps({ ...common, src: plate.desktop });
  const mobile = getImageProps({ ...common, src: plate.mobile });
  return {
    desktop: desktop.props.srcSet,
    mobile: mobile.props.srcSet,
    mobileFallback: mobile.props.src,
  };
}

/**
 * HERO BACKDROP — système de fond double, strictement interne au héros.
 *
 * Trois principes, et aucun autre :
 *   1. SEUL LE FOND CHANGE. Le contenu du héros (marque, titre, texte,
 *      CTA) est monté une fois et ne rejoue JAMAIS son entrée : ce
 *      composant ne porte que la photographie, le voile, la vignette et
 *      l'indicateur. Rien de ce qu'il fait ne remonte l'arbre React.
 *   2. LE FONDU EST LE SEUL MOUVEMENT DE LA TRANSITION — 1,2 s d'opacité
 *      (donc GPU), aucun glissement, aucun zoom de transition, aucune
 *      bascule de mise en page : zéro CLS, zéro reflow.
 *   3. ON N'ANIME PAS DANS LE VIDE. La rotation s'arrête quand l'onglet
 *      est masqué ou quand le héros est sorti de l'écran, et elle
 *      n'existe pas du tout sous `prefers-reduced-motion`.
 *
 * Performance : le second visuel n'est monté qu'APRÈS le chargement de
 * la page (idle) — il ne concurrence jamais le LCP du premier.
 */
export function HeroBackdrop() {
  const [index, setIndex] = useState(0);
  /** Le second visuel n'existe dans le DOM qu'une fois la page chargée. */
  const [secondaryMounted, setSecondaryMounted] = useState(false);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const mediaRef = useRef<HTMLDivElement | null>(null);
  /** Reste à courir du cycle en cours (ms) — survit aux pauses. */
  const remainingRef = useRef(HOLD_MS);

  const plates = useMemo(() => HERO_BACKDROPS.map((_, i) => plateSources(i)), []);

  // --- Mouvement réduit : aucune rotation, aucun Ken Burns. ---
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener?.("change", sync);
    return () => mq.removeEventListener?.("change", sync);
  }, []);

  // --- Le second visuel arrive après le premier rendu, jamais avant. ---
  useEffect(() => {
    let timer = 0;
    const arm = () => {
      const idle = (window as typeof window & {
        requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      }).requestIdleCallback;
      if (idle) idle(() => setSecondaryMounted(true), { timeout: 2000 });
      else timer = window.setTimeout(() => setSecondaryMounted(true), 1200);
    };
    if (document.readyState === "complete") arm();
    else window.addEventListener("load", arm, { once: true });
    return () => {
      window.removeEventListener("load", arm);
      if (timer) window.clearTimeout(timer);
    };
  }, []);

  // --- Onglet masqué ou héros hors écran : on ne dépense rien. ---
  useEffect(() => {
    const el = mediaRef.current;
    let onScreen = true;
    const sync = () => setPaused(document.hidden || !onScreen);

    document.addEventListener("visibilitychange", sync);
    const observer =
      el && typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            ([entry]) => {
              onScreen = entry.isIntersecting;
              sync();
            },
            { threshold: 0.05 },
          )
        : null;
    observer?.observe(el as Element);
    sync();

    return () => {
      document.removeEventListener("visibilitychange", sync);
      observer?.disconnect();
    };
  }, []);

  // --- Rotation automatique, reprenable. ---
  /** Le système est ARMÉ : deux visuels disponibles, mouvement autorisé. */
  const armed = secondaryMounted && !reduced;
  /** Il TOURNE : armé, et ni masqué ni sorti de l'écran. */
  const running = armed && !paused;
  useEffect(() => {
    if (!running) return;
    const start = Date.now();
    const wait = remainingRef.current;
    const id = window.setTimeout(() => {
      remainingRef.current = HOLD_MS;
      setIndex((i) => (i + 1) % HERO_BACKDROPS.length);
    }, wait);
    return () => {
      window.clearTimeout(id);
      // Pause : on garde le temps restant pour reprendre où l'on s'était
      // arrêté (jamais moins d'une demi-seconde, pour ne pas enchaîner).
      remainingRef.current = Math.max(600, wait - (Date.now() - start));
    };
  }, [running, index]);

  // --- Choix manuel : même fondu, timer remis à zéro, rien d'autre. ---
  const select = useCallback((next: number) => {
    remainingRef.current = HOLD_MS;
    setIndex(next);
  }, []);

  return (
    <>
      {/* Photographie — deux plaques superposées, une seule visible.
          Le conteneur porte la parallaxe (défilement + pointeur) ; chaque
          plaque porte son fondu ; le cadre intérieur porte la pose
          d'ouverture puis sa respiration. Les trois gestes ne se
          marchent jamais dessus. */}
      <div ref={mediaRef} className="hero-media" data-paused={paused || undefined}>
        {HERO_BACKDROPS.map((plate, i) => {
          const active = i === index;
          if (i === 1 && !secondaryMounted) {
            // Réservation de place uniquement : aucune requête réseau
            // tant que la page n'a pas fini de charger.
            return <div key={plate.key} className="hero-plate hero-plate--02" aria-hidden="true" />;
          }
          return (
            <div
              key={plate.key}
              className={`hero-plate hero-plate--0${i + 1}`}
              data-active={active ? "true" : "false"}
              data-mounted="true"
              aria-hidden={i === 1 ? "true" : undefined}
            >
              <picture>
                <source media="(min-width: 1024px)" srcSet={plates[i].desktop} sizes="100vw" />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={plates[i].mobileFallback}
                  srcSet={plates[i].mobile}
                  sizes="100vw"
                  alt={plate.alt}
                  width={896}
                  height={1200}
                  decoding="async"
                  fetchPriority={i === 0 ? "high" : "low"}
                  loading="eager"
                  /* Cadrage COMPOSÉ (jamais « center » générique) :
                     · téléphone (portrait) : ancrage à 78 % — le véhicule
                       tient la bande basse, entier, la coupe est prise
                       sur l'excédent de ciel ;
                     · desktop (paysage) : ancrage à 72 % — le véhicule
                       reste posé sur la route quel que soit le ratio. */
                  className={`hero-media__frame absolute inset-0 h-full w-full object-cover ${
                    i === 1
                      ? "object-[50%_50%] lg:object-[50%_50%]"
                      : "object-[50%_78%] lg:object-[50%_72%]"
                  }`}
                />
              </picture>
            </div>
          );
        })}
      </div>

      {/* Voile directionnel — il n'assombrit que là où le texte vit :
          vertical sur mobile (texte sur le ciel, véhicule préservé en
          bas), latéral à partir de lg (colonne de lecture à gauche —
          à droite en RTL — le véhicule garde sa lumière dorée). */}
      <div
        className="hero-scrim absolute inset-0"
        data-plate={HERO_BACKDROPS[index].label}
        aria-hidden="true"
      />
      {/* Vignette — elle ferme les quatre coins sans assombrir le centre :
          c'est ce qui donne à la photographie son cadrage de cinéma. */}
      <div className="hero-vignette pointer-events-none absolute inset-0" aria-hidden="true" />

      {/* Aucun fondu blanc en bas du héros — la carte de réservation
          flotte directement sur la photographie. La transition hero →
          réservation est portée par la carte elle-même (fond ivoire,
          ombre douce, bordure subtile), pas par un dégradé artificiel. */}

      {/* Indicateur — deux repères, pas un carrousel. Il dit seulement
          « il y a un second visuel », et le rouge de la charte n'y tient
          qu'un filet de quelques pixels. Masqué sur téléphone : le
          premier écran y est déjà dense, et la rotation se suffit. */}
      <div
        className="hero-dots absolute bottom-[104px] end-5 z-20 hidden items-center gap-2.5 sm:flex lg:bottom-[128px] lg:end-8"
        role="group"
        aria-label="Visuels du héros"
      >
        {HERO_BACKDROPS.map((plate, i) => {
          const active = i === index;
          return (
            <button
              key={plate.key}
              type="button"
              className="hero-dot"
              data-active={active ? "true" : "false"}
              aria-pressed={active}
              aria-label={`Visuel ${plate.label} sur 0${HERO_BACKDROPS.length}`}
              onClick={() => select(i)}
            >
              <span className="hero-dot__track" aria-hidden="true">
                {active && (
                  <span
                    /* `key` = index : le filet repart de zéro à chaque
                       bascule, y compris après un choix manuel. Une
                       PAUSE, elle, ne le remonte pas — c'est le CSS qui
                       gèle l'animation en place (`animation-play-state`),
                       pour qu'elle reste en phase avec le minuteur. */
                    key={index}
                    className="hero-dot__fill"
                    data-running={armed ? "true" : "false"}
                    style={{ animationDuration: `${HOLD_MS}ms` }}
                  />
                )}
              </span>
            </button>
          );
        })}
        <span className="hero-dots__count tabular-nums" aria-hidden="true">
          {HERO_BACKDROPS[index].label}
          <span className="hero-dots__sep">/</span>
          {`0${HERO_BACKDROPS.length}`}
        </span>
      </div>
    </>
  );
}
