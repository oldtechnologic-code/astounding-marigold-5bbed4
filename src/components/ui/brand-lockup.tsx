import Link from "next/link";
import Image from "next/image";
import brandLogo from "@public/lastfast-clean.png";
import { OFFICIAL_BRAND_NAME, normalizeBrandName } from "@/lib/brand";
import { cn } from "@/lib/utils";

/**
 * BrandLockup — TRAITEMENT DE MARQUE UNIQUE.
 *
 * Le site n'expose qu'un seul lockup : le logo officiel COMPLET
 * (symbole + lettrage « Ahmed Red Cars »).
 *
 * Le fichier PNG 32 bits transparent (1774 × 887, coupé rouge de profil
 * frappé du monogramme « RC ») porte la carrosserie rouge et le lettrage
 * de marque CHROMÉ.
 *
 * ⚠ FICHIER : `lastfast-clean.png` — c'est `lastfast.png` DONT ON A
 * SEULEMENT EFFACÉ la baseline secondaire « PREMIUM AUTOMOTIVE
 * EXPERIENCE » (lignes 779 → 886 du fichier source). Rien d'autre n'a
 * bougé : toile identique (1774 × 887), donc MÊME dessin, MÊMES
 * couleurs, MÊMES proportions, MÊME taille et MÊME position à l'écran
 * que l'ancien fichier — les pixels au-dessus de la ligne 779 sont
 * strictement identiques (diff binaire = 0). Motif : à 44–55 px de
 * haut sur téléphone, cette baseline ne mesurait plus que ~2 px et ne
 * se lisait plus — elle n'ajoutait qu'une bavure grise sous le
 * lettrage. `lastfast.png` reste dans `public/` pour référence.
 *
 * Le lettrage est lisible posé sur
 * l'encre — le site ne montre le logo que sur des surfaces sombres
 * (voile d'en-tête, pastille noire, photographies). Deux traitements :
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
          sizes="(max-width: 359px) 104px, (max-width: 639px) 116px, 130px"
        />
      </span>
    </Link>
  );
}
