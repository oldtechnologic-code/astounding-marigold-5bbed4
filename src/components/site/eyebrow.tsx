import { cn } from "@/lib/utils";

/**
 * Eyebrow — le repère qui précède chaque titre de section.
 *
 * Trait décoratif en deux segments, jamais plus : le segment gauche
 * porte le rouge de signature (`--color-brand`), le segment droit un
 * court liseré champagne (`--color-gold`) — c'est le seul or de
 * l'annotation, il ne se répète nulle part ailleurs dans le bloc. Sur
 * fond d'encre (`tone="dark"`, bannières de la page promo), les deux
 * valeurs basculent vers leurs équivalents levés (`--color-brand-night`,
 * `--color-gold-lift`) pour rester lisibles.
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
        "arc-eyebrow flex items-center gap-2.5 text-xs font-medium uppercase leading-4 tracking-[0.22em]",
        tone === "dark" ? "text-[var(--title-on-dark)]" : "text-[var(--title-on-light)]",
        className,
      )}
    >
      <span className="flex h-[2px] w-6 shrink-0 overflow-hidden rounded-full" aria-hidden="true">
        <span className={cn("h-full flex-1", tone === "dark" ? "bg-brand-night" : "bg-brand")} />
        <span className={cn("h-full w-[28%]", tone === "dark" ? "bg-gold-lift/70" : "bg-gold/80")} />
      </span>
      {children}
    </p>
  );
}
