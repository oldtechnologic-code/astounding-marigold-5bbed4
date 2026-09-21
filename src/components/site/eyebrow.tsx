import { cn } from "@/lib/utils";

/**
 * Eyebrow — le repère qui précède chaque titre de section.
 *
 * Le filet bordeaux (signature de marque) se termine par un court
 * segment champagne : c'est le seul or de l'annotation, et il ne se
 * répète nulle part ailleurs dans le bloc. Sur fond d'encre, les deux
 * valeurs basculent vers leurs équivalents levés pour rester lisibles.
 */
export function Eyebrow({
  children,
  tone = "light",
  className,
}: {
  children: React.ReactNode;
  tone?: "light" | "dark";
  className?: string;
}) {
  return (
    <p
      className={cn(
        "arc-eyebrow flex items-center gap-2.5 text-[10.5px] font-semibold uppercase leading-4 tracking-[0.22em]",
        tone === "dark" ? "text-red-lift" : "text-red-deep",
        className,
      )}
    >
      <span className="flex h-[2px] w-6 shrink-0 overflow-hidden rounded-full" aria-hidden="true">
        <span className={cn("h-full flex-1", tone === "dark" ? "bg-red-lift" : "bg-red-true")} />
        <span className={cn("h-full w-[28%]", tone === "dark" ? "bg-gold-lift/70" : "bg-gold/80")} />
      </span>
      {children}
    </p>
  );
}
