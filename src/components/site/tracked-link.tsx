"use client";

import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { track } from "@vercel/analytics";

/**
 * ÉVÉNEMENTS ANALYTICS DES CTA
 * ------------------------------------------------------------
 * Un seul point d'émission : `trackCta(action, placement)`. Vercel
 * Analytics est déjà installé (`<Analytics />` dans le layout) ; en
 * l'absence de script ou dans un environnement qui le bloque, l'appel
 * échoue silencieusement et la navigation continue.
 *
 * Aucun cookie, aucun identifiant, aucune donnée personnelle : la
 * propriété envoyée est un libellé de placement.
 */
export type CtaPlacement =
  | "header"
  | "hero"
  | "tools"
  | "selection"
  | "steps"
  | "footer"
  | "agency"
  /** Page flotte — tuiles véhicule. */
  | "fleet"
  /** Fiche véhicule — réservation et WhatsApp. */
  | "vehicle";

export function trackCta(action: string, placement: CtaPlacement, extra?: number | string) {
  try {
    track(`cta_${action}`, {
      placement,
      ...(typeof extra === "number" ? { value: extra } : {}),
      ...(typeof extra === "string" ? { target: extra } : {}),
    });
  } catch {
    // Analyse indisponible : le lien reste un lien.
  }
}

type Props = ComponentProps<typeof Link> & {
  action: string;
  placement: CtaPlacement;
  extra?: number | string;
  children: ReactNode;
};

/** Lien interne qui émet son événement au clic (ou au clavier Entrée). */
export function TrackedLink({ action, placement, extra, children, ...rest }: Props) {
  return (
    <Link {...rest} onClick={() => trackCta(action, placement, extra)}>
      {children}
    </Link>
  );
}

/** Même chose pour un lien externe (WhatsApp, téléphone, carte). */
export function TrackedAnchor({
  action,
  placement,
  extra,
  children,
  ...rest
}: ComponentProps<"a"> & { action: string; placement: CtaPlacement; extra?: number | string }) {
  return (
    <a {...rest} onClick={() => trackCta(action, placement, extra)}>
      {children}
    </a>
  );
}
