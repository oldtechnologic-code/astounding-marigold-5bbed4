import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * <Logo /> — point d'entrée UNIQUE du logo.
 *
 * Le composant ne connaît aucun chemin : il lit la table LOGO_FILES
 * (variant + compact → fichier). Ajouter une version = ajouter UNE ligne
 * ci-dessous, sans toucher au composant ni à ses appelants.
 *
 *   variant "dark"  : logo pour fonds SOMBRES (lettrage blanc) — le seul
 *                     fichier existant aujourd'hui.
 *   variant "light" : logo pour fonds CLAIRS — à venir.
 *   compact         : version réduite (icône/coupé seul) — à venir.
 */
type LogoVariant = "dark" | "light";

type LogoFile = { src: string; width: number; height: number };

/** Dimensions RÉELLES du PNG (2046 × 566, ratio ≈ 3,615:1) : pas de saut de mise en page. */
const DARK_FULL: LogoFile = { src: "/logo/logo-dark.png", width: 2046, height: 566 };

const LOGO_FILES: Record<LogoVariant, { full: LogoFile; compact: LogoFile }> = {
  dark: {
    full: DARK_FULL,
    // TODO logo-compact : { src: "/logo/logo-compact.png", width: …, height: … }
    compact: DARK_FULL,
  },
  light: {
    // TODO logo-light : { src: "/logo/logo-light.png", width: …, height: … }
    // En attendant, la version sombre est utilisée (voir `onLight`).
    full: DARK_FULL,
    // TODO logo-light compact : { src: "/logo/logo-light-compact.png", … }
    compact: DARK_FULL,
  },
};

export function Logo({
  variant = "dark",
  compact = false,
  onLight = false,
  priority = false,
  alt = "Ahmed Red Cars — logo voiture rouge",
  sizes,
  className,
  pillClassName,
}: {
  variant?: LogoVariant;
  compact?: boolean;
  /** Le logo « dark » est posé sur un fond CLAIR : il est alors placé sur une
   *  pastille sombre arrondie, en attendant le fichier `logo-light`. */
  onLight?: boolean;
  /** true pour un logo au-dessus de la ligne de flottaison (en-tête). */
  priority?: boolean;
  alt?: string;
  sizes?: string;
  className?: string;
  pillClassName?: string;
}) {
  const file = LOGO_FILES[variant][compact ? "compact" : "full"];
  // Pastille seulement tant que la version claire n'existe pas.
  const needsPill = onLight && file === DARK_FULL;

  const image = (
    <Image
      src={file.src}
      width={file.width}
      height={file.height}
      alt={alt}
      priority={priority}
      loading={priority ? "eager" : "lazy"}
      quality={82}
      sizes={sizes}
      className={cn("block h-auto w-auto", className)}
    />
  );

  if (!needsPill) return image;
  // Logique `padding-inline` : identique en LTR et en RTL.
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-xl bg-black px-3 py-1.5 leading-none shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]",
        pillClassName,
      )}
    >
      {image}
    </span>
  );
}
