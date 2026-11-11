"use client";

import * as m from "framer-motion/m";
import type { Variants } from "framer-motion";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { MotionBoundary } from "@/components/motion/motion-boundary";
import { useMotionGate } from "@/components/motion/motion-provider";

/**
 * Reveal — apparition contrôlée au défilement, portée par Framer Motion.
 *
 * L'API est celle d'avant (`variant`, `delay`, `className`, `stagger()`) :
 * aucun appel existant n'a changé. Seul le moteur change — un ressort
 * amorti au lieu d'une transition CSS — et, pour les cartes, une entrée en
 * PROFONDEUR : la carte se redresse de quelques degrés en se posant.
 *
 * CE QUE LE COMPOSANT GARANTIT
 *   · Le HTML servi est l'état final (opacité 1, aucun décalage) : rien
 *     n'est masqué pour un robot d'indexation, sans JavaScript, ou tant
 *     que le moteur d'animation n'est pas chargé.
 *   · Un bloc n'est « armé » (masqué en attente) que s'il se trouve
 *     ENTIÈREMENT sous l'écran au moment où le moteur arrive. Ce qui est
 *     déjà visible — ou déjà dépassé — ne bouge jamais : aucun flash,
 *     aucun effet sur le LCP ni sur le CLS (seuls `transform` et
 *     `opacity` sont animés).
 *   · Jouée UNE seule fois, puis l'élément retrouve `transform: none`
 *     (aucune couche graphique conservée, aucun contexte d'empilement).
 *   · `prefers-reduced-motion: reduce` : aucun bloc n'est armé.
 *   · À l'impression, tout est visible (`motion.css`).
 *
 * QUATRE VARIANTES, une seule intention : la course est proportionnée à
 * ce qu'elle révèle.
 *   · `lead`  — chapeau de section : le bloc monte, et l'étiquette, le
 *               titre puis le sous-titre de `SectionHeading` se posent
 *               l'un après l'autre (cascade) ;
 *   · `card`  — carte : montée + légère bascule 3D (perspective 1000 px) ;
 *   · `line`  — ligne éditoriale (listes à filets) : course courte ;
 *   · `default` / `none` — réglage de base.
 *
 * DÉSACTIVER DEPUIS LA CSS — une section qui pilote elle-même son entrée
 * sur un palier donné pose `--reveal: off` sur le bloc (voir `motion.css`) :
 * le bloc n'est alors jamais armé sur ce palier.
 */
export type RevealVariant = "default" | "card" | "line" | "lead" | "none";

/** `static` : rendu serveur · `armed` : masqué sous l'écran · `shown` : entrée en cours · `done` : au repos. */
type Phase = "static" | "armed" | "shown" | "done";

const INSTANT = { duration: 0 } as const;

/** Ressort défini par sa durée perçue : `bounce: 0` = amorti critique, sans rebond. */
function spring(duration: number, bounce = 0) {
  return { type: "spring" as const, duration, bounce };
}

/** `custom` = délai en secondes (cascade des grilles, voir `stagger`). */
const VARIANTS: Record<RevealVariant, Variants> = {
  default: {
    hidden: { opacity: 0, y: 22, transition: INSTANT },
    shown: (delay: number) => ({ opacity: 1, y: 0, transition: { ...spring(0.8), delay } }),
  },
  none: {
    hidden: { opacity: 0, y: 22, transition: INSTANT },
    shown: (delay: number) => ({ opacity: 1, y: 0, transition: { ...spring(0.8), delay } }),
  },
  line: {
    hidden: { opacity: 0, y: 16, transition: INSTANT },
    shown: (delay: number) => ({ opacity: 1, y: 0, transition: { ...spring(0.7), delay } }),
  },
  lead: {
    hidden: { opacity: 0, y: 14, transition: INSTANT },
    shown: (delay: number) => ({
      opacity: 1,
      y: 0,
      transition: {
        ...spring(0.6),
        delay,
        // Étiquette → titre → sous-titre : 90 ms d'écart, pas davantage —
        // l'œil lit un ordre, le chapeau reste un seul événement.
        delayChildren: (index: number) => delay + 0.02 + index * 0.09,
      },
    }),
  },
  card: {
    hidden: { opacity: 0, y: 40, rotateX: 10, scale: 0.97, transition: INSTANT },
    shown: (delay: number) => ({
      opacity: 1,
      y: 0,
      rotateX: 0,
      scale: 1,
      transition: { ...spring(0.95, 0.12), delay, opacity: { duration: 0.45, delay, ease: "easeOut" } },
    }),
  },
};

/**
 * Pièce d'un chapeau en cascade (étiquette, titre, sous-titre) : hérite de
 * l'état `hidden` / `shown` du `Reveal` parent — voir `SectionHeading`.
 */
export const CASCADE_ITEM: Variants = {
  hidden: { opacity: 0, y: 16, transition: INSTANT },
  shown: { opacity: 1, y: 0, transition: spring(0.75) },
};

const CascadeContext = createContext(false);

/** Vrai sous un `Reveal` en cascade : `SectionHeading` anime alors ses trois pièces. */
export function useRevealCascade(): boolean {
  return useContext(CascadeContext);
}

/**
 * La perspective n'existe que PENDANT la bascule : au repos, la transformation
 * générée est vide et l'élément retrouve `transform: none`.
 */
function perspectiveTemplate(_: unknown, generated: string): string {
  return generated ? `perspective(1000px) ${generated}` : "none";
}

type RevealProps = {
  children: ReactNode;
  /** Délai en millisecondes (cascade des grilles : `stagger(index)`). */
  delay?: number;
  variant?: RevealVariant;
  className?: string;
  /**
   * Cascade interne du chapeau (étiquette → titre → sous-titre). Activée par
   * défaut pour `lead` ; à couper quand une section anime elle-même son titre.
   */
  cascade?: boolean;
};

/**
 * La frontière (`MotionBoundary`) est tenue par cette enveloppe, l'état par
 * `RevealBlock` : un changement de phase ne fait donc re-rendre que le bloc.
 */
export function Reveal(props: RevealProps) {
  return (
    <MotionBoundary>
      <RevealBlock {...props} />
    </MotionBoundary>
  );
}

function RevealBlock({ children, delay = 0, variant = "default", className, cascade }: RevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const { ready, reduced } = useMotionGate();
  const [phase, setPhase] = useState<Phase>("static");
  const phaseRef = useRef<Phase>(phase);
  phaseRef.current = phase;

  useEffect(() => {
    if (!ready || reduced) return;
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    // Rejoué seulement tant que le bloc n'a pas été joué (changement de préférence).
    if (phaseRef.current !== "static") return;

    let armed = false;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        if (!entry) return;
        // Un défilement très rapide peut livrer « entré » et « ressorti » dans
        // le même lot : on regarde donc TOUTES les lectures, pas la dernière.
        if (entries.some((e) => e.isIntersecting)) {
          // Armé puis passé au-dessus de la ligne : c'est l'entrée. Déjà là à
          // la première lecture : le bloc reste tel quel, pour toujours.
          if (armed) setPhase("shown");
          observer.disconnect();
          return;
        }
        if (armed) return;
        const { top, height } = entry.boundingClientRect;
        const below = height > 0 && top >= window.innerHeight;
        const optedOut = getComputedStyle(el).getPropertyValue("--reveal").trim() === "off";
        if (!below || optedOut) {
          observer.disconnect();
          return;
        }
        armed = true;
        setPhase("armed");
      },
      // LIGNE DE DÉCLENCHEMENT : 8 % au-dessus du bas de l'écran. La zone
      // observée est ouverte vers le HAUT (marge immense) : un bloc qui se
      // retrouve au-dessus de la ligne sans jamais avoir été vu à l'écran —
      // saut d'ancre, touche Fin, défilement plus rapide que l'affichage —
      // est rendu lui aussi. Rien ne reste masqué derrière le visiteur.
      { rootMargin: "1000000px 0px -8% 0px", threshold: 0 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [ready, reduced]);

  // Passage en mouvement réduit pendant la visite : un bloc armé est rendu.
  useEffect(() => {
    if (reduced && phaseRef.current === "armed") setPhase("done");
  }, [reduced]);

  const withCascade = cascade ?? variant === "lead";

  return (
    <m.div
      ref={ref}
      data-reveal={variant}
      // `motion.css` s'appuie sur la phase : couche graphique dédiée le temps
      // de l'entrée seulement (`shown`), tout visible à l'impression.
      data-reveal-phase={phase}
      className={className}
      variants={VARIANTS[variant]}
      custom={delay / 1000}
      initial={false}
      animate={phase === "armed" ? "hidden" : "shown"}
      transformTemplate={perspectiveTemplate}
      onAnimationComplete={(definition) => {
        if (definition === "shown" && phaseRef.current === "shown") setPhase("done");
      }}
    >
      <CascadeContext.Provider value={withCascade}>{children}</CascadeContext.Provider>
    </m.div>
  );
}

/**
 * Délai de cascade : une seule formule pour tout le site.
 * `step` = écart entre deux voisins (60 ms — assez pour que l'œil lise
 * un ordre, assez court pour que la grille reste un seul événement),
 * `cap` = plafond : 5 × 60 = 300 ms. Au-delà, la dernière carte de la
 * grille arrive après que l'utilisateur a déjà commencé à lire — donc
 * trop tard pour être vue.
 */
export const STAGGER_STEP = 60;
export const STAGGER_CAP = 5;

export function stagger(index: number, step = STAGGER_STEP, cap = STAGGER_CAP): number {
  return Math.min(Math.max(index, 0), cap) * step;
}
