import { cn } from "@/lib/utils";

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "center",
  tone = "dark",
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: "center" | "left";
  tone?: "dark" | "light";
  className?: string;
}) {
  return (
    <div className={cn("max-w-2xl", align === "center" && "mx-auto text-center", className)}>
      {eyebrow && (
        <p
          className={cn(
            "mb-3 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em]",
            tone === "light" ? "text-gold" : "text-[#b8a99a]"
          )}
        >
          <span className={cn("h-px w-6", tone === "light" ? "bg-gold" : "bg-[#b8a99a]")} />
          {eyebrow}
          {align === "center" && (
            <span className={cn("h-px w-6", tone === "light" ? "bg-gold" : "bg-[#b8a99a]")} />
          )}
        </p>
      )}
      <h2
        className={cn(
          "text-3xl font-bold text-balance sm:text-4xl md:text-[2.6rem] md:leading-[1.1]",
          tone === "light" ? "text-white" : "text-navy"
        )}
      >
        {title}
      </h2>
      {description && (
        <p
          className={cn(
            "mt-4 text-base leading-relaxed",
            tone === "light" ? "text-white/70" : "text-muted-foreground"
          )}
        >
          {description}
        </p>
      )}
    </div>
  );
}
