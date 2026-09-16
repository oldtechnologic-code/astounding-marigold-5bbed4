import { cn } from "@/lib/utils";

/**
 * SectionHeading — hiérarchie éditoriale : eyebrow (filet + petites capitales),
 * titre Manrope resserré, description discrète. Rouge réservé à l'eyebrow.
 */
export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "center",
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
    <div className={cn("max-w-2xl", align === "center" && "mx-auto text-center", className)}>
      {eyebrow && (
        <p
          className={cn(
            "mb-3 inline-flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.22em]",
            // Sur l'encre, le rouge de travail manque de contraste :
            // on utilise le rouge levé (5,7:1 sur #08080A).
            tone === "dark" ? "text-red-lift" : "text-red-deep"
          )}
        >
          <span className="h-px w-7 bg-red-true/60" aria-hidden="true" />
          {eyebrow}
          {align === "center" && <span className="h-px w-7 bg-red/60" aria-hidden="true" />}
        </p>
      )}
      <h2
        className={cn(
          "font-display text-[1.75rem] font-extrabold leading-[1.12] tracking-[-0.03em] text-balance sm:text-[2.1rem] lg:text-[2.5rem]",
          tone === "dark" ? "text-ivory" : "text-foreground"
        )}
      >
        {title}
      </h2>
      {description && (
        <p
          className={cn(
            "mt-4 text-[15px] leading-7",
            tone === "dark" ? "text-ivory/60" : "text-foreground-soft"
          )}
        >
          {description}
        </p>
      )}
    </div>
  );
}
