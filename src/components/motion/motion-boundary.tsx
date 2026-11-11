"use client";

import { LazyMotion, MotionConfig } from "framer-motion";
import type { ReactNode } from "react";
import { loadMotionFeatures } from "@/components/motion/motion-engine";

/**
 * Frontière de mouvement — à poser autour de tout composant `m`.
 *
 * `LazyMotion` fournit le moteur aux composants `m` qu'il contient. Il est
 * placé ICI, au plus près de chaque composant animé, et non dans la mise en
 * page commune : le noyau de Framer Motion n'entre ainsi que dans le
 * JavaScript des pages qui animent quelque chose. Le tunnel de réservation,
 * la signature et les pages légales n'en embarquent pas un octet.
 *
 * Toutes les frontières partagent le même téléchargement
 * (`loadMotionFeatures`) : le moteur arrive une fois, au repos du navigateur.
 * Les frontières peuvent s'emboîter sans effet (une carte inclinable dans un
 * `Reveal`, par exemple).
 *
 * `strict` : dans une frontière, seul `m.*` est permis — un `motion.*` importé
 * par erreur (qui embarquerait tout le moteur dans le paquet initial) lève une
 * erreur dès le développement.
 */
export function MotionBoundary({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={loadMotionFeatures} strict>
      {/* `reducedMotion="user"` : filet de sécurité — même un composant `m`
          qui oublierait de consulter `useMotionGate` n'animera ni
          translation ni rotation pour un visiteur qui a réduit le mouvement. */}
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}
