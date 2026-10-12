import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/**
 * Button — base unique du site (shadcn/ui + cva), charte Ahmed Red Cars.
 *
 * DEUX VARIANTES PARTAGÉES, UNE SEULE GÉOMÉTRIE (src/app/buttons.css) :
 *   · `primary` (alias `default`) — encre pleine #0A0A0A, texte blanc,
 *     survol #262626 ;
 *   · `secondary` (alias `outline`) — contour 1,5 px d'encre, texte
 *     encre, survol encre pleine + texte blanc.
 * Toutes deux mesurent 52 px de haut (48 px dans une carte : `size="card"`),
 * partagent le même padding horizontal, le même rayon, la même graisse
 * (600) et le même cerclage de focus (2 px `--color-brand`, décalé de
 * 2 px) : échanger une variante ne déplace pas un pixel — c'est ce qui
 * permet à une carte de passer de « Réserver » (plein) à « Voir le
 * détail » (contour) sans saut de mise en page.
 *
 * Les variantes historiques (`dark`, `light`, `outline-light`, `ghost`)
 * restent disponibles, inchangées : elles servent les surfaces d'encre et
 * les cas particuliers laissés volontairement tels quels (bouton
 * téléphone, boutons de dialogue). Les tailles `sm` / `md` / `lg`
 * conservent leurs anciennes valeurs utilitaires pour ces variantes ; les
 * deux variantes partagées lisent, elles, les jetons `--btn-h` / `--btn-px`
 * (52 px / 48 px) définis dans buttons.css.
 */
const buttonVariants = cva(
  [
    "inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-xl font-semibold tracking-[-0.01em]",
    "transition-colors duration-200 motion-reduce:transition-none active:scale-[0.985] motion-reduce:active:scale-100",
    "outline-none disabled:pointer-events-none disabled:opacity-45",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0",
  ].join(" "),
  {
    variants: {
      variant: {
        // Variantes partagées : toute la matière (fond, contour, texte,
        // survol, focus) est décrite une seule fois, dans buttons.css.
        primary: "btn-primary",
        default: "btn-primary",
        secondary: "btn-secondary",
        outline: "btn-secondary",
        // Surface d'encre : contour et texte blancs, liseré clair.
        "secondary-on-dark": "btn-secondary btn-secondary--on-dark",
        // Variantes historiques — inchangées.
        dark: "bg-graphite text-warm-white hover:bg-charcoal focus-visible:ring-[3px] focus-visible:ring-foreground/25 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        light:
          "border border-black/[0.06] bg-white text-ink hover:bg-warm-white focus-visible:ring-[3px] focus-visible:ring-white/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        "outline-light":
          "border border-white/30 text-warm-white hover:bg-white/10 focus-visible:ring-[3px] focus-visible:ring-white/40 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        ghost: "text-foreground-soft hover:bg-ink/[0.04] hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-foreground/20 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
      },
      size: {
        // `card` : la taille DANS une carte (48 px) — les deux variantes.
        card: "[--btn-h:48px] [--btn-px:20px] text-[14px]",
        // Taille par défaut du site : 52 px (lue depuis buttons.css).
        default: "[--btn-h:52px] [--btn-px:24px] text-[15px] lg:text-base",
        lg: "[--btn-h:52px] [--btn-px:24px] h-12 px-7 text-[15px] lg:h-14 lg:px-8 lg:text-base",
        md: "[--btn-h:48px] [--btn-px:20px] h-12 px-5 text-sm lg:text-[15px]",
        sm: "[--btn-h:44px] [--btn-px:16px] h-11 px-4 text-[13px] lg:text-[14px]",
      },
    },
    defaultVariants: { variant: "primary", size: "default" },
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
