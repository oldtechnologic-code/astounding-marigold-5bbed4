"use client";

import { useEffect, useMemo, useRef } from "react";
// `getImageProps` sert l'art direction par `<picture>` : un seul fichier
// téléchargé par format (portrait sur téléphone, paysage à partir de lg),
// tout en gardant l'optimiseur Next (AVIF/WebP, variantes responsives).
import { getImageProps } from "next/image";
import { HERO_FADE_MS, useHeroSlides } from "@/components/site/hero-slides";
// ------------------------------------------------------------
// LES DEUX PHOTOGRAPHIES EXISTANTES DU HÉROS.
// 01 — « corniche dorée » : la côte de Rabat-Salé au couchant,
//      véhicule face à l'Atlantique.
// 02 — « signature rouge » : studio sombre, aile et jante en lumière
//      rasante. Ces deux visuels alternent en fondu derrière le même
//      contenu fixe ; aucun texte ne change avec la photographie.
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
// POUR FIGER le fond sur le visuel 01 : passer `HERO_ROTATE` à `false`
// dans hero-slides.tsx. Le minuteur vit dans ce provider ; le texte du
// Hero, indépendant, ne change jamais avec la photographie.
// ------------------------------------------------------------
import bg01Mobile from "@public/hero-bg-01-mobile.jpg";
import bg01Desktop from "@public/hero-bg-01-wide.jpg";
import bg02Mobile from "@public/hero-bg-02-mobile.jpg";
import bg02Desktop from "@public/hero-bg-02-wide.jpg";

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
    key: "signature",
    label: "02",
    mobile: bg02Mobile,
    desktop: bg02Desktop,
    // Second plan décoratif : l'alt vide évite de doubler le contenu
    // stable du Hero au lecteur d'écran.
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
 * HERO BACKDROP — la photographie du héros, et rien d'autre.
 *
 * Trois principes, et aucun autre :
 *   1. La photographie suit l'horloge indépendante de `HeroSlidesProvider`.
 *      Le contenu (marque, titre, texte, CTA et offre) ne s'abonne pas à
 *      cette horloge et ne rejoue donc jamais son entrée.
 *   2. Le fondu est le seul mouvement de transition : opacité GPU, aucune
 *      translation, aucun zoom de transition et aucune mise en page qui
 *      bouge.
 *   3. La rotation s'arrête quand l'onglet est masqué ou le Hero hors
 *      écran, et elle n'existe pas sous `prefers-reduced-motion`.
 *
 * Performance : le second visuel n'est monté qu'après le chargement de
 * la page (idle), puis l'horloge attend son chargement réel. Il ne bloque
 * jamais l'image initiale ni son rendu.
 */
export function HeroBackdrop() {
  const {
    index,
    cycle,
    select,
    armed,
    paused,
    secondaryMounted,
    secondaryReady,
    reportSecondaryReady,
    holdMs,
    reportVisible,
  } = useHeroSlides();
  const mediaRef = useRef<HTMLDivElement | null>(null);

  const plates = useMemo(() => HERO_BACKDROPS.map((_, i) => plateSources(i)), []);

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
              aria-hidden={i === 1 || !active ? "true" : undefined}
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
                  onLoad={i === 1 ? reportSecondaryReady : undefined}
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
          à droite en RTL — le véhicule garde sa lumière dorée).
          Il SUIT la scène : le visuel 02 est déjà un studio noir, il
          n'a presque pas besoin d'être voilé. */}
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

      {/* Indicateur — deux repères discrets. Le filet rouge suit la pose
          complète de chaque visuel, puis se fige pendant le fondu.
          Masqué sur téléphone : le premier écran y est déjà dense. */}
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
              disabled={i === 1 && !secondaryReady}
              aria-pressed={active}
              aria-label={`Visuel ${plate.label} sur 0${HERO_BACKDROPS.length}`}
              onClick={() => select(i)}
            >
              <span className="hero-dot__track" aria-hidden="true">
                {active && (
                  <span
                    /* Le cycle redémarre le filet après une bascule ou
                       un choix manuel ; une pause le gèle sur place. */
                    key={cycle}
                    className="hero-dot__fill"
                    data-running={armed ? "true" : "false"}
                    style={{
                      animationDuration: `${holdMs}ms`,
                      animationDelay: cycle === 0 ? "0ms" : `${HERO_FADE_MS}ms`,
                    }}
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
