import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/**
 * Button — base shadcn/ui (cva + Slot), charte Ahmed Red Cars.
 * `primary` (alias `default`) = encre pleine (#0A0A0A) ; `outline` = contour d'encre.
 * Les variantes historiques (dark, light, outline-light, ghost) et les tailles
 * sm / md / lg restent disponibles pour ne rien casser sur le site.
 * Cibles tactiles : 48 px sur mobile (44 px pour `sm`).
 */
const buttonVariants = cva(
  [
    "inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-xl font-semibold tracking-[-0.01em]",
    "transition-colors duration-200 motion-reduce:transition-none active:scale-[0.985] motion-reduce:active:scale-100",
    "outline-none focus-visible:ring-[3px] focus-visible:ring-ink/40 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
    "disabled:pointer-events-none disabled:opacity-45",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0",
  ].join(" "),
  {
      variants: {
      variant: {
        // Boutons noirs : focus visible en rouge de signature (outline
        // littéral, pas l'anneau générique en ink/40 de la base ci-dessus).
        primary:
          "bg-ink text-white shadow-xs hover:bg-ink-hover focus-visible:ring-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
        default:
          "bg-ink text-white shadow-xs hover:bg-ink-hover focus-visible:ring-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
        outline: "border border-ink bg-transparent text-ink hover:bg-ink/[0.05]",
        dark: "bg-graphite text-warm-white hover:bg-charcoal focus-visible:ring-foreground/25",
        light: "border border-black/[0.06] bg-white text-ink hover:bg-warm-white focus-visible:ring-white/60",
        "outline-light": "border border-white/30 text-warm-white hover:bg-white/10 focus-visible:ring-white/40",
        ghost: "text-foreground-soft hover:bg-ink/[0.04] hover:text-foreground focus-visible:ring-foreground/20",
      },
      size: {
        sm: "h-11 px-4 text-[13px] lg:text-[14px]",
        md: "h-12 px-5 text-sm lg:text-[15px]",
        default: "h-12 px-5 text-sm lg:text-[15px]",
        lg: "h-12 px-7 text-[15px] lg:h-14 lg:px-8 lg:text-base",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  }
);

type ButtonProps = React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean };

function Button({ className, variant, size, asChild = false, ...props }: ButtonProps) {
  const Comp = asChild ? Slot : "button";
  return <Comp data-slot="button" className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}

export { Button, buttonVariants };
export type { ButtonProps };
