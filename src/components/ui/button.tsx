import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const buttonVariants = cva(
  // Géométrie unique : 44 px de haut (défaut), rayon 8 px, texte 14 px/500,
  // transitions de 120 ms sur la couleur. Les états (survol, focus,
  // actif, désactivé) sont décrits UNE fois, ici. Hauteurs alignées
  // phase 3 : 44 / 40 / 48 px (défaut / sm / lg) ; 44 px minimum sur
  // mobile, quelle que soit la taille.
  // Press (phase 5 étape 3) : `active:scale-[0.98]` discret sur la base,
  // donc toutes les variantes/tailles — y compris `ghost`/`link`/
  // `destructive`, qui n'ont pas d'`active:bg`. `transform` est dans la
  // liste des transitions (120 ms, token) ; `box-shadow` en est exclu
  // à dessein : l'anneau `focus-visible:ring-2` (box-shadow en Tailwind
  // v4) apparaît alors instantanément, jamais retardé par une transition.
  // `scale` est aussi dans la liste : en Tailwind v4 `scale-*` utilise la
  // propriété CSS `scale` (distincte de `transform`), sinon le press
  // serait instantané au lieu d'être animé à 120 ms.
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-control text-sm font-medium transition-[background-color,border-color,color,transform,scale] duration-[var(--ck-dur-1)] ease-[var(--ck-ease)] active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45 disabled:cursor-not-allowed disabled:shadow-none [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:ring-2 focus-visible:ring-ring/45 focus-visible:ring-offset-2 focus-visible:ring-offset-surface-card aria-invalid:ring-2 aria-invalid:ring-danger/40 [&_svg]:stroke-[1.75]",
  {
    variants: {
      variant: {
        // ACTION PRINCIPALE — variante unique (phase 3 : `default` et
        // `cta`, qui triplaient le même aplat, sont supprimés — tous les
        // sites d'appel utilisent désormais `brand`). Aplat `brand-solid`
        // (thème clair ET sombre, blanc 8,97:1 / 6,30:1) ; le texte
        // utilise `text-on-brand` (phase 4, étape 1), alias de
        // `--ck-on-brand`, au lieu de `text-white` nu.
        brand:
          "bg-brand-solid text-on-brand shadow-hairline hover:bg-brand-solid-hover active:bg-brand-solid-active",
        // Action neutre forte — graphite (états des lieux, signatures).
        ink:
          "bg-ink text-white hover:bg-ink-muted active:bg-ink dark:bg-ink dark:text-surface-canvas dark:hover:bg-[color-mix(in_srgb,var(--ink)_88%,#000)]",
        // Destruction assumée — réservée aux confirmations définitives.
        // En sombre, `--danger` est une teinte claire (lisible SUR le
        // graphite) : le texte blanc y tombe à 1,9:1. On inverse donc la
        // paire — aplat sombre, texte danger clair.
        destructive:
          "bg-danger text-danger-foreground hover:bg-[color-mix(in_srgb,var(--danger)_88%,#000)] dark:bg-danger-soft dark:text-danger dark:hover:bg-[color-mix(in_srgb,var(--danger-soft)_80%,#fff)]",
        "destructive-outline":
          "border border-danger-border bg-danger-soft text-danger hover:bg-danger-soft/70",
        // ACTION SECONDAIRE — surface blanche, filet fort, encre pleine.
        // Phase 4, étape 13 — `dark:text-ink` retiré (piège 5) : `text-ink`
        // résout déjà vers la valeur sombre (`--ink` adapte clair/sombre),
        // et le `dark:` survivait à tailwind-merge face à une couleur de
        // texte explicite passée en className (ex. `text-success` sur
        // « Marquer payée ») puis gagnait à la cascade. Sans lui, la
        // couleur explicite l'emporte ; le défaut reste l'encre.
        outline:
          "border border-line-strong bg-surface-card text-ink shadow-hairline hover:bg-surface-card-hover hover:border-line-strong active:bg-surface-hover dark:border-line-strong dark:bg-surface-raised dark:hover:bg-surface-hover",
        secondary:
          "border border-line bg-surface-secondary text-ink hover:bg-surface-hover active:bg-surface-subtle dark:border-transparent dark:bg-surface-raised dark:hover:bg-surface-hover",
        // Action tertiaire — texte seulement.
        ghost:
          "text-text-subtitle hover:bg-surface-hover hover:text-text-title dark:text-muted-foreground dark:hover:bg-surface-hover dark:hover:text-ink",
        link:
          "text-brand-text underline-offset-4 hover:underline hover:text-brand-text-strong dark:text-brand",
      },
      size: {
        // Taille neutre : la variante décide de la géométrie.
        none: "",
        default: "h-11 px-4 has-[>svg]:px-3.5",
        sm: "h-10 max-sm:h-11 gap-1.5 rounded-control px-3 has-[>svg]:px-2.5 text-[13px]",
        lg: "h-12 rounded-control px-5 has-[>svg]:px-4",
        // Zone tactile ≥ 44 px, sur tous les écrans.
        icon: "size-11",
      },
    },
    defaultVariants: { variant: "brand", size: "default" },
  }
)

/* ÉTAT DE CHARGE (le seul qui manquait au système d'états : défaut,
   survol, focus-visible, actif, désactivé, erreur étaient couverts).
   `loading` :
   - coupe les interactions (`disabled`) sans prendre l'opacité 45 %
     de l'état désactivé — un bouton occupé n'est pas un bouton
     indisponible, il reste visuellement à pleine intensité ;
   - pose `aria-busy` pour les lecteurs d'écran ;
   - affiche un indicateur purement CSS (anneau `border-current`),
     placé dans le créneau de l'icône de tête (size-4) : aucune
     dépendance d'icône ajoutée — `icon-registry.ts` demeure le seul
     importeur de lucide-react, et l'indicateur hérite de la couleur
     de la variante (blanc sur aplat marqué, encre sur `outline`) ;
   - `cursor-progress` remplace `cursor-not-allowed` : l'action est
     en cours, pas refusée.
   Avec `asChild`, l'indicateur n'est pas injecté (le Slot exige un
   enfant unique) mais l'état occupé reste transmis. */
function Button({
  className,
  variant,
  size,
  asChild = false,
  loading = false,
  disabled,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
    loading?: boolean
  }) {
  const Comp = asChild ? Slot : "button"
  return (
    <Comp
      data-slot="button"
      data-size={size ?? "default"}
      aria-busy={loading || undefined}
      disabled={loading || disabled}
      className={cn(buttonVariants({ variant, size, className }), loading && "cursor-progress")}
      {...props}
    >
      {loading && !asChild ? (
        <span
          aria-hidden="true"
          data-slot="button-spinner"
          className="pointer-events-none inline-block size-4 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent"
        />
      ) : null}
      {props.children}
    </Comp>
  )
}

export { Button, buttonVariants }
