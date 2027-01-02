"use client";

/* ============================================================
   COQUE — BARRE LATÉRALE + BARRE SUPÉRIEURE
   Direction 3 « Plein Jour » (refonte 2026-12-01, phase 2)
   ------------------------------------------------------------
   · Sidebar blanche 232 px (64 px repliée, mémorisée), entrées
     Inter 15 px, titres de section 12 px / 500 muted, casse
     normale (ni capitales, ni interlettrage).
   · Tuiles d'icônes 28 px, coins 7 px : lavis encre + glyphe
     encre — SAUF l'entrée active, tuile grenat pleine + glyphe
     blanc. La couleur se concentre sur l'emplacement courant.
   · Entrée active : lavis grenat-50 + texte grenat 600 + barre
     grenat 3 px en tête ; `aria-current="page"` conservé.
   · UN SEUL style de badge : pastille grenat, texte blanc,
     12 px / 500, 20 px de haut, alignée à droite, affichée
     seulement si le compteur est supérieur à 0.
   · Zone de marque : logo + « AHMED RED CARS » en Archivo
     13 px / 600, casse de phrase, sans interlettrage ; sous-titre
     « Gestion d'agence » 12 px muted.
   · Pied : carte utilisateur (avatar 36 px, nom 14 px / 500,
     rôle 12 px muted) + bouton déconnexion 36 px + « Replier »
     séparé par un filet 1 px.
   · En replié : tuiles seules, infobulle Radix avec le libellé,
     badges en coin de tuile.
   · Topbar 64 px (56 px mobile) : blanche, filet 1 px en bas,
     boutons plats, survol en lavis, anneau de focus grenat 2 px
     (offset 2 px).
   · Tokens canoniques `--ds-*` uniquement ; aucune valeur brute
     dans les composants. La classe `.ck-nav` est conservée sur
     l'élément `aside` : les règles sombres de tokens.css qui en
     dépendent portent le correctif d'accessibilité sombre
     (libellés inactifs, titres de section, actif — cf. le
     commentaire « CORRECTIF SOMBRE » de tokens.css).
   · Mouvement : transitions d'état 120-180 ms uniquement, sans
     chorégraphie d'entrée ; `prefers-reduced-motion` respecté
     par les règles globales.
   ============================================================ */

import * as React from "react";
import {
  CalendarBlank,
  Car,
  ClipboardText,
  Gear,
  IdentificationCard,
  ProhibitInset,
  Receipt,
  Scroll,
  ShieldCheck,
  SignOut,
  SidebarSimple,
  Siren,
  SquaresFour,
  Users,
  Wrench,
  type Icon,
} from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import { AppIcon, type AppIconName } from "@/components/shared/app-icon";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

export interface NavItem {
  id: string;
  label: string;
  icon: AppIconName;
  /** Nombre d'éléments à traiter. 0 ou absent = pas de badge. */
  count?: number;
  /**
   * Conservé pour compatibilité (la page design-system passe encore
   * cette prop) ; n'influe plus sur le rendu — le badge est grenat
   * unique, `NavBadge` n'accepte plus de prop `critical`.
   */
  critical?: boolean;
}

export interface NavGroup {
  key: string;
  label: string;
  items: NavItem[];
}

/* ------------------------------------------------------------------
   VERROU DE MARQUE — logo + nom en Archivo, sous-titre muted.
   ------------------------------------------------------------------ */
export function BrandLock({
  collapsed,
  subtitle,
}: {
  collapsed: boolean;
  subtitle: string;
}) {
  return (
    <div className={cn("flex min-w-0 items-center gap-2.5", collapsed && "justify-center")}>
      <img
        src="/logo-agence-violet.png"
        alt=""
        width={32}
        height={32}
        aria-hidden="true"
        className="size-8 shrink-0 rounded-[8px] object-cover"
      />
      {!collapsed ? (
        <span className="min-w-0 leading-tight">
          <span className="block truncate font-ds-display text-ds-sm font-semibold text-ds-ink">
            AHMED RED CARS
          </span>
          <span className="block truncate text-ds-xs text-ds-muted">{subtitle}</span>
        </span>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------
   BADGE DE NAVIGATION — un seul style : pastille grenat, texte blanc.
   Il n'apparaît que s'il y a quelque chose à traiter ; la couleur ne
   signifie plus « critique » (prop `critical` retirée).
   ------------------------------------------------------------------ */
function NavBadge({ count }: { count: number }) {
  if (!count) return null;
  return (
    <span className="ms-auto inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-ds-brand px-1.5 text-ds-xs font-medium leading-none text-white tabular-nums">
      {count > 99 ? "99+" : count}
    </span>
  );
}

/* ------------------------------------------------------------------
   ICÔNES DE NAVIGATION — Phosphor `weight="fill"`, glyphe 17 px.
   La tuile 28 px (coins 7 px) est un lavis neutre avec glyphe encre ;
   l'entrée active porte une tuile grenat pleine avec glyphe blanc
   (appliquée dans `SidebarItem`). Une clé inconnue retombe sur
   `AppIcon`.
   ------------------------------------------------------------------ */
const NAV_ICONS: Record<string, Icon> = {
  dashboard: SquaresFour,
  calendar: CalendarBlank,
  fleet: Car,
  reservation: ClipboardText,
  clients: Users,
  blacklist: ProhibitInset,
  invoice: Receipt,
  maintenance: Wrench,
  claims: ShieldCheck,
  infraction: Siren,
  tasrih: IdentificationCard,
  settings: Gear,
  audit: Scroll,
};

export function SidebarItem({
  item,
  active,
  collapsed,
  onSelect,
  tooltipSide = "right",
}: {
  item: NavItem;
  active: boolean;
  collapsed: boolean;
  onSelect: () => void;
  /** Côté de l'infobulle en replié : "right" en LTR, "left" en RTL. */
  tooltipSide?: "left" | "right";
}) {
  const label = item.label;
  const TileIcon = NAV_ICONS[item.icon];
  const tooltipLabel = `${label}${item.count ? ` · ${item.count}` : ""}`;
  const button = (
    <button
      type="button"
      onClick={onSelect}
      aria-current={active ? "page" : undefined}
      aria-label={collapsed ? tooltipLabel : undefined}
      className={cn(
        "group relative flex w-full items-center gap-3 rounded-ds-control text-[length:var(--type-body-size)] transition-colors duration-[var(--ds-dur-1)] ease-ds active:scale-[0.98]",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ds-brand",
        collapsed ? "ck-tap h-10 justify-center px-0" : "ck-tap h-10 px-2.5",
        active
          ? "bg-ds-brand-soft font-semibold text-ds-brand"
          : "font-normal text-ds-ink hover:bg-ds-tint",
      )}
    >
      {active ? (
        <span
          aria-hidden="true"
          className="absolute start-0 top-2 bottom-2 w-[3px] rounded-e-[3px] bg-ds-brand"
        />
      ) : null}
      <span className="relative shrink-0">
        <span
          aria-hidden="true"
          className={cn(
            "flex size-7 items-center justify-center rounded-[7px]",
            active ? "bg-ds-brand text-white" : "bg-ds-nav-tile text-ds-ink",
          )}
        >
          {TileIcon ? (
            <TileIcon size={17} weight="fill" aria-hidden="true" />
          ) : (
            <AppIcon name={item.icon} size="sm" />
          )}
        </span>
        {collapsed && item.count ? (
          <span className="absolute -top-1 -end-1">
            <NavBadge count={item.count} />
          </span>
        ) : null}
      </span>
      {!collapsed ? (
        <>
          <span className="min-w-0 flex-1 truncate text-start">{label}</span>
          <NavBadge count={item.count ?? 0} />
        </>
      ) : null}
    </button>
  );
  if (!collapsed) return <li>{button}</li>;
  return (
    <li>
      <Tooltip>
        <TooltipTrigger asChild>{button}</TooltipTrigger>
        <TooltipContent side={tooltipSide}>{tooltipLabel}</TooltipContent>
      </Tooltip>
    </li>
  );
}

export function Sidebar({
  groups,
  activeId,
  collapsed,
  brandSubtitle,
  onSelect,
  onToggleCollapsed,
  user,
  onSignOut,
  footerExtra,
  mobileOpen,
  onCloseMobile,
  navLabel,
  lang = "fr",
}: {
  groups: NavGroup[];
  activeId: string;
  collapsed: boolean;
  brandSubtitle: string;
  onSelect: (id: string) => void;
  onToggleCollapsed: () => void;
  user: { name: string; role: string };
  onSignOut?: () => void;
  footerExtra?: React.ReactNode;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  navLabel: string;
  lang?: "fr" | "ar";
}) {
  return (
    <>
      <div
        onClick={onCloseMobile}
        aria-hidden="true"
        className={cn(
          "fixed inset-0 z-40 bg-[var(--ds-scrim)] transition-opacity duration-[var(--ds-dur-2)] ease-ds lg:hidden",
          mobileOpen ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      />
      <aside
        aria-label={navLabel}
        style={{ width: collapsed ? 64 : 232 }}
        className={cn(
          "ck-nav z-50 flex shrink-0 flex-col border-e border-ds-line bg-ds-surface",
          "fixed inset-y-0 start-0 max-w-[84vw] transition-transform duration-[var(--ds-dur-2)] ease-ds lg:static lg:max-w-none",
          mobileOpen
            ? "translate-x-0 shadow-ds-hover"
            : "max-lg:ltr:-translate-x-full max-lg:rtl:translate-x-full",
        )}
      >
        {/* Marge latérale 12 px sous lg : le bouton de fermeture du
            tiroir mobile laisse sinon 4 px de trop peu au nom de marque
            en Archivo 13 px (tronqué à « AHMED RED CA… ») ; à bureau
            la marge reste 16 px. */}
        <div
          className={cn(
            "flex h-16 shrink-0 items-center border-b border-ds-line",
            collapsed ? "justify-center px-2" : "px-3 lg:px-4",
          )}
        >
          <BrandLock collapsed={collapsed} subtitle={brandSubtitle} />
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label={lang === "fr" ? "Fermer le menu" : "إغلاق القائمة"}
            className="ms-auto flex size-11 items-center justify-center rounded-ds-control text-ds-muted transition-colors duration-[var(--ds-dur-1)] ease-ds hover:bg-ds-tint hover:text-ds-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ds-brand lg:hidden"
          >
            <AppIcon name="close" size="md" />
          </button>
        </div>

        <nav className="ck-scroll flex-1 overflow-y-auto px-2.5 py-3">
          {groups.map((group, index) => {
            if (group.items.length === 0) return null;
            return (
              <div key={group.key} className={cn(index > 0 && "mt-4")}>
                {!collapsed ? (
                  <p className="px-2 pb-1.5 pt-1 text-ds-xs font-medium text-ds-muted">
                    {group.label}
                  </p>
                ) : index > 0 ? (
                  <div className="mx-2 mb-2 border-t border-ds-line" aria-hidden="true" />
                ) : null}
                <ul className="flex flex-col gap-0.5">
                  {group.items.map((item) => (
                    <SidebarItem
                      key={item.id}
                      item={item}
                      active={item.id === activeId}
                      collapsed={collapsed}
                      tooltipSide={lang === "ar" ? "left" : "right"}
                      onSelect={() => {
                        onSelect(item.id);
                        onCloseMobile();
                      }}
                    />
                  ))}
                </ul>
              </div>
            );
          })}
        </nav>

        <div className="shrink-0 border-t border-ds-line p-2.5">
          {footerExtra ? <div className="mb-2">{footerExtra}</div> : null}
          <div className={cn("flex items-center gap-2", collapsed && "flex-col justify-center gap-1")}>
            <span
              aria-hidden="true"
              className="flex size-9 shrink-0 items-center justify-center rounded-full bg-ds-line text-ds-xs font-semibold text-ds-ink"
            >
              {user.name
                .split(/\s+/)
                .slice(0, 2)
                .map((part) => part[0])
                .join("")}
            </span>
            {!collapsed ? (
              <span className="min-w-0 flex-1 leading-tight">
                <span className="block truncate text-ds-base font-medium text-ds-ink">{user.name}</span>
                <span className="block truncate text-ds-xs text-ds-muted">{user.role}</span>
              </span>
            ) : null}
            {onSignOut ? (
              <button
                type="button"
                onClick={onSignOut}
                aria-label={lang === "fr" ? "Déconnexion" : "تسجيل الخروج"}
                title={lang === "fr" ? "Déconnexion" : "تسجيل الخروج"}
                className={cn(
                  "flex size-9 shrink-0 items-center justify-center rounded-ds-control border border-ds-line bg-ds-surface text-ds-ink transition-colors duration-[var(--ds-dur-1)] ease-ds hover:bg-ds-tint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ds-brand",
                  collapsed && "mt-1",
                )}
              >
                <SignOut size={17} weight="fill" aria-hidden="true" />
              </button>
            ) : null}
          </div>
          <div className="mt-2 border-t border-ds-line pt-2">
            <button
              type="button"
              onClick={onToggleCollapsed}
              aria-label={
                collapsed
                  ? lang === "fr"
                    ? "Déplier la navigation"
                    : "توسيع القائمة"
                  : lang === "fr"
                    ? "Replier la navigation"
                    : "طي القائمة"
              }
              className={cn(
                "hidden h-10 w-full items-center gap-2 rounded-ds-control px-2 text-ds-base font-medium text-ds-muted transition-colors duration-[var(--ds-dur-1)] ease-ds hover:bg-ds-tint hover:text-ds-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ds-brand lg:flex",
                collapsed && "justify-center px-0",
              )}
            >
              <SidebarSimple size={17} weight="fill" aria-hidden="true" className="shrink-0 rtl:rotate-180" />
              {!collapsed ? <span>{lang === "fr" ? "Replier" : "طي"}</span> : null}
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}

/* ------------------------------------------------------------------
   BARRE SUPÉRIEURE — fil d'ariane · recherche ⌘K · actions · profil
   ------------------------------------------------------------------ */
export function Topbar({
  section,
  onOpenSearch,
  searchPlaceholder,
  searchHint,
  onOpenMobileNav,
  lang = "fr",
  className,
  children,
  right,
}: {
  section: string;
  onOpenSearch: () => void;
  searchPlaceholder: string;
  searchHint: string;
  onOpenMobileNav: () => void;
  lang?: "fr" | "ar";
  className?: string;
  children?: React.ReactNode;
  right?: React.ReactNode;
}) {
  return (
    <header className={cn("sticky top-0 z-30 flex min-h-14 shrink-0 items-center gap-2 border-b border-ds-line bg-ds-surface px-3 sm:min-h-16 sm:gap-4 sm:px-5 lg:px-6", className)}>
      <button
        type="button"
        onClick={onOpenMobileNav}
        aria-label={lang === "fr" ? "Ouvrir le menu" : "فتح القائمة"}
        className="flex size-11 items-center justify-center rounded-ds-control text-ds-muted transition-colors duration-[var(--ds-dur-1)] ease-ds hover:bg-ds-tint hover:text-ds-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-brand focus-visible:ring-offset-2 lg:hidden"
      >
        <AppIcon name="menu" size="md" />
      </button>

      <div className="hidden min-w-0 items-center gap-1.5 text-ds-base lg:flex">
        <span className="truncate text-ds-muted">AHMED RED CARS</span>
        <AppIcon name="chevron-right" size="sm" className="shrink-0 text-ds-subtle" />
        <span className="truncate font-medium text-ds-ink">{section}</span>
      </div>
      <p className="min-w-0 flex-1 truncate text-ds-base font-medium text-ds-ink lg:hidden">{section}</p>

      <button
        type="button"
        onClick={onOpenSearch}
        aria-label={searchPlaceholder}
        className={cn(
          "group hidden h-9 w-56 shrink-0 items-center gap-2 rounded-ds-control border border-ds-line bg-ds-tint px-2.5 text-ds-sm text-ds-muted transition-colors duration-[var(--ds-dur-1)] ease-ds hover:border-ds-line-strong hover:bg-ds-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-brand focus-visible:ring-offset-2 md:flex lg:w-75",
        )}
      >
        <AppIcon name="search" size="sm" className="shrink-0" />
        <span className="truncate">{searchPlaceholder}</span>
        <span className="ms-auto flex shrink-0 items-center gap-0.5 rounded-[5px] border border-ds-line bg-ds-surface px-1 py-0.5 text-[length:var(--ds-adaptive-label-size)] font-medium text-ds-muted">
          <AppIcon name="command" size="sm" style={{ width: 12, height: 12 }} />K
        </span>
      </button>

      <button
        type="button"
        onClick={onOpenSearch}
        aria-label={searchPlaceholder}
        className="flex size-11 items-center justify-center rounded-ds-control text-ds-muted transition-colors duration-[var(--ds-dur-1)] ease-ds hover:bg-ds-tint hover:text-ds-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-brand focus-visible:ring-offset-2 md:hidden"
      >
        <AppIcon name="search" size="md" />
      </button>

      <div className="flex flex-1 items-center justify-end gap-1 sm:gap-2">
        {children}
        <span className="sr-only">{searchHint}</span>
        {right}
      </div>
    </header>
  );
}

/* ------------------------------------------------------------------
   PASTILLE D'ICÔNE DE BARRE — 40 px desktop, 44 px mobile.
   ------------------------------------------------------------------ */
export const TopbarIconButton = React.forwardRef<
  HTMLButtonElement,
  {
    icon: AppIconName;
    label: string;
    onClick?: () => void;
    badge?: number;
    ariaExpanded?: boolean;
    ariaHasPopup?: React.ButtonHTMLAttributes<HTMLButtonElement>["aria-haspopup"];
    ariaControls?: string;
    className?: string;
  }
>(function TopbarIconButton(
  {
    icon,
    label,
    onClick,
    badge,
    ariaExpanded,
    ariaHasPopup,
    ariaControls,
    className,
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type="button"
      onClick={onClick}
      aria-label={badge ? `${label} (${badge})` : label}
      aria-expanded={ariaExpanded}
      aria-haspopup={ariaHasPopup}
      aria-controls={ariaControls}
      title={label}
      className={cn(
        "relative flex size-10 items-center justify-center rounded-ds-control text-ds-muted transition-colors duration-[var(--ds-dur-1)] ease-ds hover:bg-ds-tint hover:text-ds-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-brand focus-visible:ring-offset-2 max-sm:size-11",
        className,
      )}
    >
      <AppIcon name={icon} size="md" />
      {badge ? (
        <span className="absolute end-1 top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-ds-brand px-1 text-[length:var(--ds-adaptive-label-size)] font-semibold leading-none text-white tabular-nums">
          {badge > 9 ? "9+" : badge}
        </span>
      ) : null}
    </button>
  );
});
