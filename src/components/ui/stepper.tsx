"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * INDICATEUR D'ÉTAPES — le seul numéroteur du formulaire.
 *
 * Trois règles non négociables :
 *  1. Aucune pastille numérotée ne double cet indicateur à côté d'un
 *     libellé de champ (elles entraient en contradiction avec lui).
 *  2. Jamais de débordement horizontal : la grille partage la largeur
 *     disponible en colonnes égales (`minmax(0, 1fr)`), les libellés
 *     sont centrés et passent sur deux lignes dès 320 px. Le dernier
 *     libellé ne peut plus être rogné.
 *  3. AUCUNE couleur n'est écrite ici. Ce composant pose la structure,
 *     les tailles, les cibles tactiles (≥ 44 px) et des noms d'états
 *     (`arc-step-dot--active/--done/--todo`, `arc-step-track--*`,
 *     `arc-step-label--active`) ; la palette de l'indicateur (cercles
 *     noirs et coche / numéro en `--accent-lime`) vit dans `globals.css`.
 *     Ni la navigation, ni `aria-current="step"`, ni l'ordre des pas ne
 *     dépendent de ces couleurs.
 */
export type WizardStep = {
  /** Libellé court — il peut passer sur deux lignes en mobile. */
  label: string;
  /** Accessibilité : nom complet annoncé par les lecteurs d'écran. */
  fullLabel?: string;
};

export function Stepper({
  steps,
  current,
  maxVisited,
  onSelect,
  word = "Étape",
  className,
  compact = false,
}: {
  steps: WizardStep[];
  /** Index de l'étape affichée (0-based). */
  current: number;
  /** Index de l'étape la plus éloignée déjà atteinte : seule zone cliquable vers l'avant. */
  maxVisited: number;
  onSelect?: (index: number) => void;
  /** « Étape » dans la langue courante. */
  word?: string;
  className?: string;
  /**
   * Registre SERRÉ — réservé à la carte de réservation flottante du hero
   * (mobile), où chaque pixel vertical compte : la pastille perd 4 px et
   * l'écart pastille → libellé 2 px. Aucune information ne disparaît, la
   * cible tactile reste supérieure à 24 px, et la page de réservation
   * (registre confortable) n'est pas touchée.
   */
  compact?: boolean;
}) {
  const last = steps.length - 1;

  return (
    <ol
      className={cn("grid gap-x-1 sm:gap-x-2", className)}
      style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}
    >
      {steps.map((step, i) => {
        const done = i < current;
        const active = i === current;
        const reachable = Boolean(onSelect) && i <= Math.max(maxVisited, current) && !active;

        const dot = (
          <span
            className={cn(
              /* Couleurs et transitions : `.arc-step-dot*` (globals.css) —
                 aucune valeur de couleur n'est posée ici. */
              "arc-step-dot flex shrink-0 items-center justify-center rounded-full",
              compact ? "h-5 w-5 text-xs sm:h-7 sm:w-7 sm:text-xs lg:h-9 lg:w-9 lg:text-[13px]" : "h-7 w-7 text-xs sm:h-7 sm:w-7 lg:h-9 lg:w-9 lg:text-[13px]",
              active ? "arc-step-dot--active" : done ? "arc-step-dot--done" : "arc-step-dot--todo",
            )}
            aria-hidden="true"
          >
            {done ? <Check className={compact ? "h-3 w-3" : "h-3.5 w-3.5"} strokeWidth={3} /> : i + 1}
          </span>
        );

        return (
          <li key={step.label} className={cn("flex min-w-0 flex-col items-center", compact ? "gap-1" : "gap-1.5")} aria-current={active ? "step" : undefined}>
            <div className="flex w-full items-center">
              <span
                className={cn(
                  "arc-step-track h-px flex-1",
                  i === 0 ? "arc-step-track--hidden" : done || active ? "arc-step-track--done" : "arc-step-track--todo",
                )}
                aria-hidden="true"
              />
              {reachable ? (
                <button
                  type="button"
                  onClick={() => onSelect?.(i)}
                  className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ink/30"
                  aria-label={`${word} ${i + 1} — ${step.fullLabel ?? step.label}`}
                >
                  {dot}
                </button>
              ) : (
                <span className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center">
                  <span className="flex shrink-0">{dot}</span>
                </span>
              )}
              <span
                className={cn(
                  "arc-step-track h-px flex-1",
                  i === last ? "arc-step-track--hidden" : done ? "arc-step-track--done" : "arc-step-track--todo",
                )}
                aria-hidden="true"
              />
            </div>
            <span
              className={cn(
                "arc-step-label w-full text-center text-xs uppercase leading-[1.15] tracking-[0.04em] whitespace-nowrap sm:text-xs sm:tracking-[0.08em] lg:text-[13px] lg:leading-[1.3]",
                active && "arc-step-label--active",
              )}
            >
              {step.label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
