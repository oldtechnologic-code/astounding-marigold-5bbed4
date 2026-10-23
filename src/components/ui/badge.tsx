import { cn } from "@/lib/utils";
import type { ReactNode } from "react";
import { cva } from "class-variance-authority";

/**
 * Badge — pastilles d'état sobres : teinte de fond basse saturation,
 * point de statut, typographie discrète. Aucune couleur agressive.
 */
type Tone = "neutral" | "success" | "info" | "violet" | "amber" | "danger" | "accent" | "gold";

const tones: Record<Tone, string> = {
  neutral: "bg-surface-muted text-foreground-soft border-border-strong/60",
  success: "bg-ok-bg text-ok border-ok-border", // « Disponible » : vert discret
  info: "bg-info-bg text-info border-info-border",
  violet: "bg-[hsl(var(--slate-95))] text-[hsl(var(--violet))] border-[hsl(var(--slate-88))]",
  amber: "bg-amber-bg text-amber border-amber-border",
  danger: "bg-danger-bg text-danger border-danger-border",
  accent: "bg-brand-red-soft text-brand-red-strong border-brand-red/20",
  gold: "bg-gold-soft text-gold-deep border-gold/40 shadow-xs",
};

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-[0.01em]",
  { variants: { tone: tones }, defaultVariants: { tone: "neutral" } }
);

const dots: Record<Tone, string> = {
  neutral: "bg-foreground-faint",
  success: "bg-ok",
  info: "bg-info",
  violet: "bg-[hsl(var(--violet))]",
  amber: "bg-amber",
  danger: "bg-danger",
  accent: "bg-brand-red",
  gold: "bg-gold",
};

export function Badge({
  children,
  tone = "neutral",
  dot = false,
  className,
}: {
  children: ReactNode;
  tone?: Tone;
  dot?: boolean;
  className?: string;
}) {
  return (
    <span
      data-slot="badge"
      className={cn(badgeVariants({ tone }), className)}
    >
      {dot && <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", dots[tone])} aria-hidden="true" />}
      {children}
    </span>
  );
}

/**
 * Badge sur image / fond sombre : verre fumé neutre, point de statut coloré.
 */
export function BadgeOnDark({
  children,
  dotClassName,
  className,
}: {
  children: ReactNode;
  dotClassName?: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/55 px-2.5 py-1 text-xs font-medium text-white/90 backdrop-blur-md",
        className
      )}
    >
      {dotClassName && <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", dotClassName)} aria-hidden="true" />}
      {children}
    </span>
  );
}

export { badgeVariants };
export type { Tone };
