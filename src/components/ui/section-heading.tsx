import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * SectionHeading — composant unique d'en-tête de section (accueil & pages).
 *
 * Structure unique, empilée et centrée à tous les paliers (mobile → desktop ≥ 1024) :
 *   1. Eyebrow centré entouré d'un filet rouge-or de chaque côté (écart 12 px) ;
 *   2. Titre condensé (Barlow Condensed 500 via `.arc-section-title`),
 *      `text-wrap: balance` ; clamp(..., 44px) max sur PC (1920, 1440, 1366) ;
 *   3. Sous-titre centré (`max-width: 36ch`, `margin-inline: auto`, `text-wrap: balance`).
 */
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
  const Tag = as;

  return (
    <div
      className={cn(
        "arc-section-head",
        tone === "dark" && "arc-section-head--dark",
        className,
      )}
    >
      {eyebrow != null && eyebrow !== "" && (
        <p className={cn("arc-section-head__eyebrow", eyebrowClassName)}>
          <span className="arc-section-head__rule" aria-hidden="true">
            <span className={cn("h-full flex-1", tone === "dark" ? "bg-brand-night" : "bg-brand")} />
            <span className={cn("h-full w-[28%]", tone === "dark" ? "bg-brand-text-on-dark/45" : "bg-brand-text-on-light/45")} />
          </span>
          <span className="arc-section-head__eyebrow-text">{eyebrow}</span>
          <span className="arc-section-head__rule" aria-hidden="true">
            <span className={cn("h-full w-[28%]", tone === "dark" ? "bg-brand-text-on-dark/45" : "bg-brand-text-on-light/45")} />
            <span className={cn("h-full flex-1", tone === "dark" ? "bg-brand-night" : "bg-brand")} />
          </span>
        </p>
      )}
      <Tag id={id} className="arc-section-title arc-section-head__title">
        {title}
      </Tag>
      {description != null && description !== "" && (
        <p className="arc-section-head__desc">{description}</p>
      )}
    </div>
  );
}
