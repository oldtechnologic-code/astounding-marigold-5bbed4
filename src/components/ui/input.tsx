import * as React from "react"
import { cn } from "@/lib/utils"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "file:text-foreground placeholder:text-text-faint selection:bg-th-brand/20 selection:text-foreground",
        // Champ rempli : aplat `--surface-field` et filet 3:1 au repos.
        // Le focus conserve son anneau d'accent.
        "flex h-9 w-full min-w-0 rounded-lg border border-field-border bg-surface-field px-3 py-1 text-sm",
        "transition-colors duration-150 outline-none",
        "hover:bg-surface-card-hover",
        "focus-visible:ring-2 focus-visible:ring-ring/60",
        "disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
        // État d'erreur : anneau coloré (exception autorisée), jamais un filet.
        "aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-destructive/60",
        className
      )}
      {...props}
    />
  )
}

export { Input }
