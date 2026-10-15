"use client";

import { useEffect, useMemo, useRef } from "react";
// `getImageProps` sert l'art direction par `<picture>` : un seul fichier
// téléchargé par format (portrait sur téléphone, paysage à partir de lg),
// tout en gardant l'optimiseur Next (AVIF/WebP, variantes responsives).
import { getImageProps } from "next/image";
import { useHeroSlides } from "@/components/site/hero-slides";
import { useI18n } from "@/components/site/i18n-provider";
import { fill } from "@/lib/messages";
// ------------------------------------------------------------
// LES DEUX PHOTOGRAPHIES DU HÉROS — deux scènes, deux récits.
// 01 — « corniche dorée » : LA PHOTOGRAPHIE HISTORIQUE DU SITE,
//      inchangée (copie à l'octet près de hero-corniche-*-hd.jpg,
//      eux-mêmes conservés dans public/, ainsi que
//      hero-original-corniche-*.jpg et les hero-arche-* d'origine).
//      Elle porte LE VOYAGE ET LA SÉRÉNITÉ : la côte de Rabat-Salé au
//      couchant, le véhicule posé face à l'Atlantique.
//      → texte de scène 01 (lib/messages.ts → hero.slides[0]).
// 02 — « famille » (PHOTO FOURNIE PAR LE CLIENT, voir plus bas). Ancien visuel 02 « signature rouge » : `thecar.jpg` fourni par la
//      marque (studio sombre, aile et jante en lumière rasante),
//      recadré ici en 16/9 desktop et en portrait 896 × 1200 mobile
//      depuis le master 2160 × 3840 (conservé : hero-source-thecar.jpg).
//      Elle porte LE LUXE AUTOMOBILE.
//      → texte de scène 02 (lib/messages.ts → hero.slides[1]).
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
// POUR REVENIR AU HÉRO SIMPLE VISUEL : passer `HERO_ROTATE` à `false`
// dans hero-slides.tsx — le fondu, le minuteur, l'indicateur et le
// second texte s'effacent d'eux-mêmes.
// LE MINUTEUR N'EST PAS ICI : il vit dans hero-slides.tsx, au-dessus
// de la photographie ET du texte, pour qu'ils changent ENSEMBLE.
// ------------------------------------------------------------
import bg01Mobile from "@public/hero-rabat-01-mobile.webp";
import bg01Desktop from "@public/hero-rabat-01-wide.webp";
import bg02Mobile from "@public/hero-famille-mobile.webp";
import bg02Desktop from "@public/hero-famille-wide.webp";

const HERO_BACKDROPS = [
  {
    key: "corniche",
    label: "01",
    mobile: bg01Mobile,
    desktop: bg01Desktop,
    alt:
      "Calandre d'une berline grise garée dans une rue de Rabat, reflets de la ville sur le capot — photographie : HamZa NOUASRIA / Unsplash",
    altAr: "واجهة سيارة سيدان رمادية متوقفة في أحد شوارع الرباط مع انعكاسات المدينة على غطاء المحرك",
    altEn: "Grille of a grey saloon parked on a street in Rabat, the city reflected on the bonnet — photograph: HamZa NOUASRIA / Unsplash",
  },
  {
    key: "famille",
    label: "02",
    mobile: bg02Mobile,
    desktop: bg02Desktop,
    // Photographie fournie par le client (famille sur la plage, SUV
    // blanc). Master agrandi en Lanczos : 2560 × 1151 (desktop) et
    // 1200 × 1600 (mobile, ciel prolongé en haut pour loger le texte).
    alt:
      "Une famille joue sur une plage au bord de l'océan : le père soulève sa fille, la mère ouvre les bras, à côté d'un SUV blanc au coffre ouvert",
    altAr: "عائلة تلهو على شاطئ البحر: الأب يرفع ابنته والأم تفتح ذراعيها بجانب سيارة دفع رباعي بيضاء وصندوقها مفتوح",
    altEn: "A family playing on a beach by the ocean: the father lifts his daughter, the mother opens her arms, next to a white SUV with its boot open",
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
 *   1. LE FOND ET LE TEXTE CHANGENT ENSEMBLE. Ce composant ne décide
 *      plus du moment : il lit l'index de `HeroSlidesProvider`, le même
 *      que celui qui pilote le texte de la scène. Le squelette du héros
 *      (marque, filet, boutons) ne rejoue jamais son entrée.
 *   2. LE FONDU EST LE SEUL MOUVEMENT DE LA TRANSITION — une opacité
 *      longue (donc GPU), aucun glissement, aucun zoom de transition,
 *      aucune bascule de mise en page : zéro CLS, zéro reflow.
 *   3. ON N'ANIME PAS DANS LE VIDE. La rotation s'arrête quand l'onglet
 *      est masqué ou quand le héros est sorti de l'écran, et elle
 *      n'existe pas du tout sous `prefers-reduced-motion`.
 *
 * Performance : le second visuel n'est monté qu'APRÈS le chargement de
 * la page (idle) — il ne concurrence jamais le LCP du premier.
 */
export function HeroBackdrop() {
  const { index, select, armed, paused, secondaryMounted, holdMs, reportVisible } = useHeroSlides();
  const { t, locale } = useI18n();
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
              aria-hidden={i === 1 && !active ? "true" : undefined}
            >
              <picture>
                <source media="(min-width: 1024px)" srcSet={plates[i].desktop} sizes="100vw" />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={plates[i].mobileFallback}
                  srcSet={plates[i].mobile}
                  sizes="100vw"
                  alt={locale === "ar" && "altAr" in plate ? plate.altAr : locale === "en" && "altEn" in plate ? plate.altEn : plate.alt}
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
                      ? "object-[50%_62%] lg:object-[42%_50%]"
                      : "object-[50%_55%] lg:object-[50%_45%]"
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

      {/* Dégradé de lisibilité — transparent en haut, NOIR à 65 % en bas.
          Il appartient au FOND, jamais au contenu : il reste donc en place
          quelle que soit la diapo affichée (les deux visuels le portent),
          et il ne participe à aucun fondu. Il assoit la carte de
          réservation sur la photographie et détache le bas de l'image.
          TÉLÉPHONE UNIQUEMENT (≤ 639 px) : au-delà, le voile directionnel
          et la vignette tiennent déjà ce rôle — rien ne change sur grand
          écran. Toute la règle vit dans `globals.css` (`.hero-bottom-shade`). */}
      <div className="hero-bottom-shade" aria-hidden="true" />

      {/* Aucun fondu blanc en bas du héros — la carte de réservation
          flotte directement sur la photographie. La transition hero →
          réservation est portée par la carte elle-même (fond ivoire,
          ombre douce, bordure subtile), pas par un dégradé artificiel. */}

      {/* Indicateur — deux repères, pas un carrousel. Il dit « il y a une
          seconde scène », et le filet rouge de la charte avance pendant
          la pose : les deux scènes durent exactement le même temps, et
          cela se VOIT. Masqué sur téléphone : le premier écran y est
          déjà dense, et la rotation se suffit. */}
      <div
        className="hero-dots absolute bottom-[104px] end-5 z-20 hidden items-center gap-2.5 sm:flex lg:bottom-[128px] lg:end-8"
        role="group"
        aria-label={t.a11y.heroImages}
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
              aria-label={fill(t.a11y.heroImageN, { n: plate.label, total: `0${HERO_BACKDROPS.length}` })}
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
                    style={{ animationDuration: `${holdMs}ms` }}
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
