import Link from "next/link";
import Image from "next/image";
import newLogo from "@public/ahmed-red-cars-logo-transparent.png";
import { OFFICIAL_BRAND_NAME, normalizeBrandName } from "@/lib/brand";
import { cn } from "@/lib/utils";

/**
 * BrandLockup — TRAITEMENT DE MARQUE UNIQUE.
 *
 * Le site n'expose qu'un seul lockup : le logo officiel COMPLET
 * (symbole + lettrage « Ahmed Red Cars »).
 *
 * Le fichier PNG porte simultanément du blanc (lettrage), du rouge
 * (le lettrage rouge + la voiture) et du noir (filets d'ombrage) : le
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
          src={newLogo}
          alt="Ahmed Red Cars — logo voiture rouge"
          priority={priority}
          loading={priority ? "eager" : "lazy"}
          quality={82}
          /* Largeurs RÉELLES d'affichage (cf. `.arc-lockup__mark--bare`
             et `.arc-lockup__mark`) : le navigateur choisit le bon
             candidat du srcSet au lieu de télécharger trop large.
             Le fichier lui-même est inchangé. */
          sizes="(max-width: 359px) 96px, (max-width: 639px) 105px, 120px"
        />
      </span>
    </Link>
  );
}
