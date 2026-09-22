"use client";

import { useEffect, type RefObject } from "react";

/**
 * Auto-défilement d'un rail à aimantation (`snap-rail`).
 *
 * Ce hook ne change QUE le comportement du rail « Notre flotte à la une » :
 * il avance d'une carte toutes les 3 secondes, passe par CHAQUE carte du
 * rail avant de revenir à la première, et cède toujours la main au geste de
 * l'utilisateur. Aucun style, aucune structure, aucun élément visible n'est
 * ajouté — le rail, ses cartes, sa barre de progression et ses pastilles
 * restent identiques.
 *
 * Le nombre de positions vient du contenu réel du rail (une position par
 * carte cadrable), jamais du nombre de cartes visibles simultanément.
 *
 * Règles de cohabitation geste / automatique :
 *   · doigt ou pointeur posé sur le rail  → auto-défilement suspendu ;
 *   · geste terminé                        → reprise différée (grâce courte) ;
 *   · défilement manuel (swipe, molette, clavier, glissière) → 4,5 s de
 *     calme, pendant lesquelles rien ne bouge tout seul ;
 *   · focus clavier à l'intérieur du rail  → jamais d'avance automatique
 *     (le cadre actif ne doit pas fuir sous le curseur) ;
 *   · section hors écran ou onglet masqué  → rien ne tourne ;
 *   · `prefers-reduced-motion: reduce`     → aucun mouvement automatique.
 *
 * Le défilement lui-même reste confié au navigateur (`scrollTo` + l'aimantation
 * CSS déjà en place) : les cartes continuent donc de se caler nettement, à
 * l'identique d'un swipe, et l'animation native reste interruptible à tout
 * moment par un geste.
 */

/** Une carte toutes les 3 s. */
export const AUTO_ADVANCE_MS = 3000;
/** Fenêtre de calme demandée après un défilement manuel : 4,5 s. */
export const MANUAL_PAUSE_MS = 4500;
/** Reprise minimale après un appui simple (sans défilement) : 1,2 s. */
const RESUME_GRACE_MS = 1200;
/** Ré-évaluation rapide tant qu'une condition bloque l'avance (appui, hors écran…). */
const BLOCKED_RETRY_MS = 400;
/** Silences après le dernier `scroll` d'un défilement automatique : au-delà,
 *  le rail est considéré au repos et tout `scroll` suivant vient de l'utilisateur. */
const SELF_SCROLL_SETTLE_MS = 260;
/** Distance (px) en dessous de laquelle deux positions d'arrêt n'en font qu'une. */
const STOP_EPSILON = 1;

/**
 * Positions d'arrêt RÉELLES du rail, dans l'ordre du défilement.
 *
 * Plusieurs cartes peuvent partager la même position d'aimantation : les
 * dernières, quand il ne reste pas assez de contenu après elles pour les
 * cadrer à gauche, s'arrêtent toutes en fin de rail. Ces doublons sont
 * fusionnés ici — sinon l'avance croirait atteindre une nouvelle carte
 * alors qu'elle est déjà au bout, et rebouclerait sur la première avant
 * d'avoir tout montré.
 *
 * Le nombre de positions dépend uniquement du contenu du rail : jamais du
 * nombre de cartes visibles à l'écran.
 */
export function railStops(
  targets: readonly number[],
  epsilon = STOP_EPSILON,
): number[] {
  const stops: number[] = [];
  for (const target of [...targets].sort((a, b) => a - b)) {
    const previous = stops[stops.length - 1];
    if (previous === undefined || target - previous > epsilon) stops.push(target);
  }
  return stops;
}

/**
 * Position suivante du rail : avance d'exactement UN cran et ne revient à
 * la première position qu'après la dernière.
 *
 * `targets`  — position d'aimantation de chaque carte, dans l'ordre du rail ;
 * `travelled` — distance déjà parcourue (valeur absolue, donc valable en RTL).
 * Renvoie `null` quand il n'y a rien à faire (une seule position atteignable,
 * ou cible déjà atteinte).
 */
export function nextStopTarget(
  targets: readonly number[],
  travelled: number,
): number | null {
  const stops = railStops(targets);
  if (stops.length < 2) return null;

  // Position courante = arrêt le plus proche de la position actuelle.
  let index = 0;
  let closest = Infinity;
  stops.forEach((stop, i) => {
    const distance = Math.abs(stop - travelled);
    if (distance < closest) {
      closest = distance;
      index = i;
    }
  });

  const next = stops[(index + 1) % stops.length];
  return Math.abs(next - travelled) < STOP_EPSILON ? null : next;
}

export function useAutoAdvanceRail(
  railRef: RefObject<HTMLDivElement | null>,
  cardCount: number,
) {
  useEffect(() => {
    const el = railRef.current;
    if (!el || cardCount < 2) return;
    if (typeof window === "undefined") return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    let timer: number | null = null;
    let disposed = false;
    /** Doigt / pointeur actuellement posé sur le rail. */
    let holding = false;
    /** Le rail est visible à l'écran (IntersectionObserver). */
    let inView = false;
    /** Le focus clavier est à l'intérieur du rail. */
    let focusInside = false;
    /** Horodatage de fin de la fenêtre de calme (interaction manuelle). */
    let pauseUntil = 0;
    /** Vrai pendant notre propre défilement — sert à ne pas le confondre avec un geste. */
    let selfScroll = false;
    let selfScrollTimer: number | null = null;

    const clearSelfScroll = () => {
      selfScroll = false;
      if (selfScrollTimer !== null) {
        window.clearTimeout(selfScrollTimer);
        selfScrollTimer = null;
      }
    };

    const startSelfScroll = () => {
      selfScroll = true;
      if (selfScrollTimer !== null) window.clearTimeout(selfScrollTimer);
      selfScrollTimer = window.setTimeout(clearSelfScroll, SELF_SCROLL_SETTLE_MS);
    };

    /** Repousse la reprise à `ms` à partir de maintenant (sans jamais l'avancer). */
    const calm = (ms: number) => {
      const until = Date.now() + ms;
      if (until > pauseUntil) pauseUntil = until;
    };

    const cards = () =>
      Array.from(el.children).filter(
        (node): node is HTMLElement => node instanceof HTMLElement,
      );

    /**
     * Avance d'exactement un arrêt — donc d'une carte — et ne revient à la
     * première carte qu'après la dernière (`nextStopTarget`).
     *
     * La cible est calculée à partir des positions réelles (rectangles) et du
     * `scroll-padding` du rail : la carte atteinte s'aligne donc exactement sur
     * le même point d'aimantation qu'un swipe manuel, quel que soit le sens
     * d'écriture. On écrit un déplacement relatif (`scrollLeft` courant + delta)
     * car en RTL l'avance se fait vers les valeurs décroissantes, et cette
     * convention est la même pour tous les moteurs.
     */
    const advance = () => {
      const items = cards();
      if (items.length < 2) return;
      // Rail non défilable (toutes les cartes tiennent à l'écran) : rien à avancer.
      if (el.scrollWidth - el.clientWidth <= 1) return;

      const rtl = getComputedStyle(el).direction === "rtl";
      const railRect = el.getBoundingClientRect();
      const travelled = Math.abs(el.scrollLeft);
      const railStyle = getComputedStyle(el);
      const padStart =
        parseFloat(
          rtl ? railStyle.scrollPaddingRight : railStyle.scrollPaddingLeft,
        ) || 0;

      const maxScroll = el.scrollWidth - el.clientWidth;

      // Position d'aimantation de chaque carte, en espace « parcouru ».
      // Les dernières cartes peuvent être impossibles à cadrer à gauche
      // (pas assez de contenu après elles) : leur cible est alors bornée à
      // la fin du rail, exactement là où le navigateur s'arrêterait.
      //
      // `fromRailStart` est mesuré sur la position VISUELLE actuelle de la
      // carte (donc déjà décalée du défilement courant) : on lui ajoute
      // `travelled` pour reconstituer la position d'arrêt ABSOLUE. Sans ce
      // terme, les cibles restaient relatives à la position courante tout
      // en étant comparées à `travelled` (absolue) : au-delà d'un certain
      // décalage toutes les cibles tombaient derrière la position courante,
      // `nextStopTarget` bouclait sur la première — le rail rebouclait
      // prématurément sans jamais montrer les dernières cartes.
      const targets = items.map((card) => {
        const rect = card.getBoundingClientRect();
        const fromRailStart = rtl ? railRect.right - rect.right : rect.left - railRect.left;
        const ideal = travelled + fromRailStart - padStart;
        return Math.min(Math.max(ideal, 0), maxScroll);
      });

      // Carte affichée = arrêt le plus proche de la position courante ;
      // l'avance se fait d'un arrêt à l'autre, et la boucle ne repart à la
      // première carte qu'après la dernière.
      const target = nextStopTarget(targets, travelled);
      if (target === null) return;

      const delta = target - travelled;
      if (Math.abs(delta) < 1) return;

      startSelfScroll();
      // `smooth` + aimantation CSS : la carte glisse puis se cale, comme au doigt.
      el.scrollTo({
        left: el.scrollLeft + (rtl ? -delta : delta),
        behavior: "smooth",
      });
    };

    const schedule = (delay: number) => {
      if (timer !== null) window.clearTimeout(timer);
      timer = window.setTimeout(tick, delay);
    };

    const tick = () => {
      if (disposed) return;

      // Une condition bloque l'avance : on ré-évalue bientôt, sans bouger.
      if (
        holding ||
        focusInside ||
        !inView ||
        document.visibilityState === "hidden"
      ) {
        schedule(BLOCKED_RETRY_MS);
        return;
      }

      const now = Date.now();
      if (now < pauseUntil) {
        schedule(Math.min(pauseUntil - now + 40, AUTO_ADVANCE_MS));
        return;
      }

      // Mouvement réduit demandé : on ne déplace jamais rien tout seul, mais on
      // reste à l'écoute — la préférence peut changer en cours de session.
      if (!motionQuery.matches) advance();

      schedule(AUTO_ADVANCE_MS);
    };

    // ——— Geste : appui posé → suspension immédiate ———
    const onPressStart = () => {
      holding = true;
      // Un geste sur le rail prime sur un éventuel focus clavier : le rail ne
      // doit jamais rester figé parce qu'un lien a gardé le focus.
      focusInside = false;
      // Une avance déjà lancée (glissement de ~250 ms) se termine sur sa
      // position d'aimantation : l'interrompre laisserait le rail entre deux
      // cartes. Dès que le doigt bouge, `onScroll` voit bien un geste.
    };

    const onPressEnd = () => {
      if (!holding) return;
      holding = false;
      // Reprise différée : un appui simple laisse 1,2 s de calme, un vrai
      // swipe a déjà repoussé la reprise de 4,5 s via `onScroll`.
      calm(RESUME_GRACE_MS);
    };

    const onScroll = () => {
      if (selfScroll && !holding) {
        // Notre propre avance : simple prolongation du silence.
        if (selfScrollTimer !== null) window.clearTimeout(selfScrollTimer);
        selfScrollTimer = window.setTimeout(clearSelfScroll, SELF_SCROLL_SETTLE_MS);
        return;
      }
      // Défilement manuel (swipe, molette, clavier, glissière) : 4,5 s de calme.
      calm(MANUAL_PAUSE_MS);
    };

    const onWheel = () => calm(MANUAL_PAUSE_MS);

    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.key === "ArrowLeft" ||
        event.key === "ArrowRight" ||
        event.key === "Home" ||
        event.key === "End" ||
        event.key === "PageUp" ||
        event.key === "PageDown"
      ) {
        calm(MANUAL_PAUSE_MS);
      }
    };

    const onFocusIn = (event: FocusEvent) => {
      // Seul le focus clavier mérite une pause franche : le focus hérité d'un
      // appui (tap ou appui long) sur une carte ne doit jamais figer le rail —
      // `:focus-visible` distingue exactement les deux cas.
      const target = event.target as Element | null;
      if (target && typeof target.matches === "function" && target.matches(":focus-visible")) {
        focusInside = true;
      }
    };

    const onFocusOut = () => {
      focusInside = false;
      calm(RESUME_GRACE_MS);
    };

    // Retour sur l'onglet : un court instant de calme avant que le rail ne
    // reparte (on ne veut pas qu'une carte glisse à l'instant où l'on revient).
    const onVisibility = () => {
      if (document.visibilityState === "visible") calm(RESUME_GRACE_MS);
    };

    el.addEventListener("pointerdown", onPressStart, { passive: true });
    el.addEventListener("touchstart", onPressStart, { passive: true });
    el.addEventListener("wheel", onWheel, { passive: true });
    el.addEventListener("keydown", onKeyDown);
    el.addEventListener("focusin", onFocusIn);
    el.addEventListener("focusout", onFocusOut);
    el.addEventListener("scroll", onScroll, { passive: true });

    // Relâchement suivi sur `window` : le doigt peut se lever hors du rail
    // (swipe vers le bas, sortie de l'écran…) — la suspension doit se terminer.
    window.addEventListener("pointerup", onPressEnd, { passive: true });
    window.addEventListener("pointercancel", onPressEnd, { passive: true });
    window.addEventListener("touchend", onPressEnd, { passive: true });
    window.addEventListener("touchcancel", onPressEnd, { passive: true });
    window.addEventListener("blur", onPressEnd);
    document.addEventListener("visibilitychange", onVisibility);

    // Hors écran : rien ne tourne en arrière-plan.
    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting && !inView) {
              // Entrée à l'écran : la première carte reste lisible 3 s avant
              // que le rail ne se mette à défiler.
              schedule(AUTO_ADVANCE_MS);
            }
            inView = entry.isIntersecting;
          }
        },
        { threshold: 0.2 },
      );
      observer.observe(el);
    } else {
      inView = true;
    }

    schedule(AUTO_ADVANCE_MS);

    return () => {
      disposed = true;
      if (timer !== null) window.clearTimeout(timer);
      clearSelfScroll();
      observer?.disconnect();
      el.removeEventListener("pointerdown", onPressStart);
      el.removeEventListener("touchstart", onPressStart);
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("keydown", onKeyDown);
      el.removeEventListener("focusin", onFocusIn);
      el.removeEventListener("focusout", onFocusOut);
      el.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointerup", onPressEnd);
      window.removeEventListener("pointercancel", onPressEnd);
      window.removeEventListener("touchend", onPressEnd);
      window.removeEventListener("touchcancel", onPressEnd);
      window.removeEventListener("blur", onPressEnd);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [railRef, cardCount]);
}
