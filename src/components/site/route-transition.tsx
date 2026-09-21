"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

/**
 * TRANSITION DE PAGE — remplace le « simple chargement » par un geste
 * de marque continu.
 *
 * Deux effets, tous deux non bloquants :
 *   1. à chaque changement de route, une barre de progression bordeaux /
 *      champagne se déploie en haut de la fenêtre puis s'efface ;
 *   2. le contenu de la page neuve entre en fondu.
 *
 * Aucun écran de chargement, aucun voile, aucune attente : la page
 * s'affiche immédiatement et seule l'animation d'entrée la signe. Sous
 * `prefers-reduced-motion`, l'animation est neutralisée par la règle
 * globale de `globals.css`.
 */
export function RouteTransition() {
  const pathname = usePathname();
  const [key, setKey] = useState(0);
  const first = useRef(true);

  useEffect(() => {
    // La première peinture ne joue rien : la page d'atterrissage a déjà
    // ses propres révélations (hero, sections).
    if (first.current) {
      first.current = false;
      return;
    }
    setKey((k) => k + 1);
  }, [pathname]);

  // Le contenu de la page est marqué par un fondu court à chaque route.
  // On cible `main` plutôt que les enfants : aucun composant n'a besoin
  // de connaître cette mécanique.
  useEffect(() => {
    const main = document.querySelector("main");
    if (!main) return;
    main.classList.remove("route-enter");
    // Force le redémarrage de l'animation (une seule frame).
    void main.offsetWidth;
    main.classList.add("route-enter");
  }, [pathname]);

  if (key === 0) return null;

  return <div key={key} className="route-progress" aria-hidden="true" />;
}
