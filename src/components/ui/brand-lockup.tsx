import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * BrandLockup — TRAITEMENT DE MARQUE UNIQUE.
 *
 * Le site n'expose qu'un seul lockup : le logo officiel COMPLET
 * (symbole ARC + lettrage « AHMED RED CARS »), posé sur une plaque
 * d'encre arrondie (#000) dans les emplacements compacts de marque.
 * Le PNG reste transparent et le lettrage du fichier porte seul
 * l'identification visuelle : le nom n'est jamais répété à côté.
 *
 * Aucune variante arbitraire, aucun recadrage, aucun étirement :
 * largeur et hauteur automatiques bornées par max-height /
 * max-width (voir `.arc-lockup__mark`), le ratio intrinsèque du
 * fichier est toujours conservé ; la plaque est centrée sur l'axe
 * médian de la barre par le flexbox de l'en-tête.
 */
export function BrandLockup({
  href = "/",
  name = "AHMED-RED-CARS",
  className,
  labelAsText = true,
}: {
  href?: string;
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
        <img src="/new-logo.png" alt="" decoding="async" />
      </span>
    </Link>
  );
}
