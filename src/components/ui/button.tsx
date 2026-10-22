import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/**
 * Button — base unique du site (shadcn/ui + cva), charte Ahmed Red Cars.
 *
 * Toute la matière (jetons centralisés or / noir / désactivé, états hover,
 * active, focus-visible et disabled sans opacité) vit dans `src/app/buttons.css`.
 */
const buttonVariants = cva(
  [
    "inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-xl font-medium tracking-[-0.01em]",
    "transition-colors duration-200 motion-reduce:transition-none",
    "outline-none disabled:pointer-events-none",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0",
  ].join(" "),
  {
    variants: {
      variant: {
        primary: "btn-primary",
        default: "btn-primary",
        secondary: "btn-secondary",
        outline: "btn-secondary",
        "secondary-on-dark": "btn-secondary btn-secondary--on-dark",
        dark: "btn-secondary",
        light: "btn-primary btn-primary--on-dark",
        "outline-light": "btn-secondary btn-secondary--on-dark",
        ghost: "btn-ghost",
      },
      size: {
        card: "[--btn-h:48px] [--btn-px:20px] text-[14px]",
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
