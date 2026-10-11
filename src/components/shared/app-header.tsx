"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { AppIcon } from "@/components/shared/app-icon";
import { TypeIcon, type InformationType } from "@/components/shared/semantic-colors";
import { useIsPreloadingNavigation } from "@/components/shared/navigation-readiness";

/* ============================================================
   <AppHeader /> — EN-TÊTE UNIQUE DE L'APPLICATION
   (ex-PageHeaderBanner, évolué en place — aucun second composant)
   ------------------------------------------------------------

   La barre mobile du haut (menu · recherche · cloche · avatar) est portée
   par `AppHeaderMobileBar`, montée une seule fois par la coque au début du
   scrollport (`main`). `AppHeader` rend le bloc titre de chaque vue.

   MOBILE (< lg) — finition Linear / Stripe / Mercury, EN-TÊTE BLANC
   net détaché du canevas (règle DS « clair net ») :
     (a) barre du haut : sticky top-0 z-30, h-14, surface opaque
         `bg-th-surface` (sans backdrop blur sur mobile) — sans bordure au repos,
         `border-b border-th-line` une fois le grand titre sorti. Boutons
         44 px `rounded-full`, icônes #0F172A.
         Le titre de page y apparaît en fondu (150 ms, opacity) quand le
         grand titre sort de l'écran — pattern « large title » iOS, détecté
         par une sentinelle + un IntersectionObserver (JAMAIS d'écouteur
         scroll). Les contrôles (recherche · cloche · avatar) et
         l'ouverture du tiroir sont fournis par la coque via
         AppHeaderChromeProvider — les mêmes instances/handlers qu'avant.
     (b) bloc titre : posé sur la SURFACE blanche `bg-th-surface`,
         refermé par `border-b border-th-line` (la barre et le bloc
         forment un seul en-tête net, détaché du canevas) —
         titre 28 px `tracking-tight` #0F172A, sous-titre 15 px
         #475569 `line-clamp-1`, conteneur `px-4 pt-1 pb-4`. Les actions
         existantes restent dans une rangée sous le sous-titre, en pilules
         `h-10 rounded-full bg-th-surface border border-th-line`. Hero
         (Tableau de bord) : eyebrow (date) #64748B, salutation 28 px,
         résumé #64748B, puis UNE carte revenu marine (#0B1F4D) —
         `mx-4 mt-4 rounded-3xl p-5` + halo radial sans blur.
   Le <header> porteur du bloc titre est en `display: contents` : il ne
   crée pas de boîte supplémentaire dans la feuille qui défile.

   DESKTOP (≥ lg) — INCHANGÉ : la Navbar reste une barre séparée
   (page.tsx). AppHeader rend ici la bannière de page — même largeur que
   les cartes dessous, rounded-2xl, dégradé diagonal sur la palette
   adouie (#0B1F4D → #14307F), UN seul halo décoratif (pas de blur sur
   mobile), texte toujours blanc ou blanc translucide ≥ 75 %.

   VARIANTES
     - variant="page" (défaut) : pages internes — titre + sous-titre,
       actions en pilules blanches sous le sous-titre (mobile) / rangée
       droite de la bannière (desktop).
     - variant="hero" : Tableau de bord — eyebrow (date), salutation,
       résumé, puis la carte « Revenus du mois » : carte marine pleine
       largeur sur mobile, panneau verre à droite sur desktop.

   CONTRASTE — le texte est lisible sur les deux fonds : #0F172A / #475569
   sur le fond clair (mobile), blanc ≥ 75 % sur le marine (desktop et
   carte revenu). Le blanc sur marine passe par `!text-white` : des règles
   NON-layerées en fin de globals.css (« [data-slot="card-title"], h1…
   { color: #0F172A } » et « .font-extrabold, .h-data-1… { color: #0F172A } »)
   priment sur les utilitaires Tailwind layerés. Neutralisation LOCALE au
   composant (et non en modifiant la règle globale).
   ============================================================ */

/* ------------------------------------------------------------
   TOKENS — source unique des couleurs de l'en-tête (mobile).
   Règle DS « clair net » : barre ET bloc titre posés sur la SURFACE
   blanche (bg-th-surface) avec un filet bas --th-line — plus jamais la
   barre de la couleur du canevas. text #0F172A · muted #475569 ·
   brand #2563EB · navy #0B1F4D (bannière desktop, inchangée).
   ------------------------------------------------------------ */
const HEADER_TOKENS = {
  /** Barre du haut : surface opaque sur mobile, verre conservé au desktop. */
  barBg: "bg-th-surface lg:bg-th-surface/80 lg:backdrop-blur-md dark:lg:bg-surface-sheet/80",
  /** Bordure de la barre : transparente au repos (toujours posée, donc
      aucun décalage à l'apparition du filet), #E5EAF2 une fois défilée. */
  barBorderRest: "border-transparent",
  barBorderScrolled: "border-th-line dark:border-th-line",
  /** Boutons de la barre : 44 px, icônes #0F172A. Le plafond en pixels
      (max-h/max-w 44 px, mobile uniquement) garde la barre tenant sur
      320 px quand la taille de police système est agrandie (les rem
      grossissent, pas l'icône) — rendu identique au repos (100 %). */
  barButton:
    "flex h-11 w-11 max-lg:max-h-[44px] max-lg:max-w-[44px] shrink-0 items-center justify-center rounded-full",
  /** Titre en fondu dans la barre (mobile uniquement — la barre est lg:hidden). */
  barTitle: "text-th-ink dark:text-th-ink",
  /** Grand titre du bloc (mobile : fond clair · desktop : bannière marine). */
  fgTitle: "text-th-ink max-lg:dark:!text-th-ink lg:!text-white",
  /** Sous-titre, résumé, eyebrow — #64748B sur fond clair. */
  fgMuted: "text-th-muted dark:text-th-muted lg:!text-white/80",
  /** Libellé discret (eyebrow hero) — blanc/75 sur la bannière desktop. */
  fgFaint: "text-th-muted dark:text-th-muted lg:!text-white/75",
  /** Plein bord mobile : annule le p-3 horizontal de la zone de contenu. */
  bleed: "-mx-3 lg:mx-0",
  /** Arrondis : bannière 16 px (desktop). Sur mobile la barre + le bloc
      titre forment UNE surface blanche pleine largeur (sans rayon),
      refermée par le filet bas --th-line. */
  radius: "lg:rounded-2xl",
  /** Dégradé vertical adouci de la bannière — DESKTOP UNIQUEMENT
      (sur mobile le bloc titre est transparent : plus de bloc bleu). */
  gradientDown: "lg:bg-gradient-to-b lg:from-brand-navy lg:to-[#14307F]",
  /** Même palette, en diagonal, pour la bannière desktop. */
  gradientDiagonal:
    "lg:bg-gradient-to-br lg:from-brand-navy lg:to-[#14307F]",
  /**
   * Lueur radiale du bandeau desktop — calque dédié `hidden lg:block`
   * (aucun halo sur mobile : le bloc y est transparent). Sans blur.
   */
  glowStyle: {
    backgroundImage:
      "radial-gradient(circle at 85% 0%, rgba(59,130,246,0.16), transparent 55%)",
  } as React.CSSProperties,
  /**
   * Halo de la carte revenu (hero, mobile) — `background-image` dédiée,
   * sans blur : rgba(59,130,246,0.18) en haut à droite, fondu à 55 %.
   */
  cardGlowStyle: {
    backgroundImage:
      "radial-gradient(circle at 85% 0%, rgba(59,130,246,0.18), transparent 55%)",
  } as React.CSSProperties,
} as const;

/**
 * Bouton de la barre du haut (mobile) — grappe partagée par tous les
 * contrôles de la barre : menu (AppHeader), recherche (page.tsx), cloche
 * (NotificationsMenu), avatar (UserMenu). 44 px rond, icône #0F172A,
 * actif slate-200/60. Exportée pour que la coque et les menus gardent
 * exactement les mêmes états (un seul endroit).
 */
export const HEADER_BAR_CONTROL =
  "text-th-ink transition-colors hover:bg-th-ink/5 active:bg-th-line/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-th-brand-text max-lg:dark:text-th-ink dark:lg:text-foreground dark:hover:bg-th-surface/5 max-lg:max-h-[44px] max-lg:max-w-[44px]";

/* ------------------------------------------------------------
   Chrome — la coque (page.tsx) fournit la barre mobile : mêmes
   composants et mêmes handlers qu'avant (tiroir, recherche, cloche,
   menu avatar). Sans fournisseur (page /demo), pas de barre.
   ------------------------------------------------------------ */
type AppHeaderChrome = {
  /** Titre affiché en fondu dans la barre quand le grand titre sort. */
  title: string;
  /** Ouverture du tiroir latéral (handler existant). */
  onMenu?: () => void;
  /** Contrôles de droite : recherche · cloche · avatar (44 px). */
  controls?: React.ReactNode;
  /** Champ de recherche mobile plein-bar (rendu au-dessus de la barre). */
  overlay?: React.ReactNode;
};

type AppHeaderChromeContextValue = AppHeaderChrome & {
  titleScrolledAway: boolean;
  setTitleScrolledAway: React.Dispatch<React.SetStateAction<boolean>>;
};

const AppHeaderChromeContext = React.createContext<AppHeaderChromeContextValue | null>(
  null,
);

export function AppHeaderChromeProvider({
  value,
  children,
}: {
  value: AppHeaderChrome;
  children: React.ReactNode;
}) {
  const [titleScrolledAway, setTitleScrolledAway] = React.useState(false);
  const contextValue = React.useMemo(
    () => ({ ...value, titleScrolledAway, setTitleScrolledAway }),
    [value, titleScrolledAway],
  );

  return (
    <AppHeaderChromeContext.Provider value={contextValue}>
      {children}
    </AppHeaderChromeContext.Provider>
  );
}

/**
 * Barre mobile persistante : elle est montée une seule fois par la coque,
 * hors des vues qui changent à la navigation. Les pages ne rendent plus que
 * leur bloc titre et pilotent l'état du titre compact via la sentinelle.
 */
export function AppHeaderMobileBar() {
  const { t } = useI18n();
  const chrome = React.useContext(AppHeaderChromeContext);

  if (!chrome) return null;

  return (
    <div
      className={cn(
        "sticky top-0 z-30 -mx-3 pt-[env(safe-area-inset-top,0px)] lg:hidden",
        HEADER_TOKENS.barBg,
      )}
    >
      <div
        className={cn(
          "flex h-14 items-center gap-1 border-b px-2",
          chrome.titleScrolledAway
            ? HEADER_TOKENS.barBorderScrolled
            : HEADER_TOKENS.barBorderRest,
        )}
      >
        <button
          type="button"
          onClick={chrome.onMenu}
          aria-label={t("nav.more")}
          className={cn(HEADER_TOKENS.barButton, HEADER_BAR_CONTROL)}
        >
          <AppIcon name="menu" size="md" />
        </button>

        <p
          aria-hidden={!chrome.titleScrolledAway}
          className={cn(
            "min-w-0 flex-1 truncate text-[15px] font-semibold tracking-tight",
            HEADER_TOKENS.barTitle,
            "transition-opacity duration-150 motion-reduce:transition-none",
            chrome.titleScrolledAway ? "opacity-100" : "opacity-0",
          )}
        >
          {chrome.title}
        </p>

        <div className="flex shrink-0 items-center gap-1">
          {chrome.controls}
        </div>
      </div>

      {chrome.overlay}
    </div>
  );
}

export function AppHeader({
  title,
  subtitle,
  eyebrow,
  actions,
  mobileActions,
  highlight,
  typeIcon,
  variant = "page",
  loading = false,
  className,
  subtitleClassName,
}: {
  /** Titre de la page (h1 unique — jamais doublé par la barre). */
  title: React.ReactNode;
  /** Type d'information de l'en-tête mobile (absent sur le Dashboard). */
  typeIcon?: InformationType;
  /** Sous-titre / contexte sous le titre. */
  subtitle?: React.ReactNode;
  /** Petite ligne au-dessus du titre (variante hero : date du jour). */
  eyebrow?: React.ReactNode;
  /** Actions existantes de la page — rangée droite de la bannière desktop. */
  actions?: React.ReactNode;
  /** Actions visibles sur mobile — pilules blanches sous le sous-titre. */
  mobileActions?: React.ReactNode;
  /** Bloc de données du hero (revenu du mois) : carte marine sur mobile,
      panneau verre à droite sur desktop. */
  highlight?: React.ReactNode;
  /** page (défaut) : pages internes · hero : Tableau de bord. */
  variant?: "page" | "hero";
  /** Pendant le chargement : squelettes réservés (zéro décalage). */
  loading?: boolean;
  className?: string;
  /** Surcharge du sous-titre mobile (ex. `line-clamp-2`) — défaut : 1 ligne. */
  subtitleClassName?: string;
}) {
  const chrome = React.useContext(AppHeaderChromeContext);
  const setTitleScrolledAway = chrome?.setTitleScrolledAway;
  const isPreloadingNavigation = useIsPreloadingNavigation();
  const hero = variant === "hero";

  /* Pattern « large title » : la sentinelle est posée au bord inférieur
     du bloc titre ; sortie du haut du scrollport (`main`) => le grand
     titre n'est plus visible => fondu du titre dans la barre + filet.
     IntersectionObserver sur l'ancêtre scrollable — aucun écouteur scroll. */
  const sentinelRef = React.useRef<HTMLDivElement | null>(null);
  React.useEffect(() => {
    // Une vue préchargée est invisible : elle ne doit pas piloter le titre
    // de la barre qui affiche encore la vue courante.
    if (isPreloadingNavigation) return;
    /* Chaque nouveau bloc titre remet la barre persistante à son état repos. */
    setTitleScrolledAway?.(false);
    const el = sentinelRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const root = (el.closest("main") as HTMLElement | null) ?? null;
    const io = new IntersectionObserver(
      (entries) => setTitleScrolledAway?.(!entries[0]?.isIntersecting),
      { root, rootMargin: "0px", threshold: 0 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [isPreloadingNavigation, setTitleScrolledAway]);

  return (
    /* display: contents — le <header> reste le parent sémantique unique de
       (a) et (b), mais ne crée pas de boîte : la barre sticky n'est plus
       bornée par la hauteur du bloc titre et tient pendant toute la page. */
    <header className="contents">
      {/* La barre mobile persistante est rendue par la coque (`AppHeaderMobileBar`).
          Cette vue ne contient plus que son bloc titre, afin qu'un changement
          d'onglet ne démonte jamais le chrome visible. */}

      {/* ========== (b) Bloc titre ==========
          MOBILE — posé sur la SURFACE blanche (bg-th-surface) et refermé
          par un filet bas --th-line : la barre et le bloc titre forment
          un seul en-tête net, détaché du canevas. DESKTOP — inchangé :
          bannière dégradée, texte blanc, halo décoratif.
          Ordre des calques (peinture identique à l'ancienne bannière) :
          lueur radiale (desktop) < contenu (relative) < halo flou (desktop). */}
      <div
        className={cn(
          "relative overflow-hidden border-b border-th-line bg-th-surface lg:border-transparent lg:dark:border-transparent lg:dark:bg-transparent",
          HEADER_TOKENS.bleed,
          HEADER_TOKENS.radius,
          HEADER_TOKENS.gradientDown,
          HEADER_TOKENS.gradientDiagonal,
          hero
            ? "pb-4 lg:grid lg:grid-cols-[1fr_auto] lg:items-center lg:gap-8 lg:p-8"
            : "flex flex-col px-4 pt-1 pb-4 lg:min-h-[112px] lg:flex-row lg:items-center lg:justify-between lg:gap-6 lg:px-8 lg:py-6",
          className,
        )}
      >
        {/* Lueur radiale du bandeau — desktop uniquement (sans blur). */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 hidden lg:block"
          style={HEADER_TOKENS.glowStyle}
        />

        {/* — Colonne texte — (relative : au-dessus de la lueur desktop) */}
        <div className={cn("relative min-w-0", hero && "px-4 pt-1 lg:p-0")}>
          {hero && (eyebrow || loading) ? (
            <p
              className={cn(
                "text-xs font-semibold uppercase tracking-wide",
                HEADER_TOKENS.fgFaint,
              )}
            >
              {eyebrow}
            </p>
          ) : null}

          {typeIcon && !hero ? (
            <div className="flex min-w-0 items-center gap-3">
              <TypeIcon type={typeIcon} size={36} className="lg:hidden" />
              <h1
                className={cn(
                  "min-w-0 font-bold tracking-tight",
                  HEADER_TOKENS.fgTitle,
                  "text-[28px] leading-9 lg:text-2xl lg:leading-7",
                )}
              >
                {title}
              </h1>
            </div>
          ) : (
            <h1
              className={cn(
                "font-bold tracking-tight",
                HEADER_TOKENS.fgTitle,
                /* Mobile : 28 px. Desktop : bannière 24/28, hero 26 px (inchangé). */
                hero
                  ? "mt-0.5 text-[28px] leading-8 lg:mt-0 lg:text-[26px]"
                  : "text-[28px] leading-9 lg:text-2xl lg:leading-7",
              )}
            >
              {title}
            </h1>
          )}

          {hero ? (
            /* Résumé : réserve exactement deux lignes AVANT/APRÈS chargement
               (zéro décalage) ; le squelette est posé dans ce réservoir. */
            <div className="mt-1 min-h-10 lg:mt-1">
              {loading ? (
                <div className="h-4 w-3/4 max-w-56 animate-pulse rounded bg-th-line-strong lg:bg-th-surface/10 motion-reduce:animate-none" />
              ) : (
                subtitle && (
                  <div
                    className={cn(
                      "line-clamp-2 text-[15px] leading-5 dark:text-sm lg:text-sm",
                      HEADER_TOKENS.fgMuted,
                    )}
                  >
                    {subtitle}
                  </div>
                )
              )}
            </div>
          ) : (
            subtitle && (
              <div
                className={cn(
                  // Lisibilité (clair) : sous-titre 15 px. Le sombre garde 14 px.
                  "mt-1 line-clamp-1 text-[15px] dark:text-sm lg:max-w-xl lg:text-sm lg:line-clamp-none",
                  HEADER_TOKENS.fgMuted,
                  subtitleClassName,
                )}
              >
                {subtitle}
              </div>
            )
          )}

          {/* Actions visibles sur mobile — pilules blanches sous le sous-titre.
              Les boutons existants des vues sont gardés (mêmes handlers) ;
              la rangée les présente en pilules `h-10 rounded-full bg-th-surface
              border border-th-line`. Les `!` neutralisent la règle non
              layerée de globals.css qui force le bleu des boutons marque. */}
          {mobileActions ? (
            <div
              className={cn(
                "mt-3 flex flex-wrap gap-2",
                "[&_button]:h-10 [&_button]:w-auto [&_button]:flex-none [&_button]:rounded-full [&_button]:border [&_button]:border-th-line [&_button]:!bg-th-surface [&_button]:!text-th-ink [&_button]:hover:!bg-th-app [&_button]:active:!bg-th-line/60",
                "dark:[&_button]:!bg-th-surface dark:[&_button]:!border-th-line dark:[&_button]:!text-th-ink dark:[&_button]:hover:!bg-th-hover",
              )}
            >
              {mobileActions}
            </div>
          ) : null}

          {/* Actions du hero — desktop uniquement (sous le résumé). */}
          {hero && actions ? (
            <div className="mt-4 hidden flex-wrap items-center gap-2 lg:flex">
              {actions}
            </div>
          ) : null}
        </div>

        {/* — Revenu du mois (hero) : carte marine mobile / panneau verre desktop —
            Mobile : UNE carte `mx-4 mt-4 rounded-3xl bg-brand-navy p-5`,
            halo radial sans blur en calque dédié (desktop : `lg:hidden`).
            Pas de mini-courbe des 30 derniers jours : aucune donnée
            journalière n'existe dans /api/dashboard — la courbe n'est
            ajoutée que si la donnée existe déjà. */}
        {hero && (highlight || loading) ? (
          <div
            className={cn(
              "relative mx-4 mt-4 max-lg:overflow-hidden rounded-3xl bg-brand-navy p-5 dark:bg-[#0E2158] dark:bg-gradient-to-br dark:from-[#16337A] dark:to-[#0E2158] max-lg:dark:border max-lg:dark:border-white/10",
              "lg:mx-0 lg:mt-0 lg:min-w-[280px] lg:rounded-2xl lg:border lg:border-white/15 lg:bg-th-surface/10 lg:p-5",
            )}
          >
            {/* Halo radial (mobile seul, sans blur) — derrière le contenu. */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 lg:hidden"
              style={HEADER_TOKENS.cardGlowStyle}
            />
            <div className="relative">
              {loading ? (
                <div>
                  <div className="h-5 w-28 animate-pulse rounded bg-th-surface/10 motion-reduce:animate-none" />
                  <div className="mt-1 h-9 w-44 animate-pulse rounded bg-th-surface/10 motion-reduce:animate-none lg:h-[34px]" />
                  <div className="mt-1.5 h-5 w-36 animate-pulse rounded bg-th-surface/10 motion-reduce:animate-none" />
                </div>
              ) : (
                highlight
              )}
            </div>
          </div>
        ) : null}

        {/* — Actions desktop (pages internes) : rangée droite — */}
        {!hero && actions ? (
          <div className="relative flex shrink-0 flex-wrap items-center gap-2">
            {actions}
          </div>
        ) : null}

        {/* Halo décoratif flou — desktop uniquement (au-dessus du contenu,
            comme avant). */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-0 hidden h-64 w-64 rounded-full bg-th-surface/10 blur-3xl lg:block"
        />

        {/* Sentinelle « large title » — bord inférieur du bloc titre. */}
        <div
          ref={sentinelRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-px"
        />
      </div>
    </header>
  );
}

/* ------------------------------------------------------------
   <AppHeaderStat /> — donnée financière du hero (label + montant +
   variation), rendue dans la carte marine (mobile) et le panneau verre
   (desktop). Mêmes styles de texte sur mobile et desktop ; chiffres
   toujours tabulaires, une seule police (celle de l'app).
   ------------------------------------------------------------ */
export function AppHeaderStat({
  label,
  amount,
  delta,
  up,
  caption,
}: {
  /** Libellé (capitales, blanc/70 sur la carte marine). */
  label: React.ReactNode;
  /** Montant principal — 36 px mobile, 34 px desktop, extrabold, tabulaire. */
  amount: React.ReactNode;
  /** Variation (ex. « 12 % ») — badge pilule. */
  delta?: React.ReactNode;
  /** Sens de la variation : positive (émeraude) ou négative (neutre). */
  up?: boolean;
  /** Légende à droite du badge (ex. « vs mois dernier »). */
  caption?: React.ReactNode;
}) {
  return (
    <div>
      <p
        className={cn(
          "text-xs uppercase tracking-wider text-white/70",
          "lg:font-semibold lg:!text-white/75",
        )}
      >
        {label}
      </p>
      <p className="mt-1 text-4xl font-extrabold leading-none tabular-nums !text-white lg:text-[34px]">
        {amount}
      </p>
      {delta !== undefined || caption ? (
        <p
          className={cn(
            "mt-1.5 flex items-center gap-2 text-xs text-white/70",
            "lg:!text-white/75",
          )}
        >
          {delta !== undefined ? (
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums",
                up
                  ? "bg-emerald-400/15 !text-emerald-300 ring-1 ring-emerald-300/30 dark:bg-th-success-soft dark:!text-th-success"
                  : "bg-th-surface/10 !text-white/85 ring-1 ring-white/20",
              )}
            >
              <AppIcon name={up ? "arrow-up-right" : "arrow-down-right"} size="sm" />
              {delta}
            </span>
          ) : null}
          {caption}
        </p>
      ) : null}
    </div>
  );
}

/* ============================================================
   PageHeaderBanner — ANCIENNE BANNIÈRE, conservée le temps de la
   migration progressive (phase 2 : Réservations, Calendrier, Clients,
   Factures, Maintenance…). Seul correctif appliqué : `!text-white` sur
   le titre — les règles non-layerées de globals.css écrasaient la
   couleur et affichaient le titre en noir sur le bleu. Ne pas faire
   évoluer ce bloc : les pages migrent vers <AppHeader />.
   ============================================================ */
export function PageHeaderBanner({
  title,
  subtitle,
  label,
  actions,
  aside,
  size = "compact",
  className,
  actionsClassName,
}: {
  /** Titre de la page (obligatoire). */
  title: React.ReactNode;
  /** Sous-titre / contexte sous le titre (optionnel). */
  subtitle?: React.ReactNode;
  /** Petit texte avec icône au-dessus du titre (optionnel). */
  label?: React.ReactNode;
  /** Boutons d'action existants de la page (optionnels). */
  actions?: React.ReactNode;
  /** Bloc de droite optionnel (carte de revenu du Tableau de bord). */
  aside?: React.ReactNode;
  /** `compact` : pages internes · `large` : Tableau de bord. */
  size?: "compact" | "large";
  className?: string;
  actionsClassName?: string;
}) {
  const large = size === "large";
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#0C2560] via-[#154396] to-[#1A4EBE] text-white shadow-sm dark:shadow-none",
        large ? "p-6 md:p-10" : "p-5 md:p-8",
        "dark:border-white/10 dark:from-[#0C2560] dark:via-[#154396] dark:to-[#1A4EBE]",
        className,
      )}
    >
      {/* Lueur décorative — purement visuelle, jamais interactive. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 -left-20 h-56 w-56 rounded-full bg-th-surface/15 blur-3xl"
      />
      {/* Une seule colonne sur mobile, texte + actions côte à côte sur desktop. */}
      <div className="relative flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0 flex-1">
          {label ? (
            <div className="mb-2 inline-flex items-center gap-2 text-sm font-semibold text-white/90">
              {label}
            </div>
          ) : null}
          <h1
            className={cn(
              "font-extrabold tracking-tight !text-white",
              large ? "text-3xl md:text-5xl" : "text-2xl md:text-3xl",
            )}
          >
            {title}
          </h1>
          {subtitle ? (
            <div className="mt-2 max-w-2xl text-sm font-medium !text-white/80 md:text-base [&_.h-ref]:!text-white/60 [&_.h-subtitle-data]:!text-white">
              {subtitle}
            </div>
          ) : null}
        </div>
        {actions || aside ? (
          <div className="flex min-w-0 shrink-0 flex-col gap-4 md:items-end">
            {aside}
            {actions ? (
              <div
                className={cn(
                  "flex w-full flex-wrap items-center gap-2 md:w-auto md:justify-end",
                  actionsClassName,
                )}
              >
                {actions}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
