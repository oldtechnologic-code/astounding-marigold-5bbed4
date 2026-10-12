import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Champs — Design System Ahmed Red Cars
 * Surfaces blanches, filet chaud, focus rouge fin (3px de halo).
 */
const base = cn(
  "w-full min-w-0 max-w-full rounded-xl border-[1.5px] border-input bg-surface px-3.5 py-2.5 text-sm text-foreground lg:min-h-12 lg:px-4 lg:text-[15px]",
  "placeholder:text-foreground-faint/80 shadow-[inset_0_1px_0_rgba(28,26,22,0.02)]",
  "transition-all duration-150 ease-out outline-none",
  "focus:border-ink focus:ring-[3px] focus:ring-ink/10",
  "disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-foreground-soft disabled:opacity-70"
);

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(base, className)} {...props} />;
}

export function Textarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(base, "min-h-[110px] lg:min-h-[140px]", className)} {...props} />;
}

export function Select({
  className,
  selectClassName,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & { selectClassName?: string }) {
  return (
    <span className={cn("relative block min-w-0", className)}>
      <select className={cn(base, "cursor-pointer appearance-none truncate pe-10", selectClassName)} {...props}>
        {children}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground-faint"
      />
    </span>
  );
}

export function FieldLabel({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn("mb-1.5 block text-[13px] font-medium text-foreground-soft lg:text-[13px] lg:font-semibold", className)}
      {...props}
    />
  );
}
