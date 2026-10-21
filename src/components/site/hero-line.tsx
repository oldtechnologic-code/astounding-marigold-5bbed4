"use client";

/**
 * HeroLine — trait rouge animé du héros (Ahmed Red Cars), sur les 3 slides.
 *
 * Dessin (mesuré pour un écran de 360 px, viewBox 360 × 48) :
 *   · segment haut : horizontal, du bord gauche (x = 0) jusqu'à x ≈ 54 ;
 *   · coin arrondi (rayon ≈ 4) puis marche vers le bas, légèrement à gauche :
 *     de (x ≈ 55, y ≈ 5) à (x ≈ 47, y ≈ 42) — ≈ 8 px de décalage horizontal
 *     sur ≈ 40 px de hauteur ;
 *   · second coin arrondi (rayon ≈ 4) puis segment bas horizontal jusqu'au
 *     bord droit de l'écran (x = 360, le trait sort de l'écran).
 *   · écart entre les deux segments : ≈ 44 px ; épaisseur 2,5 px ;
 *     stroke-linecap: butt ; stroke-linejoin: round ; couleur #F82223 via
 *     le jeton CSS --hero-line-color ; aucun halo, ombre ou dégradé.
 *
 * Animation CSS uniquement, cycle de 5 s, linéaire :
 *   0 → 1,5 s   dessin, tête à ≈ 270 px/s (bord gauche → bord droit) ;
 *   1,5 → 1,9 s pause, trait entièrement visible ;
 *   1,9 → 2,35 s effacement de gauche à droite (queue sur le même chemin) ;
 *   2,35 → 5 s   rien, puis la boucle recommence tant que la slide est active.
 *
 * Contrôle (aucune librairie, aucun JavaScript d'animation) :
 *   · le trait ne dessine que sur la slide active :
 *     `.hero-slider__content[data-active="true"] .hero-line__path`
 *   · il se met en pause avec le carrousel (survol, focus clavier, onglet
 *     masqué) : `.hero-slider[data-paused="true"] .hero-line__path`
 *   · sous `prefers-reduced-motion: reduce`, le trait est figé et totalement
 *     visible, sans animation.
 *
 * Redémarrage à chaque changement de slide : le SVG reçoit une `key`
 * (`restartKey`) qui change à chaque visuel → remontage React → l'animation
 * repart de 0 s.
 *
 * Intégration : le SVG se place À L'INTÉRIEUR du conteneur du titre de chaque
 * slide, sur un ancêtre `position: relative`, avec
 * `top: calc(100% + 14 px)` (14 px sous le bas du dernier ligne du titre).
 * Il est retiré du flux (position: absolute) : il ne pousse aucun autre
 * élément, reste sous le texte (z-index: -1) et au-dessus de l'image de fond.
 */

export interface HeroLineProps {
  /** Clé de redémarrage : doit changer à chaque visuel du carrousel. */
  restartKey: string;
}

const LINE_PATH =
  "M -2 2 H 52 Q 56 2 55.5 6 L 47.5 41.5 Q 47 46.5 52 46.5 H 362";

export function HeroLine({ restartKey }: HeroLineProps) {
  return (
    <svg
      key={restartKey}
      className="hero-line"
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 360 48"
      width="100vw"
      height="auto"
      overflow="visible"
    >
      <path
        className="hero-line__path"
        d={LINE_PATH}
        pathLength="100"
        fill="none"
        stroke="var(--hero-line-color)"
        strokeWidth="2.5"
        strokeLinecap="butt"
        strokeLinejoin="round"
      />
    </svg>
  );
}
