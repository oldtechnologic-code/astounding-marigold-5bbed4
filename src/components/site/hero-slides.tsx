"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

// ============================================================
// HÉROS — HORLOGE UNIQUE DES DEUX VISUELS.
// ------------------------------------------------------------
// Le héros raconte DEUX scènes, et une seule horloge les mène :
//   · 01 « corniche dorée »  — le voyage, la sérénité ;
//   · 02 « signature rouge » — le luxe automobile.
// La photographie (hero-backdrop.tsx) ET le texte (sections.tsx →
// `Hero`) lisent le MÊME index : ils changent ensemble, jamais l'un
// sans l'autre. C'est ce qui fait qu'une scène a « ses » informations.
//
// TROIS RÉGLAGES, TROIS LIGNES — tout le reste en découle :
//   · HERO_HOLD_MS  temps d'affichage d'une scène, IDENTIQUE pour les
//                   deux (le filet rouge de l'indicateur le dit) ;
//   · HERO_FADE_MS  durée du fondu enchaîné de la photographie ;
//   · HERO_TEXT_IN  retard d'entrée du texte de la scène suivante —
//                   le texte sortant s'efface d'abord, la nouvelle
//                   photographie s'installe, puis le texte se pose.
// Pour FIGER le héros sur la seule scène 01 : mettre `HERO_ROTATE` à
// `false` — rien d'autre à toucher (le fondu, le minuteur et
// l'indicateur s'effacent d'eux-mêmes).
// ============================================================

/** Rotation automatique des deux scènes. `false` = héros figé sur 01. */
export const HERO_ROTATE = true;
/** Temps d'affichage d'une scène, identique pour les deux (ms). */
export const HERO_HOLD_MS = 5000;
/** Fondu enchaîné de la photographie (ms) — long, donc imperceptible. */
export const HERO_FADE_MS = 1400;
/** Retard d'entrée du texte de la scène qui arrive (ms). */
export const HERO_TEXT_IN_MS = 420;
/** Nombre de scènes — la source de vérité reste `HERO_BACKDROPS`. */
export const HERO_SLIDE_COUNT = 2;

type HeroSlidesValue = {
  /** Scène visible (0 ou 1). */
  index: number;
  count: number;
  holdMs: number;
  /** Deux visuels prêts ET mouvement autorisé : le minuteur peut tourner. */
  armed: boolean;
  /** Onglet masqué ou héros hors écran : on n'anime pas dans le vide. */
  paused: boolean;
  /** Le second visuel n'entre dans le DOM qu'après le chargement. */
  secondaryMounted: boolean;
  /** Choix manuel (indicateur) : même fondu, minuteur remis à zéro. */
  select: (next: number) => void;
  /** Le fond signale s'il est à l'écran (IntersectionObserver). */
  reportVisible: (visible: boolean) => void;
};

const HeroSlidesContext = createContext<HeroSlidesValue | null>(null);

/**
 * Horloge du héros — montée UNE fois, au-dessus de la photographie et
 * du texte, pour qu'ils ne puissent jamais se désynchroniser.
 *
 * Le minuteur est « reprenable » : une pause (onglet masqué, héros
 * sorti de l'écran) garde le temps restant et la scène reprend où elle
 * en était. Deux sentinelles évitent le défaut classique de ce genre de
 * minuteur — un cycle consommé (fin de pose) ou remis à zéro (clic sur
 * l'indicateur) ne doit JAMAIS être re-mesuré par le nettoyage de
 * l'effet, sans quoi le cycle suivant repart sur un reliquat de
 * quelques centaines de millisecondes et les visuels se mettent à
 * clignoter. `startedAtRef = 0` signifie exactement : « le temps
 * restant déjà posé fait foi, ne le recalcule pas ».
 */
export function HeroSlidesProvider({ children }: { children: ReactNode }) {
  const [index, setIndex] = useState(0);
  /** Change à chaque NOUVEAU cycle (fin de pose ou choix manuel). */
  const [cycle, setCycle] = useState(0);
  const [secondaryMounted, setSecondaryMounted] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [tabHidden, setTabHidden] = useState(false);
  const [offScreen, setOffScreen] = useState(false);
  /** Reste à courir du cycle en cours (ms) — survit aux pauses. */
  const remainingRef = useRef(HERO_HOLD_MS);
  /** Horodatage du départ ; `0` = cycle consommé ou remis à zéro. */
  const startedAtRef = useRef(0);

  // --- Mouvement réduit : aucune rotation, aucun Ken Burns. ---
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener?.("change", sync);
    return () => mq.removeEventListener?.("change", sync);
  }, []);

  // --- Le second visuel arrive après le premier rendu, jamais avant. ---
  useEffect(() => {
    let timer = 0;
    const arm = () => {
      const idle = (window as typeof window & {
        requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      }).requestIdleCallback;
      if (idle) idle(() => setSecondaryMounted(true), { timeout: 1200 });
      else timer = window.setTimeout(() => setSecondaryMounted(true), 600);
    };
    if (document.readyState === "complete") arm();
    else window.addEventListener("load", arm, { once: true });
    return () => {
      window.removeEventListener("load", arm);
      if (timer) window.clearTimeout(timer);
    };
  }, []);

  // --- Onglet masqué : on ne dépense rien. ---
  useEffect(() => {
    const sync = () => setTabHidden(document.hidden);
    document.addEventListener("visibilitychange", sync);
    sync();
    return () => document.removeEventListener("visibilitychange", sync);
  }, []);

  const reportVisible = useCallback((visible: boolean) => {
    setOffScreen(!visible);
  }, []);

  const paused = tabHidden || offScreen;
  /** ARMÉ : deux visuels disponibles, rotation permise, mouvement permis. */
  const armed = HERO_ROTATE && secondaryMounted && !reduced && HERO_SLIDE_COUNT > 1;
  /** IL TOURNE : armé, et ni masqué ni sorti de l'écran. */
  const running = armed && !paused;

  // --- Rotation automatique, reprenable. ---
  useEffect(() => {
    if (!running) return;
    const wait = remainingRef.current;
    startedAtRef.current = Date.now();
    const id = window.setTimeout(() => {
      // Cycle CONSOMMÉ : la pose suivante repart entière, et le
      // nettoyage qui suit (déclenché par le changement de scène) ne
      // doit surtout pas recalculer un reliquat.
      remainingRef.current = HERO_HOLD_MS;
      startedAtRef.current = 0;
      setIndex((i) => (i + 1) % HERO_SLIDE_COUNT);
      setCycle((c) => c + 1);
    }, wait);
    return () => {
      window.clearTimeout(id);
      // Cycle consommé ou remis à zéro : le temps restant fait déjà foi.
      if (startedAtRef.current === 0) return;
      // Vraie PAUSE : on garde le reste à courir pour reprendre plus tard.
      remainingRef.current = Math.max(600, wait - (Date.now() - startedAtRef.current));
    };
  }, [running, cycle]);

  // --- Choix manuel : même fondu, minuteur remis à zéro, rien d'autre. ---
  const select = useCallback((next: number) => {
    remainingRef.current = HERO_HOLD_MS;
    startedAtRef.current = 0;
    setIndex(((next % HERO_SLIDE_COUNT) + HERO_SLIDE_COUNT) % HERO_SLIDE_COUNT);
    setCycle((c) => c + 1);
  }, []);

  const value = useMemo<HeroSlidesValue>(
    () => ({
      index,
      count: HERO_SLIDE_COUNT,
      holdMs: HERO_HOLD_MS,
      armed,
      paused,
      secondaryMounted,
      select,
      reportVisible,
    }),
    [index, armed, paused, secondaryMounted, select, reportVisible],
  );

  return <HeroSlidesContext.Provider value={value}>{children}</HeroSlidesContext.Provider>;
}

/** Lecture de l'horloge du héros — uniquement SOUS `HeroSlidesProvider`. */
export function useHeroSlides(): HeroSlidesValue {
  const ctx = useContext(HeroSlidesContext);
  if (!ctx) {
    throw new Error("useHeroSlides doit être utilisé dans <HeroSlidesProvider>.");
  }
  return ctx;
}
