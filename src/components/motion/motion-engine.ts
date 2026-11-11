"use client";

import { useEffect, useState } from "react";

/* ============================================================
   CHARGEMENT DU MOTEUR — un seul téléchargement, au repos.
   ------------------------------------------------------------
   Ce fichier ne contient AUCUN code de Framer Motion (seulement un type,
   effacé à la compilation) : il peut donc être importé partout — y compris
   par la mise en page commune — sans rien ajouter au JavaScript de premier
   chargement. Le moteur lui-même (`motion-features.ts`) n'est demandé que
   par le premier composant animé monté sur la page (`MotionBoundary`) :
   une page qui n'anime rien ne le télécharge jamais, et un visiteur en
   mouvement réduit non plus.
   ============================================================ */

type Features = (typeof import("framer-motion"))["domAnimation"];

let featuresPromise: Promise<Features> | null = null;
let engineReady = false;
const readyListeners = new Set<() => void>();

/** Résolue au premier temps mort du navigateur (ou après 200 ms sur Safari). */
export function whenIdle(): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window.requestIdleCallback === "function") {
      window.requestIdleCallback(() => resolve(), { timeout: 1200 });
    } else {
      window.setTimeout(resolve, 200);
    }
  });
}

/**
 * Résolue tout de suite — sauf si le visiteur a demandé moins de mouvement :
 * elle attend alors qu'il lève ce réglage (ce qui peut ne jamais arriver).
 * Sous `prefers-reduced-motion`, rien ne s'anime : le moteur n'est donc même
 * pas téléchargé.
 */
function whenMotionAllowed(): Promise<void> {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (!query.matches) return Promise.resolve();
  return new Promise((resolve) => {
    const onChange = () => {
      if (query.matches) return;
      query.removeEventListener("change", onChange);
      resolve();
    };
    query.addEventListener("change", onChange);
  });
}

function markReady() {
  engineReady = true;
  for (const listener of readyListeners) listener();
  readyListeners.clear();
}

/**
 * Télécharge le moteur — une seule fois pour toute la visite (promesse
 * partagée par tous les `LazyMotion` de la page). En cas d'échec réseau, la
 * promesse ne se résout jamais : le site reste dans son état statique, sans
 * erreur.
 */
export function loadMotionFeatures(): Promise<Features> {
  if (!featuresPromise) {
    featuresPromise = whenIdle()
      .then(whenMotionAllowed)
      .then(() => import("./motion-features"))
      .then((mod) => mod.default)
      .catch(() => new Promise<Features>(() => {}));
    // Cette suite est attachée la PREMIÈRE ; elle remet le signal « prêt » à
    // la fin de la file : il part donc APRÈS que chaque `LazyMotion` déjà
    // monté a installé le moteur. Quand `ready` passe à `true`, les
    // composants `m` peuvent réellement animer.
    void featuresPromise.then(() => queueMicrotask(markReady));
  }
  return featuresPromise;
}

/**
 * Prévenir quand le moteur est installé (tout de suite s'il l'est déjà).
 * Renvoie la fonction de désabonnement.
 */
export function onMotionEngineReady(listener: () => void): () => void {
  if (engineReady) {
    listener();
    return () => {};
  }
  readyListeners.add(listener);
  return () => {
    readyListeners.delete(listener);
  };
}

/** Vrai à partir du premier temps mort du navigateur après le montage. */
export function useIdle(): boolean {
  const [idle, setIdle] = useState(false);
  useEffect(() => {
    let alive = true;
    void whenIdle().then(() => {
      if (alive) setIdle(true);
    });
    return () => {
      alive = false;
    };
  }, []);
  return idle;
}
