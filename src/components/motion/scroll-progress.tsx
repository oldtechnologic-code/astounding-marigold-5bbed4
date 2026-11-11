"use client";

import * as m from "framer-motion/m";
import { useScroll } from "framer-motion";
import { MotionBoundary } from "@/components/motion/motion-boundary";
import { useMotionGate } from "@/components/motion/motion-provider";

/**
 * Filet de progression de lecture — posé sur le bord bas de l'en-tête.
 *
 * Sur une page d'accueil de quinze écrans, il dit où l'on en est : un filet
 * rouge de 2 px (la signature de la marque) qui s'allonge avec le
 * défilement. Il est lié 1:1 à la position de la page, sans lissage ni
 * retard : c'est un repère, comme une barre de défilement.
 *
 * Purement décoratif (`aria-hidden`), sans effet sur la mise en page
 * (`position: absolute` dans l'en-tête fixe, seule `transform` change).
 * Rendu uniquement dans le navigateur, une fois le moteur chargé : le HTML
 * servi n'en contient aucune trace. Absent sous `prefers-reduced-motion`,
 * comme tous les effets de la couche de mouvement.
 *
 * Ce fichier est chargé À PART, au repos du navigateur (voir `navbar.tsx`).
 */
export function ScrollProgress() {
  return (
    <MotionBoundary>
      <ProgressLine />
    </MotionBoundary>
  );
}

function ProgressLine() {
  const { ready, reduced } = useMotionGate();
  const { scrollYProgress } = useScroll();
  if (!ready || reduced) return null;
  return <m.span aria-hidden="true" className="arc-scroll-progress" style={{ scaleX: scrollYProgress }} />;
}
