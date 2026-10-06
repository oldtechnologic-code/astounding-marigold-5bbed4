import { cn } from "@/lib/utils";

/**
 * Editorial section heading: restrained annotation, engineered uppercase
 * display type, and no decorative card treatment.
 */
export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
  tone = "light",
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: "center" | "left";
  tone?: "light" | "dark";
  className?: string;
}) {
  return (
    <div className={cn("max-w-3xl", align === "center" && "mx-auto text-center", className)}>
      {eyebrow && (
        <p
          className={cn(
            "mb-4 inline-flex items-center gap-3 font-display text-[10px] font-bold uppercase tracking-[0.16em]",
            tone === "dark" ? "text-red-lift" : "text-red-deep"
          )}
        >
          <span className={cn("h-px w-8 shrink-0", tone === "dark" ? "bg-red-lift" : "bg-red")} aria-hidden="true" />
          {eyebrow}
        </p>
      )}
      <h2 className={cn("arc-section-title uppercase tracking-[0.023em]", tone === "dark" ? "text-white" : "text-carbon-deep")}>
        {title}
      </h2>
      {description && (
        <p className={cn("mt-4 max-w-xl text-[14px] leading-7", tone === "dark" ? "text-white/70" : "text-foreground-soft")}>
          {description}
        </p>
      )}
    </div>
  );
}
