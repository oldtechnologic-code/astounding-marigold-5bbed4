"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

/**
 * HeroLine — trait rouge animé du héros (Ahmed Red Cars), sur les 3 slides.
 *
 * Le trait est ancré à la DERNIÈRE ligne du titre de chaque slide (8 px sous
 * son bas) et suit donc le titre, y compris sur la slide 3 où il est plus bas
 * à cause du label « NOUVEAUTÉ · HIVER 2026 ».
 *
 * Géométrie calculée en pixels réels (pas de viewBox fixe 360 × 48) :
 *   W  = largeur de l'écran (le SVG fait 100vw) ;
 *   sx = position de la marche = fin de la dernière ligne du titre + 14 px,
 *        limité à (W − 48) pour qu'il reste toujours un segment bas visible,
 *        fallback 54 px si la mesure est indisponible.
 *   y0 = 2 (segment haut).
 *
 *   Path : M -2 y0 H (sx−4) Q sx y0 (sx−0.5) (y0+4)
 *          L (sx−8.5) (y0+39.5) Q (sx−9) (y0+44.5) (sx−4) (y0+44.5) H (W+2)
 *
 * Épaisseur 2,5 px, stroke-linecap: butt, stroke-linejoin: round,
 * couleur var(--hero-line-color) = var(--brand-red), aucun halo / ombre / dégradé.
 *
 * Animation CSS uniquement, cycle 5 s linéaire (inchangée) :
 *   dessin 0 → 1,5 s, pause 1,5 → 1,9 s, effacement 1,9 → 2,35 s,
 *   invisible 2,35 → 5 s, boucle tant que la slide est active.
 *
 * Redémarrage à chaque changement de slide via `restartKey` (remontage React).
 * Seule la slide active anime ; pause avec le carrousel (survol, focus,
 * onglet masqué) ; figé sous prefers-reduced-motion.
 *
 * Intégration : le SVG se place À L'INTÉRIEUR du conteneur du titre
 * (position: relative), `left: 0`, `width: 100vw`,
 * `top: calc(100% + 8px)`. Il est retiré du flux, ne pousse aucun élément,
 * reste sous le texte (z-index: -1), au-dessus du fond.
 * pointer-events: none, aria-hidden="true".
 */

interface HeroLineProps {
  /** Clé de redémarrage : change à chaque visuel du carrousel. */
  restartKey: string;
  /** Ref sur le dernier span (dernière ligne) du titre, pour mesurer sa largeur. */
  titleRef: React.RefObject<HTMLSpanElement | null>;
}

const Y0 = 2;           // segment haut, à 2 px du haut du viewBox
const STEP_OFFSET = 14; // marche à 14 px à droite de la fin du texte
const SEGMENT_GAP = 44; // écart entre les deux segments (y0 → y0 + 44.5 ≈ 46.5)
const MIN_TAIL = 48;    // le segment bas doit faire au moins 48 px
const FALLBACK_SX = 54; // position de marche par défaut si mesure indisponible

export function HeroLine({ restartKey, titleRef }: HeroLineProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [path, setPath] = useState("");
  const [viewBox, setViewBox] = useState("0 0 360 48");

  const compute = useCallback(() => {
    const svg = svgRef.current;
    const span = titleRef.current;
    if (!svg) return;

    // W = largeur de l'écran (le SVG fait 100vw, ancré au bord gauche).
    const W = window.innerWidth || 360;

    // sx : position de la marche (fin du dernier ligne du titre + 14 px).
    let sx = FALLBACK_SX;
    if (span) {
      // offsetLeft/offsetWidth sont relatifs au conteneur (h1, position: relative),
      // donc dans le même repère que le SVG (left: 0).
      sx = Math.round(span.offsetLeft + span.offsetWidth) + STEP_OFFSET;
    }

    // Limite : il doit rester un segment bas visible d'au moins MIN_TAIL px.
    const maxSx = W - MIN_TAIL;
    if (sx > maxSx) sx = maxSx;
    if (sx < 0) sx = 0;

    const yBottom = Y0 + SEGMENT_GAP; // ≈ 46.5
    const d = `M -2 ${Y0} H ${sx - 4} Q ${sx} ${Y0} ${sx - 0.5} ${Y0 + 4} L ${sx - 8.5} ${yBottom - 0.5} Q ${sx - 9} ${yBottom} ${sx - 4} ${yBottom} H ${W + 2}`;

    setPath(d);
    setViewBox(`0 0 ${W} 48`);
  }, [titleRef]);

  // Première mesure dès le montage (disponibilité du ref + redémarrage à chaque slide).
  useLayoutEffect(() => {
    compute();
  }, [compute, restartKey]);

  // ResizeObserver sur le span mesuré et sur le parent du SVG pour suivre
  // le redimensionnement et le changement de langue.
  useEffect(() => {
    const ro = new ResizeObserver(compute);
    const span = titleRef.current;
    const svg = svgRef.current;
    if (span) ro.observe(span);
    if (svg?.parentElement) ro.observe(svg.parentElement);
    window.addEventListener("resize", compute);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", compute);
    };
  }, [compute, titleRef]);

  // Recalcul à chaque changement de slide.
  useEffect(() => {
    compute();
  }, [compute, restartKey]);

  return (
    <svg
      key={restartKey}
      ref={svgRef}
      className="hero-line"
      aria-hidden="true"
      focusable="false"
      viewBox={viewBox}
      style={{ width: "100vw", height: "auto" }}
      overflow="visible"
    >
      <path
        className="hero-line__path"
        d={path}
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
