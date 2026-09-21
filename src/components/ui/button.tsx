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
  // `btn-satin` : le bordeaux n'est plus un aplat mais une surface
  // satinée, avec reflet, creux et élévation au survol (globals.css).
  primary:
    "btn-satin text-white focus-visible:ring-red/35",
  dark: "bg-graphite text-warm-white hover:bg-charcoal hover:shadow-[0_12px_26px_-16px_rgba(0,0,0,0.7)] focus-visible:ring-foreground/25",
  light:
    "bg-white text-ink border border-black/[0.06] hover:bg-surface-muted hover:-translate-y-px hover:shadow-[0_14px_28px_-16px_rgba(0,0,0,0.5)] focus-visible:ring-white/60",
  // Contours : le filet se réchauffe (champagne) et le bouton s'élève
  // d'un pixel — jamais un simple aplat de couleur au survol.
  outline:
    "border border-border-strong bg-transparent text-foreground hover:bg-surface-muted hover:border-gold/50 hover:-translate-y-px hover:shadow-[0_12px_24px_-18px_rgba(22,21,26,0.55)] focus-visible:ring-foreground/20",
  "outline-light":
    "border border-white/25 text-warm-white hover:bg-white/10 hover:border-gold-lift/50 hover:-translate-y-px hover:shadow-[0_12px_26px_-18px_rgba(0,0,0,0.85)] focus-visible:ring-white/40",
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
