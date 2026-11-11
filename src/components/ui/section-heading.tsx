"use client";

import * as React from "react";
import * as m from "framer-motion/m";
import { cn } from "@/lib/utils";
import { CASCADE_ITEM, useRevealCascade } from "@/components/site/reveal";

/**
 * SectionHeading — composant unique d'en-tête de section (accueil & pages).
 *
 * Structure unique, empilée et centrée à tous les paliers (mobile → desktop ≥ 1024) :
 *   1. Eyebrow centré entouré d'un filet rouge-or de chaque côté (écart 12 px) ;
 *   2. Titre condensé (Barlow Condensed 500 via `.arc-section-title`),
 *      `text-wrap: balance` ;
 *   3. Sous-titre centré (`max-width: 36ch`, `margin-inline: auto`, `text-wrap: balance`).
 *
 * MOUVEMENT — placé dans un `<Reveal variant="lead">`, l'en-tête se pose en
 * CASCADE : étiquette, titre puis sous-titre (voir `reveal.tsx`). Les trois
 * pièces deviennent alors des éléments `m` qui héritent de l'état du `Reveal`.
 * Hors d'un `Reveal` (ou avec `cascade={false}`), ce sont de simples balises :
 * le balisage, les classes et le rendu serveur sont strictement ceux d'avant,
 * et les sections qui animent leur titre en CSS gardent la main.
 */
export function SectionHeading({
  eyebrow,
  eyebrowClassName,
  title,
  description,
  tone = "light",
  as = "h2",
  id,
  className,
}: {
  eyebrow?: React.ReactNode;
  eyebrowClassName?: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Conservé pour compatibilité des appels existants : toujours centré. */
  align?: "center" | "left";
  tone?: "light" | "dark";
  as?: "h2" | "h3";
  id?: string;
  className?: string;
}) {
  const cascade = useRevealCascade();
  // Même balise dans les deux cas : seule la version `m` reçoit les variantes.
  // Accès STATIQUES à `m.p`, `m.h2`, `m.h3` (jamais `m[as]`) : un accès
  // dynamique obligerait le paquet à embarquer tout l'espace de noms `m`.
  const P = cascade ? m.p : "p";
  const Title = cascade ? (as === "h3" ? m.h3 : m.h2) : as;
  const part = cascade ? { variants: CASCADE_ITEM } : undefined;

  return (
    <div
      className={cn(
        "arc-section-head",
        tone === "dark" && "arc-section-head--dark",
        className,
      )}
    >
      {eyebrow != null && eyebrow !== "" && (
        <P className={cn("arc-section-head__eyebrow", eyebrowClassName)} {...part}>
          <span className="arc-section-head__rule" aria-hidden="true">
            <span className={cn("h-full flex-1", tone === "dark" ? "bg-brand-night" : "bg-brand")} />
            <span className={cn("h-full w-[28%]", tone === "dark" ? "bg-brand-text-on-dark/45" : "bg-brand-text-on-light/45")} />
          </span>
          <span className="arc-section-head__eyebrow-text">{eyebrow}</span>
          <span className="arc-section-head__rule" aria-hidden="true">
            <span className={cn("h-full w-[28%]", tone === "dark" ? "bg-brand-text-on-dark/45" : "bg-brand-text-on-light/45")} />
            <span className={cn("h-full flex-1", tone === "dark" ? "bg-brand-night" : "bg-brand")} />
          </span>
        </P>
      )}
      <Title id={id} className="arc-section-title arc-section-head__title" {...part}>
        {title}
      </Title>
      {description != null && description !== "" && (
        <P className="arc-section-head__desc" {...part}>
          {description}
        </P>
      )}
    </div>
  );
}
