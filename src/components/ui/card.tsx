import * as React from "react"
import { cn } from "@/lib/utils"

/**
 * CARTE — point d'entrée unique des surfaces.
 *
 * La matière (rayon, filet, ombres, lumière, interaction) est portée par
 * `src/app/cards.css` (système « Atelier »). Les classes utilitaires ci-dessous
 * restent le repli de structure (flex, gap) et de couleur de fond.
 *
 * Variantes (attribut `data-variant`, optionnel) :
 * - surface    : panneau élevé, grand rayon
 * - ledger     : registre plat, sans relief (listes, tableaux, journaux)
 * - spotlight  : dalle graphite, une seule par écran
 * - alert      : bandeau d'alerte, filet de danger
 * Sans variante : carte générique légèrement élevée (comportement historique,
 * les teintes posées par les écrans sont conservées).
 */
export type CardVariant = "surface" | "ledger" | "spotlight" | "alert"

function Card({
  className,
  variant,
  ...props
}: React.ComponentProps<"div"> & { variant?: CardVariant }) {
  return (
    <div
      data-slot="card"
      data-variant={variant}
      className={cn(
        "bg-surface-card text-card-foreground flex flex-col gap-3 rounded-card border border-border dark:border-line dark:bg-surface-card",
        "transition-colors duration-[var(--ck-dur-1)] ease-[var(--ck-ease)]",
        className
      )}
      {...props}
    />
  )
}

function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-header" className={cn("@container/card-header grid auto-rows-min grid-rows-[auto_auto] items-start gap-1.5 px-(--ui-card-inset)", className)} {...props} />
}
function CardTitle({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-title" className={cn("h-card leading-snug text-text-title dark:text-ink", className)} {...props} />
}
function CardDescription({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-description" className={cn("h-meta", className)} {...props} />
}
function CardAction({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-action" className={cn("col-start-2 row-span-2 row-start-1 self-start justify-self-end", className)} {...props} />
}
function CardContent({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-content" className={cn("px-(--ui-card-inset)", className)} {...props} />
}
function CardFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-footer" className={cn("flex items-center px-(--ui-card-inset)", className)} {...props} />
}

export { Card, CardHeader, CardFooter, CardTitle, CardAction, CardDescription, CardContent }
