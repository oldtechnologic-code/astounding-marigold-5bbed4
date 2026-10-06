import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

/** Architectural, hard-edge form controls shared by every existing form. */
const base = cn(
  "w-full min-w-0 max-w-full rounded-none border border-ash-border bg-white px-4 py-3 text-sm text-foreground",
  "placeholder:text-foreground-faint",
  "transition-colors duration-150 ease-out outline-none",
  "focus:border-red focus:ring-1 focus:ring-red",
  "disabled:cursor-not-allowed disabled:bg-marble-gray disabled:opacity-50"
);

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(base, className)} {...props} />;
}

export function Textarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(base, "min-h-[110px]", className)} {...props} />;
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
      className={cn("mb-2 block font-display text-[10px] font-bold uppercase tracking-[0.14em] text-foreground-soft", className)}
      {...props}
    />
  );
}
