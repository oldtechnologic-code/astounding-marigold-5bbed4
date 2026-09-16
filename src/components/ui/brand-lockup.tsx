import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * BrandLockup — TRAITEMENT DE MARQUE UNIQUE.
 *
 * Le site n'expose qu'un seul lockup : le logo officiel COMPLET
 * (symbole ARC + lettrage « AHMED RED CARS »).
 *
 * Le fichier PNG porte simultanément du blanc (« AHMED »), du rouge
 * (« RED CARS » + le médaillon) et du noir (filets d'ombrage) : le
 * dessin exige donc un fond SOMBRE pour se lire entièrement. Deux
 * traitements et rien d'autre :
 *
 *   · `bare`   — posé directement sur l'encre (en-tête, pied de page).
 *   · `plaque` — sur une pastille d'encre, pour les rares fonds clairs
 *                (portail de signature).
 *
 * Aucune variante arbitraire, aucun recadrage, aucun étirement :
 * largeur et hauteur automatiques bornées par max-height / max-width
 * (voir `.arc-lockup__mark`) — le ratio intrinsèque du fichier est
 * toujours conservé.
 */
export function BrandLockup({
  href = "/",
  name = "AHMED-RED-CARS",
  className,
  labelAsText = true,
  variant = "plaque",
}: {
  href?: string;
  name?: string;
  className?: string;
  labelAsText?: boolean;
  variant?: "bare" | "plaque";
}) {
  return (
    <Link
      href={href}
      dir="ltr"
      className={cn("arc-lockup", className)}
      aria-label={labelAsText ? name : undefined}
    >
      <span
        className={cn(
          "arc-lockup__mark",
          variant === "plaque" && "arc-lockup__mark--plaque",
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/new-logo.png"
          alt="AHMED RED CAR — Location premium Maroc, logo voiture rouge"
          decoding="async"
        />
      </span>
    </Link>
  );
}
