"use client";

import Link from "next/link";
import Image from "next/image";
import { useI18n } from "@/components/site/i18n-provider";
import brandLogo from "@public/brand/logo-ahmed-red-cars-CA0215-framed.png";
import { OFFICIAL_BRAND_NAME, normalizeBrandName } from "@/lib/brand";
import { cn } from "@/lib/utils";

/**
 * BrandLockup — TRAITEMENT DE MARQUE UNIQUE.
 *
 * Le site n'expose qu'un seul lockup : le logo officiel COMPLET
 * (coupé rouge + mot-symbole « AHMED RED CARS »).
 *
 * La copie PNG transparente CA0215, recadrée sans rééchantillonnage,
 * porte la silhouette rouge de la voiture et le mot-symbole posé dessous :
 * « Ahmed » et « Cars » en lettres blanches détourées, « Red » en rouge de
 * marque. La
 * carrosserie rouge et le lettrage clair se lisent posés sur l'encre — le
 * site ne montre le logo que sur des surfaces sombres (voile d'en-tête,
 * pastille noire, photographies). Deux traitements :
 *
 *   · `bare`   — posé directement sur l'encre (en-tête, pied de page).
 *   · `plaque` — sur une pastille d'encre, pour les fonds clairs
 *                (portail de signature, pied de page).
 *
 * Aucune variante arbitraire, aucun recadrage, aucun étirement :
 * largeur et hauteur automatiques bornées par max-height / max-width
 * (voir `.arc-lockup__mark`) — le ratio intrinsèque du fichier est
 * toujours conservé.
 */
export function BrandLockup({
  href = "/",
  name = OFFICIAL_BRAND_NAME,
  className,
  labelAsText = true,
  variant = "plaque",
  priority = true,
}: {
  href?: string;
  name?: string;
  className?: string;
  labelAsText?: boolean;
  variant?: "bare" | "plaque";
  /** Logo au-dessus de la ligne de flottaison (navbar) : true.
   *  Logo sous la ligne de flottaison (footer) : false → lazy. */
  priority?: boolean;
}) {
  const { t } = useI18n();
  const accessibleName = normalizeBrandName(name);

  return (
    <Link
      href={href}
      dir="ltr"
      className={cn("arc-lockup", className)}
      aria-label={labelAsText ? accessibleName : undefined}
    >
      <span
        className={cn(
          "arc-lockup__mark",
          variant === "plaque" && "arc-lockup__mark--plaque",
          variant === "bare" && "arc-lockup__mark--bare",
        )}
      >
        <Image
          src={brandLogo}
          width={1157}
          height={286}
          style={{ aspectRatio: "1157 / 286", objectFit: "contain" }}
          alt={t.a11y.logoAlt}
          priority={priority}
          loading={priority ? "eager" : "lazy"}
          quality={82}
          sizes="(max-width: 359px) 120px, (max-width: 639px) 130px, 150px"
        />
      </span>
    </Link>
  );
}
