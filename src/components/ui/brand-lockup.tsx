import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * BrandLockup — TRAITEMENT DE MARQUE UNIQUE.
 *
 * Le site n'expose qu'un seul lockup : le logo officiel (symbole ARC +
 * lettrage) posé à fond transparent directement sur l'en-tête, suivi du
 * wordmark typographique. Aucune variante arbitraire, aucun recadrage,
 * aucun étirement : la hauteur est imposée par `.arc-lockup__mark`, la
 * largeur suit le ratio intrinsèque du fichier. Le conteneur ne peint
 * rien (ni fond, ni bordure, ni ombre) — le PNG porte son propre alpha.
 *
 * `tone` ne change que l'encre du wordmark (fond clair / fond sombre)
 * afin que le nom reste lisible — jamais la structure du lockup.
 */
export function BrandLockup({
  href = "/",
  tone = "ink",
  name = "AHMED-RED-CARS",
  className,
  labelAsText = true,
}: {
  href?: string;
  tone?: "ink" | "ivory";
  name?: string;
  className?: string;
  labelAsText?: boolean;
}) {
  return (
    <Link
      href={href}
      dir="ltr"
      className={cn("arc-lockup", className)}
      aria-label={labelAsText ? name : undefined}
    >
      <span className="arc-lockup__mark">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/arc-logo.png" alt="" decoding="async" />
      </span>
      <span
        className={cn("arc-wordmark", tone === "ivory" ? "arc-wordmark--ivory" : "arc-wordmark--ink")}
        aria-hidden="true"
      >
        <span className="arc-wordmark__word arc-wordmark__word--ahmed">AHMED</span>
        <span className="arc-wordmark__word arc-wordmark__word--red">RED</span>
        <span className="arc-wordmark__word arc-wordmark__word--cars">CARS</span>
      </span>
    </Link>
  );
}
