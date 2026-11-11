"use client";

import { useEffect, useState, type RefObject } from "react";
import { useMotionGate } from "@/components/motion/motion-provider";

/**
 * « Armer » un effet seulement s'il ne peut pas se voir.
 *
 * Renvoie `true` quand, au moment où le moteur d'animation devient
 * disponible, l'élément se trouve ENTIÈREMENT SOUS l'écran. C'est la seule
 * situation où l'on peut changer son état de départ (le masquer, l'incliner,
 * décaler sa photo) sans que le visiteur ne voie un saut.
 *
 * Dans tous les autres cas — élément déjà à l'écran, déjà dépassé (page
 * rechargée au milieu), mouvement réduit, moteur absent — le hook renvoie
 * `false` et l'élément garde son rendu statique : exactement le HTML servi.
 *
 * La position est lue par un `IntersectionObserver` à usage unique : aucune
 * mesure synchrone, donc aucun recalcul de mise en page forcé.
 */
export function useBelowFoldArm(ref: RefObject<Element | null>): boolean {
  const { ready, reduced } = useMotionGate();
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    if (!ready || reduced) return;
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver((entries) => {
      observer.disconnect();
      const entry = entries[entries.length - 1];
      if (!entry) return;
      const { top, height } = entry.boundingClientRect;
      // `height > 0` : un élément en `display: none` (variante d'un autre
      // palier) n'est jamais armé.
      if (!entry.isIntersecting && height > 0 && top >= window.innerHeight) setArmed(true);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [ready, reduced, ref]);

  return armed && !reduced;
}
