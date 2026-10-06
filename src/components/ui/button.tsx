import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Shared action primitive. The red brand color is intentionally reserved for
 * the one primary action; all supporting actions are architectural neutrals.
 */
type Variant =
  | "primary"
  | "dark"
  | "light"
  | "outline"
  | "outline-light"
  | "ghost";
type Size = "sm" | "md" | "lg";

const variants: Record<Variant, string> = {
  primary: "btn-satin text-white focus-visible:ring-red/45",
  dark: "bg-carbon-deep text-white hover:bg-pure-black focus-visible:ring-white/40",
  light: "border border-ash-border bg-white text-carbon-deep hover:bg-marble-gray focus-visible:ring-carbon-deep/30",
  outline: "border border-ash-border bg-transparent text-carbon-deep hover:border-carbon-deep hover:bg-marble-gray focus-visible:ring-carbon-deep/30",
  "outline-light": "border border-white/40 text-white hover:border-white hover:bg-white/10 focus-visible:ring-white/50",
  ghost: "text-foreground-soft hover:bg-marble-gray hover:text-carbon-deep focus-visible:ring-carbon-deep/30",
};

// Touch targets remain at least 40px high, independent of the visual system.
const sizes: Record<Size, string> = {
  sm: "h-10 px-4 text-[11px]",
  md: "h-11 px-5 text-[12px]",
  lg: "h-12 px-7 text-[13px] sm:h-13",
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
        "inline-flex select-none items-center justify-center gap-2 rounded-none font-display font-bold uppercase tracking-[0.12em]",
        "transition-colors duration-200 ease-out active:opacity-85",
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
