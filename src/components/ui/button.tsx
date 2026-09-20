import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Button — Design System AHMED RED CARS
 * Le rouge est réservé à l'action principale. Sur fonds sombres, « light »
 * reste neutre ; le rouge n'apparaît que pour l'action d'ancrage.
 */
type Variant =
  | "primary" // action principale — Automotive Red
  | "dark"    // action secondaire forte — encre/graphite
  | "light"   // sur fond sombre — blanc chaud
  | "outline" // contour discret, fond transparent
  | "outline-light" // contour sur fond sombre
  | "ghost";  // texte seul, feedback au survol
type Size = "sm" | "md" | "lg";

const variants: Record<Variant, string> = {
  primary:
    "bg-red text-white hover:bg-red-deep active:bg-red-deep shadow-[0_1px_2px_rgba(140,21,36,0.25)] focus-visible:ring-red/35",
  dark: "bg-graphite text-warm-white hover:bg-charcoal focus-visible:ring-foreground/25",
  light: "bg-white text-ink border border-black/[0.06] hover:bg-surface-muted focus-visible:ring-white/60",
  outline:
    "border border-border-strong bg-transparent text-foreground hover:bg-surface-muted hover:border-foreground/30 focus-visible:ring-foreground/20",
  "outline-light":
    "border border-white/25 text-warm-white hover:bg-white/10 hover:border-white/40 focus-visible:ring-white/40",
  ghost: "text-foreground-soft hover:text-foreground hover:bg-ink/[0.04] focus-visible:ring-foreground/20",
};

// Cibles tactiles ≥ 44px (accessibilité)
const sizes: Record<Size, string> = {
  sm: "h-10 px-4 text-[13px]",
  md: "h-11 px-5 text-sm",
  lg: "h-12 px-7 text-[15px] sm:h-13",
};

export function Button({
  className,
  variant = "primary",
  size = "md",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
}) {
  return (
    <button
      className={cn(
        "inline-flex select-none items-center justify-center gap-2 rounded-full font-semibold tracking-[-0.01em]",
        "transition-all duration-200 ease-out active:scale-[0.985]",
        "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        "disabled:pointer-events-none disabled:opacity-45",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    />
  );
}
