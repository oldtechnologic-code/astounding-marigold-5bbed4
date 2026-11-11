"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { onMotionEngineReady } from "@/components/motion/motion-engine";

/* ============================================================
   COUCHE DE MOUVEMENT — l'état partagé de tout ce qui s'anime.
   ------------------------------------------------------------
   Ce fournisseur vit dans la mise en page commune, donc sur TOUTES les
   pages : il ne contient volontairement aucun code de Framer Motion —
   seulement trois booléens. Le moteur est fourni aux composants animés par
   `MotionBoundary`, au plus près d'eux.

   Trois règles, valables pour TOUT ce qui s'anime avec Framer :

   1. LE HTML SERVI EST TOUJOURS L'ÉTAT FINAL. Aucun composant ne rend
      un état masqué ou décalé côté serveur : le texte, les images et les
      liens sont visibles sans JavaScript, pour les robots d'indexation
      comme pour un visiteur dont le script n'a pas (encore) chargé.
      Un élément n'est « armé » (masqué en attente de son entrée) que
      dans le navigateur, et seulement s'il se trouve SOUS l'écran.

   2. LE MOTEUR ARRIVE APRÈS LA PAGE. `LazyMotion` + composants `m` :
      seul le noyau des composants `m` est dans le paquet des pages
      animées ; le moteur (`motion-features.ts`) est téléchargé au repos
      du navigateur, et seulement si la page contient un composant animé.
      Tant qu'il n'est pas là, `ready` vaut `false` et rien ne bouge — le
      site est simplement statique, jamais cassé.

   3. LE MOUVEMENT RESTE UN CHOIX DU VISITEUR. Sous
      `prefers-reduced-motion: reduce`, `reduced` vaut `true` : aucune
      entrée, aucune inclinaison, aucun effet lié au défilement.
      `finePointer` réserve les effets au survol aux vraies souris.
   ============================================================ */

export type MotionGate = {
  /** Le moteur Framer Motion est chargé : les composants `m` peuvent animer. */
  ready: boolean;
  /** Le visiteur a demandé moins de mouvement. */
  reduced: boolean;
  /** Souris ou pavé tactile (survol réel) — jamais un écran tactile. */
  finePointer: boolean;
};

const CLOSED: MotionGate = { ready: false, reduced: false, finePointer: false };
const MotionGateContext = createContext<MotionGate>(CLOSED);

export function MotionProvider({ children }: { children: ReactNode }) {
  const [gate, setGate] = useState<MotionGate>(CLOSED);

  useEffect(() => {
    let alive = true;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const sync = () => {
      if (!alive) return;
      setGate((g) =>
        g.reduced === reduce.matches && g.finePointer === fine.matches
          ? g
          : { ...g, reduced: reduce.matches, finePointer: fine.matches },
      );
    };
    sync();
    reduce.addEventListener("change", sync);
    fine.addEventListener("change", sync);
    // Le signal part une fois le moteur installé dans chaque `MotionBoundary`
    // (voir `motion-engine.ts`). Ce fournisseur ne DEMANDE pas le moteur :
    // ce sont les composants animés qui le font, en se montant.
    const unsubscribe = onMotionEngineReady(() => {
      if (alive) setGate((g) => (g.ready ? g : { ...g, ready: true }));
    });
    return () => {
      alive = false;
      unsubscribe();
      reduce.removeEventListener("change", sync);
      fine.removeEventListener("change", sync);
    };
  }, []);

  return <MotionGateContext.Provider value={gate}>{children}</MotionGateContext.Provider>;
}

/** État de la couche de mouvement (moteur chargé, mouvement réduit, souris). */
export function useMotionGate(): MotionGate {
  return useContext(MotionGateContext);
}
