"use client";

import * as m from "framer-motion/m";
import { useScroll, useTransform, type MotionValue } from "framer-motion";
import { useRef, type ReactNode, type RefObject } from "react";
import { MotionBoundary } from "@/components/motion/motion-boundary";
import { useMotionGate } from "@/components/motion/motion-provider";
import { useBelowFoldArm } from "@/components/motion/use-below-fold";
import { useSmoothed } from "@/components/motion/use-smoothed";

/* ============================================================
   EFFETS LIÉS AU DÉFILEMENT — la page elle-même tient la commande.
   ------------------------------------------------------------
   Ces effets ne sont pas « joués » : ils SUIVENT la position de la page,
   dans les deux sens. Ils fonctionnent donc aussi au doigt, sur téléphone,
   où l'inclinaison au pointeur n'existe pas.

   Même règle que partout : un effet n'est armé que si son élément est
   entièrement SOUS l'écran quand le moteur arrive (`useBelowFoldArm`).
   Sinon — et toujours côté serveur, sans JavaScript ou en mouvement
   réduit — l'élément est rendu à plat, sans style en ligne.
   ============================================================ */

/** Nervosité du lissage des effets liés au défilement, par seconde (`useSmoothed`). */
const SMOOTH = 10;

/** Interpolation linéaire bornée : `t` hors de [0, 1] est ramené dans l'intervalle. */
function lerp(from: number, to: number, t: number): number {
  return from + (to - from) * Math.min(1, Math.max(0, t));
}

function perspectiveTemplate(_: unknown, generated: string): string {
  return generated ? `perspective(1100px) ${generated}` : "none";
}

/**
 * ScrollTilt — « dépliage » 3D d'un grand visuel.
 *
 * Le bloc arrive couché en arrière (`rotateX`), légèrement réduit, et se
 * redresse à mesure qu'il monte dans l'écran ; il est parfaitement à plat
 * — donc net, et utilisable — avant d'atteindre le centre de l'écran.
 * Charnière au bord BAS : le visuel se lève comme un écran qu'on ouvre.
 *
 * Remplace un `<div>` existant sans rien changer à la mise en page :
 * mêmes classes, même boîte, seule `transform` (et un peu d'opacité) varie.
 */
export function ScrollTilt({
  children,
  className,
  tilt = 14,
  scale = 0.93,
  rise = 28,
}: {
  children: ReactNode;
  className?: string;
  /** Inclinaison de départ, en degrés. */
  tilt?: number;
  /** Échelle de départ. */
  scale?: number;
  /** Décalage vertical de départ, en pixels. */
  rise?: number;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const armed = useBelowFoldArm(ref);
  // 0 : le haut du bloc touche le bas de l'écran · 1 : son centre atteint 62 % de la hauteur.
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "center 0.62"] });
  const progress = useSmoothed(scrollYProgress, SMOOTH);
  const rotateX = useTransform(progress, (p) => lerp(tilt, 0, p));
  const s = useTransform(progress, (p) => lerp(scale, 1, p));
  const y = useTransform(progress, (p) => lerp(rise, 0, p));
  const opacity = useTransform(progress, (p) => lerp(0.6, 1, p / 0.4));

  return (
    <MotionBoundary>
      <m.div
        ref={ref}
        className={className}
        data-scroll-tilt={armed ? "on" : undefined}
        transformTemplate={perspectiveTemplate}
        style={armed ? { rotateX, scale: s, y, opacity, transformOrigin: "50% 100%" } : undefined}
      >
        {children}
      </m.div>
    </MotionBoundary>
  );
}

/**
 * Progression d'une frise verticale — 0 quand son haut atteint la ligne de
 * lecture (62 % de la hauteur d'écran), 1 quand son bas l'atteint : la
 * pointe du tracé reste donc sur cette ligne pendant toute la traversée.
 * Lissée (`useSmoothed`) : au pas de molette, le tracé s'allonge au lieu de
 * sauter.
 *
 * Pas d'armement « sous l'écran » ici : le tracé est un calque AJOUTÉ sur un
 * contenu toujours visible — rien n'est masqué en attendant, il n'y a donc
 * aucun état de départ à protéger. `active` est faux tant que le moteur
 * n'est pas chargé, et toujours faux sous `prefers-reduced-motion`.
 *
 * Les éléments `m` qui consomment `progress` doivent être rendus sous un
 * `MotionBoundary` (voir `ProcessStepper`).
 */
export function useScrollDraw(target: RefObject<HTMLElement | null>): { active: boolean; progress: MotionValue<number> } {
  const { ready, reduced } = useMotionGate();
  const { scrollYProgress } = useScroll({ target, offset: ["start 0.62", "end 0.62"] });
  const progress = useSmoothed(scrollYProgress, SMOOTH);
  return { active: ready && !reduced, progress };
}
