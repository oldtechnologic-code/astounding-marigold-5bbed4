import { cn } from "@/lib/utils";

/**
 * SectionHeading — hiérarchie éditoriale : eyebrow (filet + petites capitales),
 * titre Manrope resserré, description discrète. Rouge réservé à l'eyebrow :
 * le segment extérieur du filet porte la signature (`--color-brand`, ou sa
 * variante nuit `--color-brand-night` sur fond d'encre), le segment proche
 * du texte reste en or champagne.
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
            tone === "dark" ? "text-gold" : "text-ink"
          )}
        >
          <span className="flex h-[2px] w-6 shrink-0 overflow-hidden rounded-full" aria-hidden="true">
            <span className={cn("h-full flex-1", tone === "dark" ? "bg-brand-night" : "bg-brand")} />
            <span className={cn("h-full w-[28%]", tone === "dark" ? "bg-gold-lift/70" : "bg-gold/80")} />
          </span>
          {eyebrow}
          {align === "center" && (
            <span className="flex h-[2px] w-6 shrink-0 overflow-hidden rounded-full" aria-hidden="true">
              <span className="h-full w-[28%] bg-gold/80" />
              <span className={cn("h-full flex-1", tone === "dark" ? "bg-brand-night" : "bg-brand")} />
            </span>
          )}
        </p>
      )}
      <h2
        className={cn(
          "arc-section-title",
          tone === "dark" ? "text-ivory" : "text-foreground"
        )}
      >
        {title}
      </h2>
      {description && (
        <p
          className={cn(
            "mt-3.5 text-[14.5px] leading-7",
            tone === "dark" ? "text-muted-on-dark" : "text-foreground-soft"
          )}
        >
          {description}
        </p>
      )}
    </div>
  );
}
