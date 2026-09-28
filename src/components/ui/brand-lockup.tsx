import Link from "next/link";
import Image from "next/image";
import brandLogo from "@public/ahmed-red-cars-logo-officiel.png";
import { OFFICIAL_BRAND_NAME, normalizeBrandName } from "@/lib/brand";
import { cn } from "@/lib/utils";

/**
 * BrandLockup — TRAITEMENT DE MARQUE UNIQUE.
 *
 * Le site n'expose qu'un seul lockup : le logo officiel COMPLET
 * (coupé rouge + mot-symbole « AHMED RED CARS »).
 *
 * Le fichier PNG 32 bits transparent (1888 × 965) porte le coupé rouge de
 * profil et le mot-symbole posé sous la voiture : « AHMED » et « CARS » en
 * Montserrat Light blanc argenté, « RED » en rouge de marque, puis la ligne
 * secondaire « LOCATION DE VOITURES ». Le lettrage clair et la carrosserie
 * rouge se lisent posés sur l'encre — le site ne montre le logo que sur des
 * surfaces sombres (voile d'en-tête, pastille noire, photographies). Deux
 * traitements :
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
          alt="Ahmed Red Cars — logo voiture rouge"
          priority={priority}
          loading={priority ? "eager" : "lazy"}
          quality={82}
          sizes="(max-width: 359px) 74px, (max-width: 639px) 84px, 94px"
        />
      </span>
    </Link>
  );
}
