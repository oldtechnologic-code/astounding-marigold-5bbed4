"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { ReactNode, RefObject } from "react";
import { cn } from "@/lib/utils";
import "./collapsible-card.css";

const DESKTOP_QUERY = "(min-width: 1024px)";
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

/** Ce que chaque carte reçoit pour construire son propre en-tête et son panneau. */
export interface CollapsibleCardApi {
  /** État courant (replié / déplié). */
  open: boolean;
  /** Bascule l'état — dépli avec mise en vue + focus si on ouvre. */
  toggle: () => void;
  /** Ouvre avec mise en vue + focus (bouton « Modifier », par exemple). */
  openWithFocus: () => void;
  /** Replie. */
  close: () => void;
  /** Attributs à poser sur le VRAI bouton d'ouverture (aria + clic). */
  triggerProps: {
    type: "button";
    "aria-expanded": boolean;
    "aria-controls": string;
    onClick: () => void;
  };
  /** Référence du bouton (utile pour rendre le focus après un envoi). */
  buttonRef: RefObject<HTMLButtonElement | null>;
  /** Id du panneau, référencé par `aria-controls`. */
  panelId: string;
  /**
   * Rend le panneau animé : hauteur 0 → auto (grid 0fr → 1fr) + opacité.
   * `inert` quand il est replié : rien de masqué n'est tabulable.
   */
  renderPanel: (children: ReactNode) => ReactNode;
}

/**
 * CARTE REPLIABLE — composant PARTAGÉ.
 *
 * Extrait de la carte « Votre devis en 1 minute » (Espace Pro) pour servir
 * aussi au configurateur « Trouvez votre voiture idéale ». Il porte
 * UNIQUEMENT le comportement :
 *
 *   · état ouvert / replié (piloté ou non) ;
 *   · `aria-expanded` + `aria-controls`, un seul vrai bouton ;
 *   · panneau animé (hauteur + opacité, 280 ms) avec `inert` fermé ;
 *   · ouverture automatique par ancre (#devis, #voiture-ideale…) ou
 *     paramètre (?devis=1, ?assistant=1), y compris sur `hashchange` ;
 *   · ouverture par défaut sur desktop (≥ 1024 px), replié sur mobile ;
 *   · mise en vue de la carte puis focus sur le premier champ / la
 *     première pastille, en respectant `prefers-reduced-motion`.
 *
 * Le RENDU reste entièrement à la charge de l'appelant (render prop) : les
 * deux cartes gardent leurs classes, leurs boutons et leurs couleurs. Le
 * panneau accepte des classes supplémentaires (`panelClassName`,
 * `innerClassName`) pour que l'habillage existant continue de s'appliquer.
 */
export function CollapsibleCard({
  id,
  className,
  openClassName = "is-open",
  stateClassName,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  autoOpenAnchors = [],
  autoOpenParams = [],
  openOnDesktop = false,
  focusOnAutoOpen = true,
  scrollAlign = "start",
  panelClassName,
  innerClassName,
  children,
}: {
  /** Id de la carte (ancre éventuelle). */
  id?: string;
  className?: string;
  /** Classe d'état posée quand la carte est ouverte. */
  openClassName?: string;
  /** Classe d'état supplémentaire (ex. « is-sent »). */
  stateClassName?: string;
  /** Mode piloté : état fourni par l'appelant. */
  open?: boolean;
  /** Mode non piloté : état initial. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Ancres d'URL qui ouvrent la carte (sans le « # »). */
  autoOpenAnchors?: string[];
  /** Paramètres d'URL qui ouvrent la carte (`?devis=1`). */
  autoOpenParams?: string[];
  /** Ouvrir d'emblée sur grand écran. */
  openOnDesktop?: boolean;
  /** Donner le focus au premier contrôle lors d'une ouverture par URL. */
  focusOnAutoOpen?: boolean;
  scrollAlign?: ScrollLogicalPosition;
  panelClassName?: string;
  innerClassName?: string;
  children: (api: CollapsibleCardApi) => ReactNode;
}) {
  const [innerOpen, setInnerOpen] = useState(defaultOpen);
  const open = openProp ?? innerOpen;

  const cardRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  /** Vrai quand l'ouverture doit amener la carte dans la vue + focus. */
  const focusOnOpen = useRef(false);

  const panelId = useId();

  const setOpen = useCallback(
    (next: boolean) => {
      if (openProp === undefined) setInnerOpen(next);
      onOpenChange?.(next);
    },
    [onOpenChange, openProp],
  );

  const openWithFocus = useCallback(() => {
    focusOnOpen.current = true;
    setOpen(true);
  }, [setOpen]);

  const close = useCallback(() => {
    focusOnOpen.current = false;
    setOpen(false);
  }, [setOpen]);

  const toggle = useCallback(() => {
    if (open) close();
    else openWithFocus();
  }, [close, open, openWithFocus]);

  /* 1. État initial : ancre / paramètre demandant la carte, sinon
        ouverture par défaut sur desktop. On écoute aussi `hashchange`
        (lien vers l'ancre depuis une autre section de la page). */
  useEffect(() => {
    const asksForCard = () => {
      const hash = window.location.hash.replace(/^#/, "").toLowerCase();
      if (hash && autoOpenAnchors.some((anchor) => anchor.toLowerCase() === hash)) return true;
      const params = new URLSearchParams(window.location.search);
      return autoOpenParams.some((param) => {
        const value = params.get(param);
        return value === "1" || value === "true";
      });
    };

    if (asksForCard()) {
      if (focusOnAutoOpen) focusOnOpen.current = true;
      setOpen(true);
    } else if (openOnDesktop && window.matchMedia(DESKTOP_QUERY).matches) {
      setOpen(true);
    }

    const onHashChange = () => {
      if (asksForCard()) openWithFocus();
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
    // `autoOpenAnchors` / `autoOpenParams` sont des tableaux littéraux :
    // les recréer à chaque rendu ne doit pas relancer l'effet.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* 2. Après dépliage : la carte vient dans la vue, puis le focus passe
        au premier champ / à la première pastille. */
  useEffect(() => {
    if (!open || !focusOnOpen.current) return;
    focusOnOpen.current = false;

    const card = cardRef.current;
    if (!card) return;
    const reduce = window.matchMedia(REDUCED_MOTION_QUERY).matches;
    card.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: scrollAlign });

    const timer = window.setTimeout(
      () => {
        card
          .querySelector<HTMLElement>(
            'input:not([type="hidden"]), select, textarea, [role="radio"][aria-checked="true"], [role="radio"], button',
          )
          ?.focus({ preventScroll: true });
      },
      reduce ? 0 : 240,
    );
    return () => window.clearTimeout(timer);
  }, [open, scrollAlign]);

  const renderPanel = (panelChildren: ReactNode) => (
    <div
      id={panelId}
      className={cn("collapse-card__panel", panelClassName)}
      inert={!open}
    >
      <div className={cn("collapse-card__inner", innerClassName)}>{panelChildren}</div>
    </div>
  );

  return (
    <div
      id={id}
      ref={cardRef}
      className={cn("collapse-card", className, open && openClassName, stateClassName)}
    >
      {children({
        open,
        toggle,
        openWithFocus,
        close,
        triggerProps: {
          type: "button",
          "aria-expanded": open,
          "aria-controls": panelId,
          onClick: toggle,
        },
        buttonRef,
        panelId,
        renderPanel,
      })}
    </div>
  );
}
