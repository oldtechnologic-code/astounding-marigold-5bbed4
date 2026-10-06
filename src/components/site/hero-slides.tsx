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
// HÉROS — HORLOGE DES DEUX PHOTOGRAPHIES.
// ------------------------------------------------------------
// Seul le fond tourne : la marque, le titre, le texte, le CTA et l'offre
// restent posés pendant les deux transitions. Le changement de visuel ne
// remonte donc jamais le contenu du Hero et ne rejoue aucune entrée.
//
// Un visuel reste pleinement lisible 5 s, puis le fondu croisé dure 1,6 s.
// Le premier visuel, déjà posé au chargement, attend 5 s avant son premier
// fondu ; les suivants attendent 5 s après la fin du fondu précédent.
// La seconde photographie ne lance l'horloge qu'après son chargement.
// ============================================================

/** Rotation automatique des deux visuels. `false` = fond figé sur 01. */
export const HERO_ROTATE = true;
/** Temps de pleine visibilité avant le prochain fondu (ms). */
export const HERO_HOLD_MS = 5000;
/** Fondu croisé des deux photographies (ms). */
export const HERO_FADE_MS = 1600;
/** Intervalle entre les bascules après le premier fondu (pose + fondu). */
export const HERO_CYCLE_MS = HERO_HOLD_MS + HERO_FADE_MS;
/** Nombre de visuels — la source de vérité reste `HERO_BACKDROPS`. */
export const HERO_SLIDE_COUNT = 2;

type HeroSlidesValue = {
  /** Visuel visible (0 ou 1). */
  index: number;
  /** Identifiant du cycle, utilisé pour remettre le filet de progression à zéro. */
  cycle: number;
  count: number;
  holdMs: number;
  /** Deux visuels prêts ET mouvement autorisé : le minuteur peut tourner. */
  armed: boolean;
  /** Onglet masqué ou héros hors écran : on n'anime pas dans le vide. */
  paused: boolean;
  /** Le second visuel n'entre dans le DOM qu'après le chargement. */
  secondaryMounted: boolean;
  /** L'horloge attend que la seconde photographie soit réellement chargée. */
  secondaryReady: boolean;
  reportSecondaryReady: () => void;
  /** Choix manuel (indicateur) : même fondu, minuteur remis à zéro. */
  select: (next: number) => void;
  /** Le fond signale s'il est à l'écran (IntersectionObserver). */
  reportVisible: (visible: boolean) => void;
};

const HeroSlidesContext = createContext<HeroSlidesValue | null>(null);

/**
 * Horloge du fond du héros — montée une fois ; le texte n'en dépend pas.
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
  const [secondaryReady, setSecondaryReady] = useState(false);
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
  const reportSecondaryReady = useCallback(() => {
    setSecondaryReady(true);
  }, []);

  const paused = tabHidden || offScreen;
  /** Armé seulement quand les deux visuels sont disponibles. */
  const armed = HERO_ROTATE && secondaryReady && !reduced && HERO_SLIDE_COUNT > 1;
  /** IL TOURNE : armé, et ni masqué ni sorti de l'écran. */
  const running = armed && !paused;

  // --- Rotation automatique, reprenable. ---
  useEffect(() => {
    if (!running) return;
    const wait = remainingRef.current;
    startedAtRef.current = Date.now();
    const id = window.setTimeout(() => {
      // Cycle consommé : après ce fondu, la nouvelle image profite bien
      // de 5 s en pleine visibilité avant le fondu suivant.
      remainingRef.current = HERO_CYCLE_MS;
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
    const selected = ((next % HERO_SLIDE_COUNT) + HERO_SLIDE_COUNT) % HERO_SLIDE_COUNT;
    if (selected === index) return;
    remainingRef.current = HERO_CYCLE_MS;
    startedAtRef.current = 0;
    setIndex(selected);
    setCycle((c) => c + 1);
  }, [index]);

  const value = useMemo<HeroSlidesValue>(
    () => ({
      index,
      cycle,
      count: HERO_SLIDE_COUNT,
      holdMs: HERO_HOLD_MS,
      armed,
      paused,
      secondaryMounted,
      secondaryReady,
      reportSecondaryReady,
      select,
      reportVisible,
    }),
    [
      index,
      cycle,
      armed,
      paused,
      secondaryMounted,
      secondaryReady,
      reportSecondaryReady,
      select,
      reportVisible,
    ],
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
