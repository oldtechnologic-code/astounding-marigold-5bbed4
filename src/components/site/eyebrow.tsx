import { cn } from "@/lib/utils";

/**
 * Eyebrow — le repère qui précède chaque titre de section.
 *
 * Trait décoratif en deux segments, jamais plus : le segment gauche
 * porte le rouge de marque (`--color-brand`), le segment droit une
 * nuance allégée pour marquer la cadence.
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
        <span className={cn("h-full w-[28%]", tone === "dark" ? "bg-brand-text-on-dark/45" : "bg-brand-text-on-light/45")} />
      </span>
      {children}
    </p>
  );
}
