"use client";

import { cancelFrame, frame, useMotionValue, type MotionValue } from "framer-motion";
import { useEffect } from "react";

/**
 * Lissage d'une valeur animée — la valeur renvoyée rejoint sa source en
 * douceur (lissage exponentiel), au lieu de la suivre image par image.
 *
 * Remplace `useSpring` de Framer Motion pour une raison de poids : un
 * ressort embarque tout le moteur d'animation (générateurs, courbes,
 * interpolation) dans le JavaScript de premier chargement, alors que ce
 * moteur est par ailleurs chargé en différé avec `domAnimation`. Ici, une
 * boucle de quelques lignes sur l'horloge de Framer (`frame`), qui ne tourne
 * que tant que la valeur n'a pas rejoint sa cible, puis s'arrête.
 *
 * `rate` (par seconde) règle la nervosité : 12 ≈ 95 % du chemin en 250 ms,
 * 30 ≈ 100 ms. Indépendant de la fréquence d'affichage (60 ou 120 Hz).
 */
export function useSmoothed(source: MotionValue<number>, rate = 12, epsilon = 0.0005): MotionValue<number> {
  const smoothed = useMotionValue(source.get());

  useEffect(() => {
    let running = false;

    const step = ({ delta }: { delta: number }) => {
      const target = source.get();
      const current = smoothed.get();
      // `delta` borné : un onglet resté en arrière-plan ne provoque pas de saut.
      const dt = Math.min(delta, 50) / 1000;
      const next = current + (target - current) * (1 - Math.exp(-rate * dt));
      if (Math.abs(target - next) <= epsilon) {
        smoothed.set(target);
        cancelFrame(step);
        running = false;
        return;
      }
      smoothed.set(next);
    };

    const start = () => {
      if (running) return;
      running = true;
      frame.update(step, true);
    };

    // La source a pu changer entre le rendu et l'effet.
    if (smoothed.get() !== source.get()) start();
    const unsubscribe = source.on("change", start);
    return () => {
      unsubscribe();
      cancelFrame(step);
    };
  }, [source, smoothed, rate, epsilon]);

  return smoothed;
}
