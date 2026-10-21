"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

export type HeroLineAnchor = "title" | "cta";

interface HeroLineProps {
  /** Clé de redémarrage : change à chaque visuel du carrousel. */
  restartKey: string;
  /** Emplacement du trait : "title" (défaut, slides 1 et 3) ou "cta" (slide 2). */
  lineAnchor?: HeroLineAnchor;
  /** Ref sur le dernier span (dernière ligne) du titre, pour mesurer sa fin. */
  titleRef: React.RefObject<HTMLElement | null>;
  /** Ref sur le bouton principal ("Réserver"), pour mesurer son bord (mode "cta"). */
  ctaRef?: React.RefObject<HTMLElement | null>;
  /** Ref sur le conteneur de la rangée de boutons (mode "cta"). */
  actionsRef?: React.RefObject<HTMLElement | null>;
  /** Callback si l'espace sous les boutons est insuffisant (< 22 px) → repli sous le titre. */
  onFallbackToTitle?: (fallback: boolean) => void;
}

const Y0 = 2;                   // segment haut, à 2 px du haut du viewBox
const TOP_OFFSET = 8;           // 8 px sous le bas de l'ancre (titre ou rangée de boutons)
const SAFETY_MARGIN = 10;       // 10 px de marge de sécurité au-dessus de la carte de réservation
const STEP_OFFSET = 14;         // marche à 14 px après le bord du texte / bouton
const DEFAULT_STEP_HEIGHT = 44; // hauteur normale de la marche
const MIN_STEP_HEIGHT = 22;     // hauteur minimale de la marche
const MIN_TAIL = 48;            // segment bas d'au moins 48 px
const FALLBACK_TITLE_SX = 54;   // marche par défaut sous le titre
const FALLBACK_CTA_SX = 159;    // marche par défaut après le bouton "Réserver" (sur 360 px)

export function HeroLine({
  restartKey,
  lineAnchor = "title",
  titleRef,
  ctaRef,
  actionsRef,
  onFallbackToTitle,
}: HeroLineProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [path, setPath] = useState("");
  const [viewBox, setViewBox] = useState("0 0 360 48");

  const compute = useCallback(() => {
    const svg = svgRef.current;
    if (!svg) return;

    const hero = svg.closest(".hero-slider") as HTMLElement | null;
    const parent = svg.parentElement;
    const heroRect = hero?.getBoundingClientRect();
    const W = Math.round(heroRect?.width || window.innerWidth || 360);
    const heroLeft = heroRect?.left ?? 0;

    // Aligne le bord gauche du SVG sur le bord gauche réel du hero (x = 0 de l'écran),
    // en annulant le padding horizontal (px-4 / sm:px-6 / lg:px-8) du conteneur parent.
    if (parent) {
      const parentRect = parent.getBoundingClientRect();
      svg.style.left = `${Math.round((heroLeft - parentRect.left) * 100) / 100}px`;
      svg.style.right = "auto";
      svg.style.width = `${W}px`;
    }

    const isRtl =
      document.documentElement.dir === "rtl" || Boolean(svg.closest('[dir="rtl"]'));

    // Calcul de la hauteur de marche (44 px sous le titre ; adaptative entre 22 et 44 px sous les boutons).
    let stepHeight = DEFAULT_STEP_HEIGHT;
    const actionsEl = actionsRef?.current;
    if (lineAnchor === "cta" && actionsEl) {
      const bookingEl = document.getElementById("reservation");
      if (bookingEl) {
        const actionsRect = actionsEl.getBoundingClientRect();
        const bookingRect = bookingEl.getBoundingClientRect();
        // Annule la translation initiale éventuelle de Reveal (translateY) pour mesurer la position finale.
        let revealOffsetY = 0;
        const revealEl = bookingEl.closest(".reveal") as HTMLElement | null;
        if (revealEl) {
          const tr = getComputedStyle(revealEl).transform;
          if (tr && tr !== "none") {
            const match = tr.match(/matrix\([^,]+,[^,]+,[^,]+,[^,]+,[^,]+,\s*([-\d.]+)\)/);
            if (match) revealOffsetY = parseFloat(match[1]) || 0;
          }
        }
        const bookingTop = bookingRect.top - revealOffsetY;
        const rawGap = bookingTop - actionsRect.bottom;
        const availableSpace = rawGap - TOP_OFFSET - SAFETY_MARGIN;

        // Si même à 22 px la ligne ne tient pas sans toucher/passer sous la carte : repli sous le titre.
        if (rawGap < TOP_OFFSET + MIN_STEP_HEIGHT + 2) {
          onFallbackToTitle?.(true);
          return;
        }
        onFallbackToTitle?.(false);
        stepHeight = Math.round(
          Math.max(MIN_STEP_HEIGHT, Math.min(DEFAULT_STEP_HEIGHT, availableSpace)),
        );
      }
    }

    // Mesure de la position de la marche (sx) en coordonnées réelles du hero.
    const measureEl = lineAnchor === "cta" ? ctaRef?.current : titleRef.current;
    const fallbackSx = lineAnchor === "cta" ? FALLBACK_CTA_SX : FALLBACK_TITLE_SX;

    let sx = isRtl ? W - fallbackSx : fallbackSx;
    if (measureEl) {
      let rect = measureEl.getBoundingClientRect();
      // Pour un titre multi-lignes, prend le rect de la dernière ligne de texte si disponible.
      if (lineAnchor === "title") {
        const rects = measureEl.getClientRects();
        if (rects.length > 0) {
          rect = rects[rects.length - 1];
        }
      }
      if (rect.width > 0) {
        if (isRtl) {
          sx = Math.round(rect.left - heroLeft) - STEP_OFFSET;
        } else {
          sx = Math.round(rect.right - heroLeft) + STEP_OFFSET;
        }
      }
    }

    // Limite : conserver au moins 48 px de segment bas visible.
    if (isRtl) {
      if (sx < MIN_TAIL) sx = MIN_TAIL;
      if (sx > W) sx = W;
    } else {
      const maxSx = W - MIN_TAIL;
      if (sx > maxSx) sx = maxSx;
      if (sx < 0) sx = 0;
    }

    // Même forme : coins arrondis de rayon ≈ 4, diagonale légèrement inclinée proportionnelle à la hauteur.
    const yBottom = Y0 + stepHeight;
    const shift = +((9 * stepHeight) / DEFAULT_STEP_HEIGHT).toFixed(2);
    const diagX = +(shift - 0.5).toFixed(2);
    const cornerBottomX = +(shift - 5).toFixed(2);

    const d = isRtl
      ? `M ${W + 2} ${Y0} H ${sx + 4} Q ${sx} ${Y0} ${sx + 0.5} ${Y0 + 4} L ${sx + diagX} ${yBottom - 0.5} Q ${sx + shift} ${yBottom} ${sx + cornerBottomX} ${yBottom} H -2`
      : `M -2 ${Y0} H ${sx - 4} Q ${sx} ${Y0} ${sx - 0.5} ${Y0 + 4} L ${sx - diagX} ${yBottom - 0.5} Q ${sx - shift} ${yBottom} ${sx - cornerBottomX} ${yBottom} H ${W + 2}`;

    const svgHeight = Math.ceil(yBottom + 4);
    setPath(d);
    setViewBox(`0 0 ${W} ${svgHeight}`);
  }, [lineAnchor, titleRef, ctaRef, actionsRef, onFallbackToTitle]);

  useLayoutEffect(() => {
    compute();
  }, [compute, restartKey]);

  useEffect(() => {
    const ro = new ResizeObserver(compute);
    const span = titleRef.current;
    const cta = ctaRef?.current;
    const actions = actionsRef?.current;
    const svg = svgRef.current;
    const hero = svg?.closest(".hero-slider");
    const booking = document.getElementById("reservation");
    if (span) ro.observe(span);
    if (cta) ro.observe(cta);
    if (actions) ro.observe(actions);
    if (svg?.parentElement) ro.observe(svg.parentElement);
    if (hero) ro.observe(hero);
    if (booking) ro.observe(booking);

    const mo = new MutationObserver(compute);
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["dir", "lang"],
    });

    window.addEventListener("resize", compute);
    return () => {
      ro.disconnect();
      mo.disconnect();
      window.removeEventListener("resize", compute);
    };
  }, [compute, titleRef, ctaRef, actionsRef]);

  useEffect(() => {
    compute();
  }, [compute, restartKey]);

  return (
    <svg
      key={restartKey}
      ref={svgRef}
      className="hero-line"
      data-anchor={lineAnchor}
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
