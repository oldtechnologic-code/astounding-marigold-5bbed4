"use client";

import * as m from "framer-motion/m";
import { useMotionValue, useTransform, type MotionStyle, type MotionValue } from "framer-motion";
import Link from "next/link";
import { useMemo, useRef, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { MotionBoundary } from "@/components/motion/motion-boundary";
import { useMotionGate } from "@/components/motion/motion-provider";
import { useSmoothed } from "@/components/motion/use-smoothed";

/* ============================================================
   INCLINAISON 3D AU POINTEUR — la carte suit la souris.
   ------------------------------------------------------------
   La carte pivote de quelques degrés autour de son centre, vers le
   pointeur (`rotateX` / `rotateY` sous une perspective), avec un lissage
   (`useSmoothed`) : elle répond tout de suite et revient d'elle-même à plat.
   Deux calques optionnels donnent la profondeur :
     · `TiltGlare`  — un reflet qui glisse sous le pointeur ;
     · `TiltLayer`  — un contenu « posé au-dessus » qui se décale de
                      quelques pixels (parallaxe entre texte et photo).

   FRONTIÈRE — `useTilt`, `TiltGlare` et `TiltLayer` s'emploient sous un
   `MotionBoundary` (c'est lui qui fournit le moteur aux composants `m`).
   `TiltLink` pose le sien.

   RÉSERVÉ AUX VRAIES SOURIS. `(hover: hover) and (pointer: fine)` +
   `pointerType === "mouse"` : rien sur écran tactile, rien sous
   `prefers-reduced-motion`, rien tant que le moteur n'est pas chargé.
   Dans tous ces cas `bind` est vide : l'élément est exactement celui du
   rendu serveur, avec ses survols CSS d'origine.

   Seules `transform` et `opacity` changent — aucune mise en page.
   Au repos, la transformation générée est vide : `transform: none`
   (ni couche graphique, ni contexte d'empilement conservés).
   ============================================================ */

/** Nervosité du lissage, par seconde (voir `useSmoothed`). */
const FOLLOW = 12;
const PRESS = 30;

type Box = { left: number; top: number; width: number; height: number };

export type TiltOptions = {
  /** Angle maximal, en degrés, atteint quand le pointeur est sur un bord. */
  max?: number;
  /** Échelle au survol (1 = aucune). */
  lift?: number;
  /** Distance de perspective, en pixels. */
  perspective?: number;
};

type TiltBind = {
  style?: MotionStyle;
  transformTemplate?: (transform: unknown, generated: string) => string;
  onPointerEnter?: (event: PointerEvent<HTMLElement>) => void;
  onPointerMove?: (event: PointerEvent<HTMLElement>) => void;
  onPointerLeave?: (event: PointerEvent<HTMLElement>) => void;
  onPointerDown?: (event: PointerEvent<HTMLElement>) => void;
  onPointerUp?: (event: PointerEvent<HTMLElement>) => void;
  onPointerCancel?: (event: PointerEvent<HTMLElement>) => void;
  "data-tilt"?: "on";
};

export type Tilt = {
  /** Vrai seulement avec une souris, moteur chargé, mouvement non réduit. */
  enabled: boolean;
  /** À étaler sur l'élément `m` incliné (vide quand `enabled` est faux). */
  bind: TiltBind;
  /** Position lissée du pointeur dans la carte : −0,5 (bord) … 0 (centre) … 0,5. */
  x: MotionValue<number>;
  y: MotionValue<number>;
  /** Survol lissé : 0 (dehors) … 1 (dedans). */
  hover: MotionValue<number>;
  /** Dimensions de la carte, mesurées à l'entrée du pointeur. */
  width: MotionValue<number>;
  height: MotionValue<number>;
};

const NO_BIND: TiltBind = {};

export function useTilt({ max = 6, lift = 1.015, perspective = 900 }: TiltOptions = {}): Tilt {
  const { ready, reduced, finePointer } = useMotionGate();
  const enabled = ready && !reduced && finePointer;

  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const over = useMotionValue(0);
  const pressed = useMotionValue(0);
  const width = useMotionValue(0);
  const height = useMotionValue(0);

  const x = useSmoothed(px, FOLLOW);
  const y = useSmoothed(py, FOLLOW);
  const hover = useSmoothed(over, FOLLOW);
  const press = useSmoothed(pressed, PRESS);

  // Pointeur à droite → le bord droit s'enfonce ; pointeur en bas → le bas s'enfonce.
  const rotateX = useTransform(y, (v) => -v * 2 * max);
  const rotateY = useTransform(x, (v) => v * 2 * max);
  const scale = useTransform([hover, press], ([h, p]: number[]) => 1 + h * (lift - 1) - p * 0.012);

  /** Boîte de la carte en coordonnées de PAGE : reste juste si la page défile sous le pointeur. */
  const box = useRef<Box | null>(null);

  const bind = useMemo<TiltBind>(() => {
    if (!enabled) return NO_BIND;

    const measure = (el: HTMLElement): Box => {
      const r = el.getBoundingClientRect();
      const next = { left: r.left + window.scrollX, top: r.top + window.scrollY, width: r.width, height: r.height };
      box.current = next;
      width.set(r.width);
      height.set(r.height);
      return next;
    };
    const release = () => {
      box.current = null;
      px.set(0);
      py.set(0);
      over.set(0);
      pressed.set(0);
    };

    return {
      "data-tilt": "on",
      style: { rotateX, rotateY, scale },
      // La perspective n'existe que pendant l'inclinaison (voir en-tête).
      transformTemplate: (_: unknown, generated: string) =>
        generated ? `perspective(${perspective}px) ${generated}` : "none",
      onPointerEnter(event) {
        if (event.pointerType !== "mouse") return;
        measure(event.currentTarget);
        over.set(1);
      },
      onPointerMove(event) {
        if (event.pointerType !== "mouse") return;
        const b = box.current ?? measure(event.currentTarget);
        if (b.width === 0 || b.height === 0) return;
        const clamp = (v: number) => Math.max(-0.5, Math.min(0.5, v));
        px.set(clamp((event.pageX - b.left) / b.width - 0.5));
        py.set(clamp((event.pageY - b.top) / b.height - 0.5));
        over.set(1);
      },
      onPointerLeave: release,
      onPointerCancel: release,
      onPointerDown(event) {
        if (event.pointerType === "mouse") pressed.set(1);
      },
      onPointerUp() {
        pressed.set(0);
      },
    };
  }, [enabled, perspective, rotateX, rotateY, scale, px, py, over, pressed, width, height]);

  return { enabled, bind, x, y, hover, width, height };
}

/**
 * Reflet — une tache de lumière qui glisse sous le pointeur.
 * À placer dans la carte inclinée (qui doit être `position: relative` et
 * `overflow: hidden`). La tache a une taille fixe et ne se déplace que par
 * `transform` : aucun dégradé n'est repeint pendant le mouvement.
 * `tone="ink"` : halo rouge discret, pour les cartes claires où un reflet
 * blanc ne se verrait pas.
 */
export function TiltGlare({ tilt, tone = "light" }: { tilt: Tilt; tone?: "light" | "ink" }) {
  const x = useTransform([tilt.x, tilt.width], ([v, w]: number[]) => v * w);
  const y = useTransform([tilt.y, tilt.height], ([v, h]: number[]) => v * h);
  if (!tilt.enabled) return null;
  return (
    <m.span
      aria-hidden="true"
      className={cn("tilt-glare", tone === "ink" && "tilt-glare--ink")}
      style={{ x, y, opacity: tilt.hover }}
    />
  );
}

/**
 * Calque en relief — un contenu de la carte qui se décale de `depth` pixels
 * (au plus) vers le pointeur, comme s'il flottait au-dessus de la photo.
 * Sans inclinaison active, c'est une simple balise sans style.
 */
export function TiltLayer({
  tilt,
  depth = 8,
  as = "span",
  className,
  children,
}: {
  tilt: Tilt;
  depth?: number;
  as?: "span" | "div";
  className?: string;
  children: ReactNode;
}) {
  const x = useTransform(tilt.x, (v) => v * 2 * depth);
  const y = useTransform(tilt.y, (v) => v * 2 * depth);
  const Tag = as === "div" ? m.div : m.span;
  return (
    <Tag className={className} style={tilt.enabled ? { x, y } : undefined}>
      {children}
    </Tag>
  );
}

/** `next/link` rendu par Framer Motion : même lien, même balise `<a>`, capable de s'incliner. */
const MotionNextLink = m.create(Link);

/**
 * Carte-lien inclinable — pour les cartes dont TOUTE la surface est un lien.
 *
 * Rend exactement la balise d'origine : `next/link` pour une adresse interne
 * (`/…`), un `<a>` simple pour une ancre (`#…`) ou une adresse externe. Sans
 * souris, sans moteur ou en mouvement réduit, aucun attribut ni style n'est
 * ajouté : c'est le lien d'avant.
 *
 * La carte doit être `position: relative` et `overflow: hidden` pour le
 * reflet (c'est le cas des cartes de la peau).
 */
export function TiltLink({
  href,
  className,
  children,
  options,
  glare = "light",
  target,
  rel,
  "aria-label": ariaLabel,
}: {
  href: string;
  className?: string;
  children: ReactNode;
  options?: TiltOptions;
  /** Reflet sous le pointeur : `light` (photo, fond sombre), `ink` (carte claire) ou `false`. */
  glare?: "light" | "ink" | false;
  target?: string;
  rel?: string;
  "aria-label"?: string;
}) {
  const tilt = useTilt(options);
  const content = (
    <>
      {children}
      {glare ? <TiltGlare tilt={tilt} tone={glare} /> : null}
    </>
  );
  return (
    <MotionBoundary>
      {href.startsWith("/") ? (
        <MotionNextLink href={href} className={className} aria-label={ariaLabel} target={target} rel={rel} {...tilt.bind}>
          {content}
        </MotionNextLink>
      ) : (
        <m.a href={href} className={className} aria-label={ariaLabel} target={target} rel={rel} {...tilt.bind}>
          {content}
        </m.a>
      )}
    </MotionBoundary>
  );
}
