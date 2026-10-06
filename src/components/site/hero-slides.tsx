"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

// ============================================================
// HÉROS — L'HORLOGE EST LA BARRE DE PROGRESSION.
// ------------------------------------------------------------
// Deux scènes, une seule horloge, et cette horloge n'est PAS un
// setInterval : c'est l'animation CSS du segment actif de la barre de
// progression (hero-seg-fill, globals.css). Quand le remplissage
// termine, `animationend` remonte jusqu'ici et passe à la scène
// suivante. Conséquences voulues :
//   · pause VISUELLE = pause RÉELLE (`animation-play-state`) — jamais
//     de minuteur fantôme qui continue de courir dans le vide ;
//   · `prefers-reduced-motion` : aucune animation ⇒ aucune rotation
//     automatique, sans condition supplémentaire ;
//   · onglet masqué ou héros hors écran : on pause, on ne jette rien.
//
// RÉGLAGES — trois valeurs, tout le reste en découle :
//   · HERO_HOLD_MS  durée d'une scène (7 s : le temps de LIRE ~25 mots,
//                   contre 5 s auparavant) ;
//   · HERO_FADE_MS  fondu enchaîné de la photographie (1,2 s) ;
//   · la pose 1,05 → 1,00 de l'image partage la même durée que la barre.
// Pour FIGER le héros sur la seule scène 01 : `HERO_ROTATE` à `false`.
// ============================================================

/** Rotation automatique des deux scènes. `false` = héros figé sur 01. */
export const HERO_ROTATE = true;
/** Temps de pose d'une scène, identique pour les deux (ms). */
export const HERO_HOLD_MS = 7000;
/** Fondu enchaîné de la photographie (ms). */
export const HERO_FADE_MS = 1200;
/** Nombre de scènes — la source de vérité reste `HERO_SLIDES`. */
export const HERO_SLIDE_COUNT = 2;

type HeroSlidesValue = {
  /** Scène visible (0 ou 1). */
  index: number;
  count: number;
  holdMs: number;
  /** Deux visuels prêts ET mouvement autorisé : la rotation peut vivre. */
  armed: boolean;
  /** Une raison au moins de suspendre la pose (survol, focus, doigt,
      pause demandée, onglet masqué, héros hors écran). */
  paused: boolean;
  /** Pause explicitement demandée par le visiteur (bouton). */
  userPaused: boolean;
  /** Le second visuel est décodé : le premier fondu peut partir. */
  secondaryReady: boolean;
  /** Choix manuel (segment de progression) : même fondu, pose neuve. */
  select: (next: number) => void;
  /** Fin du remplissage CSS : la scène suivante commence. */
  advance: () => void;
  /** Bascule pause / lecture du bouton visible. */
  togglePause: () => void;
  /** Ajoute ou retire une raison de pause (survol, focus, doigt…). */
  pauseFor: (reason: string, on: boolean) => void;
  /** Le fond signale s'il est à l'écran (IntersectionObserver). */
  reportVisible: (visible: boolean) => void;
  /** Le second <img> est décodé — le fondu peut démarrer sans à-coup. */
  markSecondaryReady: () => void;
};

const HeroSlidesContext = createContext<HeroSlidesValue | null>(null);

export function HeroSlidesProvider({ children }: { children: ReactNode }) {
  const [index, setIndex] = useState(0);
  const [secondaryReady, setSecondaryReady] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [pauses, setPauses] = useState<Record<string, boolean>>({});

  // --- Mouvement réduit : aucune rotation, aucune pose zoomée. ---
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener?.("change", sync);
    return () => mq.removeEventListener?.("change", sync);
  }, []);

  // --- Onglet masqué : on ne dépense rien. ---
  useEffect(() => {
    const sync = () => setPauses((p) => ({ ...p, tab: document.hidden }));
    document.addEventListener("visibilitychange", sync);
    sync();
    return () => document.removeEventListener("visibilitychange", sync);
  }, []);

  const pauseFor = useCallback((reason: string, on: boolean) => {
    setPauses((p) => (p[reason] === on ? p : { ...p, [reason]: on }));
  }, []);

  const reportVisible = useCallback(
    (visible: boolean) => pauseFor("offscreen", !visible),
    [pauseFor],
  );

  const markSecondaryReady = useCallback(() => setSecondaryReady(true), []);

  const paused = useMemo(() => Object.values(pauses).some(Boolean), [pauses]);
  const userPaused = Boolean(pauses.user);

  /** ARMÉ : deux visuels décodés, rotation permise, mouvement permis. */
  const armed = HERO_ROTATE && secondaryReady && !reduced && HERO_SLIDE_COUNT > 1;

  /** Choix manuel : même fondu, pose neuve, rien d'autre. */
  const select = useCallback((next: number) => {
    setIndex(((next % HERO_SLIDE_COUNT) + HERO_SLIDE_COUNT) % HERO_SLIDE_COUNT);
  }, []);

  /** Fin de pose CSS : la scène suivante. */
  const advance = useCallback(() => {
    setIndex((i) => (i + 1) % HERO_SLIDE_COUNT);
  }, []);

  const togglePause = useCallback(() => {
    setPauses((p) => ({ ...p, user: !p.user }));
  }, []);

  const value = useMemo<HeroSlidesValue>(
    () => ({
      index,
      count: HERO_SLIDE_COUNT,
      holdMs: HERO_HOLD_MS,
      armed,
      paused,
      userPaused,
      secondaryReady,
      select,
      advance,
      togglePause,
      pauseFor,
      reportVisible,
      markSecondaryReady,
    }),
    [
      index,
      armed,
      paused,
      userPaused,
      secondaryReady,
      select,
      advance,
      togglePause,
      pauseFor,
      reportVisible,
      markSecondaryReady,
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
