import * as React from "react"
import { cn } from "@/lib/utils"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex field-sizing-content min-h-16 w-full rounded-lg border border-field-border bg-surface-field px-3 py-2 text-sm",
        "placeholder:text-text-faint",
        "transition-colors duration-150 outline-none",
        "hover:bg-surface-card-hover",
        "focus-visible:ring-2 focus-visible:ring-ring/60",
        "disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
        "aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-destructive/60",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
