"use client";

/* ============================================================
   APPLICATION — coque + tableau de bord + palette ⌘K
   ------------------------------------------------------------
   Ce composant est AUTONOME : il ne dépend ni de la base, ni du
   routeur, ni du système d'i18n hérité. Il prend un snapshot (réel
   ou de démonstration) et le rend.

   Pages qui l'utilisent :
     /                    → snapshot réel via /api/dashboard/cockpit
     /cockpit             → démonstration statique (aucune session)
     /cockpit?state=…     → loading · error · empty · extreme

   Phase 4 (cohérence premium) : les derniers contrôles de la coque
   qui restaient en `transition-colors` nu (bascule de langue, menu
   profil, lignes du panneau notifications) suivent désormais la
   même grammaire que le reste — courbe tokenisée
   `duration-[var(--ds-dur-1)] ease-ds` + anneau de focus visible
   grenat `ring-ds-brand` sur fond clair.
   Phase 2 « Plein Jour » (refonte 2026-12-01) : coque migrée vers
   les tokens canoniques `--ds-*` (sidebar blanche, actif grenat,
   badges grenat uniques, topbar plate) ; les libellés, les
   branchements et les états restent inchangés.
   ============================================================ */

import { AVAILABILITY_MODULES, type AvailabilityDates } from "@/lib/rental-availability";
import * as React from "react";
import { MobileAppearance, ThemeToggle } from "@/components/shared/theme-toggle";
import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { TopbarIconButton, type NavGroup } from "./ck-shell";
import { DispatchHeader, DispatchRail, SignOutConfirmDialog } from "./dispatch-navigation";
import { MobileNavigation } from "./mobile-navigation";
import { MotionConfig } from "framer-motion";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { CommandPalette } from "./ck-command";
import { CockpitDashboard } from "./cockpit-dashboard";
import { AppIcon } from "@/components/shared/app-icon";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import type {
  ActionItemData,
  DashboardSnapshot,
  FleetSlice,
  MovementRow,
  Locale,
  SearchIndexEntry,
} from "@/lib/cockpit/dashboard-types";
import { localized } from "@/lib/cockpit/dashboard-cockpit";
import { useDashboardUrl, updateDashboardUrl } from "@/lib/cockpit/dashboard-url";
import { MOBILE_SHELL_QUERY, restoreNavigationAfterResize } from "@/lib/mobile-shell";

export type CockpitTab =
  | "dashboard"
  | "vehicles"
  | "reservations"
  | "calendar"
  | "clients"
  | "blacklist"
  | "invoices"
  | "maintenance"
  | "sinistres"
  | "infractions"
  | "tasrih"
  | "settings"
  | "audit";

export type CockpitDestination =
  | { kind: "calendar-availability"; dates: AvailabilityDates }
  | { kind: "collections"; scope: import("@/lib/cockpit/receivables").CollectionFilter }
  | { kind: "fleet-status"; status: FleetSlice["id"] }
  | { kind: "claim" | "reservation" | "invoice" | "vehicle"; id: string };

const SECTIONS: Record<CockpitTab, Record<Locale, string>> = {
  dashboard: { fr: "Tableau de bord", ar: "لوحة التحكم" },
  vehicles: { fr: "Flotte", ar: "الأسطول" },
  reservations: { fr: "Réservations", ar: "الحجوزات" },
  calendar: { fr: "Calendrier", ar: "التقويم" },
  clients: { fr: "Clients", ar: "العملاء" },
  blacklist: { fr: "Liste noire", ar: "القائمة السوداء" },
  invoices: { fr: "Factures", ar: "الفواتير" },
  maintenance: { fr: "Maintenance", ar: "الصيانة" },
  sinistres: { fr: "Sinistres", ar: "الحوادث" },
  infractions: { fr: "Infractions", ar: "المخالفات" },
  tasrih: { fr: "Tasrih-Saeq", ar: "التصريح المسبق" },
  settings: { fr: "Paramètres", ar: "الإعدادات" },
  /* Phase 4, étape 13 — l'audit existe dans la navigation de l'app
     (`page.tsx`, admin seul) mais manquait à la coque cockpit : sans
     cette entrée, l'onglet n'était pas atteignable par la nav unifiée. */
  audit: { fr: "Audit", ar: "التدقيق" },
};

export function isCockpitTab(tab: string): tab is CockpitTab {
  return Object.hasOwn(SECTIONS, tab);
}

export const SEARCH_DESTINATION: Record<SearchIndexEntry["kind"], CockpitTab> = {
  vehicle: "vehicles", reservation: "reservations", client: "clients", invoice: "invoices",
};
const NO_TABS: readonly string[] = [];

const desktopQuery = "(min-width: 1024px)";
function subscribeDesktop(listener: () => void) {
  const media = window.matchMedia(desktopQuery);
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
}
const isDesktop = () => window.matchMedia(desktopQuery).matches;

export function CockpitApp({
  snapshot: rawSnapshot,
  staleAt,
  onAccessDenied,
  loading,
  error,
  onRetry,
  refreshing,
  onRefresh,
  initialLanguage = "fr",
  onNavigateModule,
  onCreateReservation,
  onCreateVehicle,
  onReserveVehicle,
  /* Phase 4, étape 13 — migration de coque : la coque cockpit rend
     TOUS les onglets, pas seulement le tableau de bord. Toutes ces props
     sont optionnelles : sans elles (démo /cockpit), le comportement
     est inchangé (onglet interne, toast « sera branché »). */
  activeTab: controlledTab,
  children,
  onSearchSelect,
  visibleTabs,
  /* Restauration (audit pertes §4.1) — branchements optionnels depuis
     l'app réelle (`page.tsx`) : sans eux (/cockpit, /demo), la coque
     garde ses comportements simulés d'aperçu. */
  onSignOut,
  userMenu,
  workspaceAgency,
  footerExtra,
  footer,
  mobileNavigation,
}: {
  snapshot: DashboardSnapshot;
  staleAt?: string;
  onAccessDenied?: (status: 401 | 403) => void;
  loading?: boolean;
  error?: boolean;
  onRetry?: () => void;
  refreshing?: boolean;
  onRefresh?: () => void;
  initialLanguage?: Locale;
  /** Branchement réel : ouvre un module de l'application existante. */
  onNavigateModule?: (tab: CockpitTab, destination?: CockpitDestination) => void;
  /** Branchement réel : ouvre le formulaire de réservation. */
  onCreateReservation?: () => void;
  onCreateVehicle?: () => void;
  /** Branchement réel : formulaire de réservation pré-rempli (véhicule + dates),
      depuis un glisser sur des cases libres du planning. */
  onReserveVehicle?: (vehicleId: string, dates?: AvailabilityDates) => void;
  /** Onglet piloté par l'app (page.tsx) : quand il est fourni, la coque
      ne gère plus l'onglet en interne — elle l'affiche. */
  activeTab?: CockpitTab;
  /** Contenu des onglets autres que le tableau de bord (vues de l'app). */
  children?: React.ReactNode;
  /** Branchement réel de la palette ⌘K : ouvre la section du résultat
      avec sa recherche pré-remplie (comme l'ancienne recherche globale). */
  onSearchSelect?: (entry: SearchIndexEntry) => void;
  /** Onglets visibles dans la navigation (filtrage par rôle de l'app) :
      sans elle, tous les onglets s'affichent (démo). */
  visibleTabs?: readonly string[];
  /** Branchement réel : déconnexion de l'app (POST /api/auth/logout).
      Défaut : toast « Déconnexion simulée » (aperçu /cockpit). */
  onSignOut?: () => void;
  workspaceAgency?: string;
  /** Menu profil réel de l'app. La démo affiche les initiales du snapshot. */
  userMenu?: (options: {
    placement: "rail" | "mobile";
    compact: boolean;
    onRequestSignOut: (trigger: HTMLButtonElement | null) => void;
    preferences?: React.ReactNode;
  }) => React.ReactNode;
  /** Contenu additionnel en pied de sidebar (relayé vers le
      `footerExtra` de `Sidebar`). Défaut : rien. */
  footerExtra?: React.ReactNode;
  /** Pied de page sous `main` (desktop seul). Défaut : rien. */
  footer?: React.ReactNode;
  mobileNavigation?: React.ReactNode;
}) {
  const { lang: contextLang, setLang: setContextLang } = useI18n();
  const lang: Locale = contextLang ?? initialLanguage;
  const desktop = React.useSyncExternalStore(subscribeDesktop, isDesktop, () => false);
  const [confirmAccountSignOut, setConfirmAccountSignOut] = React.useState(false);
  const [accountTrigger, setAccountTrigger] = React.useState<HTMLButtonElement | null>(null);
  const requestAccountSignOut = React.useCallback((trigger: HTMLButtonElement | null) => {
    setAccountTrigger(trigger);
    setConfirmAccountSignOut(true);
  }, []);
  const collapsed = React.useSyncExternalStore(
    (onStoreChange) => {
      if (typeof window === "undefined") return () => {};
      window.addEventListener("ck-sidebar-toggle", onStoreChange);
      window.addEventListener("storage", onStoreChange);
      return () => {
        window.removeEventListener("ck-sidebar-toggle", onStoreChange);
        window.removeEventListener("storage", onStoreChange);
      };
    },
    () => {
      try {
        return localStorage.getItem("ck-sidebar-collapsed") === "1";
      } catch {
        return false;
      }
    },
    () => false,
  );
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [notificationsOpen, setNotificationsOpen] = React.useState(false);
  const [demoAccountOpen, setDemoAccountOpen] = React.useState(false);
  const demoAccountTrigger = React.useRef<HTMLButtonElement>(null);
  React.useEffect(() => {
    const media = window.matchMedia(MOBILE_SHELL_QUERY);
    const close = () => { if (!media.matches) setDemoAccountOpen(false); };
    media.addEventListener("change", close);
    return () => media.removeEventListener("change", close);
  }, []);
  const financeDetail = useDashboardUrl().view === "finance";
  const [internalTab, setInternalTab] = React.useState<CockpitTab>("dashboard");
  const notificationsTriggerRef = React.useRef<HTMLButtonElement>(null);
  /* Onglet effectif : piloté par l'app quand `activeTab` est fourni,
     interne sinon (démo /cockpit, sans branchement réel). */
  const isDemo = rawSnapshot.source === "demo";
  const allowedTabs = visibleTabs ?? (isDemo ? undefined : NO_TABS);
  const canVisit = React.useCallback((tab: string): tab is CockpitTab =>
    isCockpitTab(tab) && (!allowedTabs || allowedTabs.includes(tab)), [allowedTabs]);
  const searchReservations = React.useCallback(async (query: string, signal: AbortSignal): Promise<SearchIndexEntry[]> => {
    const response = await fetch(`/api/dashboard/search/reservations?q=${encodeURIComponent(query)}`, { signal, credentials: "include", cache: "no-store" });
    if (!signal.aborted && (response.status === 401 || response.status === 403)) onAccessDenied?.(response.status);
    if (!response.ok) throw new Error("Recherche des réservations indisponible");
    const data: unknown = await response.json();
    if (!Array.isArray(data)) throw new Error("Réponse de recherche invalide");
    return data as SearchIndexEntry[];
  }, [onAccessDenied]);
  const activeTab = controlledTab ?? internalTab;
  const scrollport = React.useRef<HTMLElement>(null);
  // Only animate a new destination. No snapshot or transform on sticky descendants.
  const destination = activeTab === "dashboard" && financeDetail ? "dashboard:finance" : activeTab;
  const previousDestination = React.useRef(destination);
  React.useLayoutEffect(() => {
    if (previousDestination.current === destination) return;
    previousDestination.current = destination;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (motion.matches) return;
    const entry = scrollport.current?.animate?.([{ opacity: 0.96 }, { opacity: 1 }], {
      duration: 170, easing: "ease-out",
    });
    const cancel = () => entry?.cancel();
    motion.addEventListener("change", cancel);
    return () => {
      motion.removeEventListener("change", cancel);
      cancel();
    };
  }, [destination]);
  const resetScroll = React.useCallback(() => {
    scrollport.current?.scrollTo({ top: 0, left: 0, behavior: "instant" });
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, []);
  React.useLayoutEffect(() => {
    resetScroll();
  }, [activeTab, resetScroll]);
  const snapshot = React.useMemo<DashboardSnapshot>(() => ({
    ...rawSnapshot,
    actions: rawSnapshot.actions.filter(item => canVisit(item.target)).map(item => ({
      // Le bouton garde le VERBE métier (« Traiter le retour ») : le clic ouvre
      // le module où ce geste se fait. Repli sur le nom du module si la donnée
      // ne porte pas de verbe.
      ...item, action: "open", actionLabel: item.actionLabel ?? SECTIONS[item.target as CockpitTab],
    })),
    searchIndex: rawSnapshot.searchIndex.filter(entry => canVisit(SEARCH_DESTINATION[entry.kind])),
  }), [rawSnapshot, canVisit]);
  const dir: "ltr" | "rtl" = lang === "ar" ? "rtl" : "ltr";

  /* Persistance du repli de la barre latérale (spec § 2.1 : « Repli à 64 px, mémorisé »). */
  const [railTouched, setRailTouched] = React.useState(false);
  const [themeTouched, setThemeTouched] = React.useState(false);
  // Avoid interpolating hover colours against the opposite theme's surface.
  const shell = React.useRef<HTMLDivElement>(null);
  const themeFrame = React.useRef<number>(0);
  React.useEffect(() => () => cancelAnimationFrame(themeFrame.current), []);
  const beginThemeChange = () => {
    setThemeTouched(true);
    shell.current?.setAttribute("data-switching", "");
    cancelAnimationFrame(themeFrame.current);
    themeFrame.current = requestAnimationFrame(() => {
      themeFrame.current = requestAnimationFrame(() => shell.current?.removeAttribute("data-switching"));
    });
  };
  const toggleCollapsed = React.useCallback(() => {
    try {
      const next = localStorage.getItem("ck-sidebar-collapsed") !== "1";
      setRailTouched(true);
      localStorage.setItem("ck-sidebar-collapsed", next ? "1" : "0");
      window.dispatchEvent(new Event("ck-sidebar-toggle"));
    } catch {
      /* stockage indisponible */
    }
  }, []);

  /* Langue + direction sur le document (pour les portails Radix, etc.). */
  React.useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
  }, [lang, dir]);

  React.useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "k") return;
      const modalOpen = document.querySelector('[role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"]');
      if (notificationsOpen || (modalOpen && !searchOpen)) { event.preventDefault(); return; }
      event.preventDefault();
      setSearchOpen((open) => !open);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [notificationsOpen, searchOpen]);

  const t = React.useCallback((record: Record<Locale, string>) => record[lang] ?? record.fr, [lang]);

  const groups: NavGroup[] = React.useMemo(() => {
    const count = (target: string) => snapshot.actions.filter((a) => a.target === target).length;
    const all: NavGroup[] = [
      {
        key: "pilot",
        label: lang === "fr" ? "Pilotage" : "القيادة",
        items: [
          { id: "dashboard", label: t(SECTIONS.dashboard), icon: "dashboard" },
          { id: "calendar", label: t(SECTIONS.calendar), icon: "calendar" },
        ],
      },
      {
        key: "ops",
        label: lang === "fr" ? "Opérations" : "العمليات",
        items: [
          { id: "vehicles", label: t(SECTIONS.vehicles), icon: "fleet" },
          { id: "reservations", label: t(SECTIONS.reservations), icon: "reservation", count: count("reservations") },
          { id: "clients", label: t(SECTIONS.clients), icon: "clients" },
          { id: "blacklist", label: t(SECTIONS.blacklist), icon: "blacklist" },
        ],
      },
      {
        key: "money",
        label: lang === "fr" ? "Finance" : "المالية",
        items: [
          { id: "invoices", label: t(SECTIONS.invoices), icon: "invoice", count: count("invoices") },
          { id: "maintenance", label: t(SECTIONS.maintenance), icon: "maintenance", count: count("maintenance") },
        ],
      },
      {
        key: "risk",
        label: lang === "fr" ? "Risques & conformité" : "المخاطر والامتثال",
        items: [
          { id: "sinistres", label: t(SECTIONS.sinistres), icon: "claims" },
          { id: "infractions", label: t(SECTIONS.infractions), icon: "infraction", count: count("infractions") },
          { id: "tasrih", label: t(SECTIONS.tasrih), icon: "tasrih" },
        ],
      },
      {
        key: "admin",
        label: lang === "fr" ? "Administration" : "الإدارة",
        items: [
          { id: "settings", label: t(SECTIONS.settings), icon: "settings" },
          { id: "audit", label: t(SECTIONS.audit), icon: "audit" },
        ],
      },
    ];
    /* Phase 4, étape 13 — filtrage par rôle (visibleTabs de l'app) : sans
       lui, la coque afficherait des onglets interdits au rôle (ex. Flotte
       pour un comptable). Les groupes vidés disparaissent. */
    return all
      .map(group => ({ ...group, items: group.items.filter(item => canVisit(item.id)) }))
      .filter(group => group.items.length > 0);
  }, [lang, snapshot.actions, canVisit, t]);

  const handleNavigate = (tab: string, destination?: CockpitDestination) => {
    if (!canVisit(tab)) return;
    if (financeDetail) updateDashboardUrl({ view: "summary", period: "week" });
    /* Phase 4, étape 13 — quand l'app pilote la navigation, TOUTES les
       destinations (tableau de bord compris) lui sont déléguées : sinon
       l'état interne et l'onglet effectif de l'app se désynchroniseraient
       (la coque afficherait le tableau de bord pendant que l'app rend
       encore l'ancienne vue). Sans branchement (démo), comportement
       inchangé : onglet interne + toast « sera branché ». */
    if (onNavigateModule) {
      onNavigateModule(tab, destination);
      return;
    }
    if (tab === "dashboard") {
      setInternalTab("dashboard");
      return;
    }
    setInternalTab(tab as CockpitTab);
    toast(
      lang === "fr"
        ? `« ${SECTIONS[tab as CockpitTab][lang]} » sera branché dans la prochaine itération`
        : `« ${SECTIONS[tab as CockpitTab][lang]} » سيُدمج في المرحلة القادمة`,
    );
  };

  const handleMovement = (row: MovementRow) => handleNavigate("reservations",
    isDemo ? undefined : { kind: "reservation", id: row.id });
  const handleAction = (item: ActionItemData) => {
    const lateReturn = item.kind === "late_return" && snapshot.movements.returns.find(row => `ret-${row.id}` === item.id);
    if (lateReturn) handleMovement(lateReturn);
    else if (!isDemo && item.recordId && item.kind === "late_departure") handleNavigate("reservations", { kind: "reservation", id: item.recordId });
    else if (!isDemo && item.recordId && item.kind === "unpaid") handleNavigate("invoices", { kind: "invoice", id: item.recordId });
    else if (!isDemo && item.recordId && item.kind === "document") handleNavigate("vehicles", { kind: "vehicle", id: item.recordId });
    else if (!isDemo && item.kind === "claim" && item.id.startsWith("claim-")) handleNavigate("sinistres", { kind: "claim", id: item.id.slice(6) });
    else handleNavigate(item.target);
  };
  const newReservation = canVisit("reservations")
    ? onCreateReservation ?? (isDemo ? () => toast(t({ fr: "Réservation en démonstration", ar: "حجز تجريبي" })) : undefined)
    : undefined;
  const handleSearchSelect = (entry: SearchIndexEntry) => {
    if (!canVisit(SEARCH_DESTINATION[entry.kind])) return;
    /* Phase 4, étape 13 — branchée sur l'app quand elle est fournie
       (ouverture de la section + recherche pré-remplie) ; sinon toast
       de démonstration, comme avant. */
    if (onSearchSelect) {
      onSearchSelect(entry);
      return;
    }
    toast(`${t({ fr: "Ouverture de", ar: "فتح" })} ${entry.label}`);
  };

  const signOut = onSignOut ?? (isDemo ? () => toast(t({ fr: "Déconnexion simulée", ar: "خروج تجريبي" })) : undefined);
  const criticalActions = React.useMemo(
    () => snapshot.actions.filter((a) => a.severity === "critical"),
    [snapshot.actions],
  );
  const fallbackTab = canVisit("dashboard")
    ? "dashboard"
    : (allowedTabs?.find((tab): tab is CockpitTab => canVisit(tab)) ?? null);
  const openAllCritical = () => {
    setNotificationsOpen(false);
    updateDashboardUrl({ actions: "critical" }, { replace: true });
    if (activeTab !== "dashboard" && canVisit("dashboard")) {
      handleNavigate("dashboard");
    }
    window.requestAnimationFrame(() => {
      const heading = document.getElementById("ck-actions-title");
      if (!heading) return;
      heading.scrollIntoView({
        block: "start",
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
      });
      heading.focus({ preventScroll: true });
    });
  };
  const navigate = { groups, active: activeTab, lang, onSelect: handleNavigate };

  const mobilePreferences = <>
    <MobileAppearance onToggle={beginThemeChange} />
    <button className="mobile-preference" type="button" onClick={() => setContextLang(lang === "fr" ? "ar" : "fr")}>
      <AppIcon name="language" size="md" tone="current" /><span>{lang === "fr" ? "Langue" : "اللغة"}</span><small>{lang === "fr" ? "Français" : "العربية"}</small><AppIcon name="chevron-right" size="sm" tone="current" />
    </button>
  </>;

  const account = userMenu?.({
    placement: desktop ? "rail" : "mobile",
    compact: desktop && collapsed,
    onRequestSignOut: requestAccountSignOut,
    preferences: mobilePreferences,
  }) ?? (
    <div className="dispatch-demo-account" title={snapshot.user.fullName}>
      <span className="dispatch-account-avatar" aria-hidden="true">
        {snapshot.user.fullName.split(/\s+/).slice(0, 2).map(part => part.charAt(0)).join("")}
      </span>
      <div className="dispatch-account-copy">
        <strong><bdi>{snapshot.user.fullName}</bdi></strong>
        <small>{t(snapshot.user.role)}</small>
      </div>
    </div>
  );

  const demoMobileAccount = <DialogPrimitive.Root open={demoAccountOpen} onOpenChange={setDemoAccountOpen}>
    <DialogPrimitive.Trigger asChild><button ref={demoAccountTrigger} type="button" className="dispatch-account-trigger mobile-account-trigger" aria-label={t({ fr: "Compte et préférences", ar: "الحساب والتفضيلات" })}>
      <span className="dispatch-account-avatar" aria-hidden="true">{snapshot.user.fullName.split(/\s+/).slice(0, 2).map(part => part.charAt(0)).join("")}</span>
    </button></DialogPrimitive.Trigger>
    <DialogPrimitive.Portal><DialogPrimitive.Overlay className="mobile-sheet-overlay" /><DialogPrimitive.Content dir={dir} aria-modal="true" className="mobile-sheet" onCloseAutoFocus={event => restoreNavigationAfterResize(event, demoAccountTrigger.current)}>
      <div className="mobile-sheet-heading"><DialogPrimitive.Title>{t({ fr: "Mon compte", ar: "حسابي" })}</DialogPrimitive.Title><DialogPrimitive.Close className="mobile-sheet-close" aria-label={t({ fr: "Fermer", ar: "إغلاق" })}>×</DialogPrimitive.Close></div>
      <DialogPrimitive.Description className="sr-only">{t({ fr: "Préférences de l’espace agence", ar: "تفضيلات مساحة الوكالة" })}</DialogPrimitive.Description>
      <div className="mobile-sheet-body"><div className="mobile-account-identity"><span className="dispatch-account-avatar" aria-hidden="true">{snapshot.user.fullName.split(/\s+/).slice(0, 2).map(part => part.charAt(0)).join("")}</span><div><strong><bdi>{snapshot.user.fullName}</bdi></strong><span>{t(snapshot.user.role)} · <bdi>{snapshot.user.agency}</bdi></span></div></div>
      <section className="mobile-preferences"><h3>{t({ fr: "Préférences", ar: "التفضيلات" })}</h3><div className="mobile-sheet-list">{mobilePreferences}</div></section></div>
    </DialogPrimitive.Content></DialogPrimitive.Portal>
  </DialogPrimitive.Root>;

  return (
    <MotionConfig reducedMotion="user">
      <div ref={shell} dir={dir} className="ck dispatch-shell" data-rail-motion={railTouched || undefined} data-theme-motion={themeTouched || undefined} data-dashboard={activeTab === "dashboard" || undefined}>
        <div className="dispatch-body">
          <DispatchRail
            {...navigate}
            compact={collapsed}
            agency={workspaceAgency ?? snapshot.user.agency}
            onSignOut={userMenu ? undefined : signOut}
            account={desktop ? account : undefined}
            extra={footerExtra}
          />
          <div className="dispatch-workspace" data-active-tab={activeTab}>
            <DispatchHeader
              agency={workspaceAgency ?? snapshot.user.agency}
              {...navigate}
              className="pt-[env(safe-area-inset-top,0px)]"
              searchLabel={t({ fr: "Rechercher un nom ou une référence…", ar: "ابحث عن اسم أو مرجع…" })}
              onSearch={() => setSearchOpen(true)}
              onSignOut={userMenu ? undefined : signOut}
              compact={collapsed}
              onToggle={toggleCollapsed}
              account={!desktop ? (userMenu ? account : <><span className="mobile-demo-account">{demoMobileAccount}</span><span className="tablet-demo-account">{account}</span></>) : undefined}
              detail={activeTab === "dashboard" && financeDetail
                ? t({ fr: "Performance financière", ar: "الأداء المالي" })
                : undefined}
              right={
                <>
                  <TopbarIconButton
                    ref={notificationsTriggerRef}
                    icon="notification"
                    className="dispatch-notification-trigger"
                    label={t({ fr: "Notifications", ar: "الإشعارات" })}
                    badge={criticalActions.length}
                    ariaExpanded={notificationsOpen}
                    ariaHasPopup="dialog"
                    ariaControls={notificationsOpen ? "ck-notifications-panel" : undefined}
                    onClick={() => setNotificationsOpen((open) => !open)}
                  />
                  <ThemeToggle className="desktop-header-preference" iconOnly onToggle={beginThemeChange} />
                  <button
                    type="button"
                    onClick={() => setContextLang(lang === "fr" ? "ar" : "fr")}
                    aria-label={t({ fr: "Passer en arabe", ar: "التبديل إلى الفرنسية" })}
                    aria-pressed={lang === "ar"}
                    title={t({ fr: "Passer en arabe", ar: "التبديل إلى الفرنسية" })}
                    className="dispatch-language desktop-header-preference"
                  >
                    <AppIcon name="language" size="md" />
                    <span aria-hidden="true">{lang === "fr" ? "FR" : "ع"}</span>
                  </button>
                </>
              }
            />
            <main ref={scrollport} id="contenu-principal" tabIndex={-1} className="dispatch-scroll ck-scroll">
              <div className="dispatch-content">
            {staleAt && (
              <div role="status" className="dispatch-stale-banner">
                <span>
                  <AppIcon name="warning" size="sm" className="shrink-0 text-ds-warning" />
                  <span>
                    {t({ fr: "Actualisation impossible. Dernières données du cockpit : ", ar: "تعذّر التحديث. آخر بيانات لوحة التحكم: " })}
                    <time dateTime={staleAt}>{new Intl.DateTimeFormat(lang === "fr" ? "fr-MA" : "ar-MA", {
                      dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Casablanca",
                    }).format(new Date(staleAt))}</time>
                  </span>
                </span>
                {onRefresh && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={refreshing}
                    onClick={onRefresh}
                  >
                    {t({ fr: "Réessayer", ar: "إعادة المحاولة" })}
                  </Button>
                )}
              </div>
            )}
            {!staleAt && !loading && !error && activeTab === "dashboard" && Boolean(rawSnapshot.warnings?.length) && (
              <div role="status" className="dispatch-stale-banner">
                <span><AppIcon name="warning" size="sm" className="shrink-0 text-ds-warning" />
                  {t({ fr: "Certaines données sont indisponibles. Les autres informations restent affichées.", ar: "بعض البيانات غير متاحة. تبقى المعلومات الأخرى معروضة." })}</span>
                {onRefresh && <Button type="button" size="sm" variant="outline" disabled={refreshing} onClick={onRefresh}>
                  {t({ fr: "Réessayer", ar: "إعادة المحاولة" })}
                </Button>}
              </div>
            )}
            {!canVisit(activeTab) ? (
              <section className="dispatch-access-denied" role="alert" aria-labelledby="ck-access-denied-title">
                <span className="dispatch-access-denied-icon" aria-hidden="true">
                  <AppIcon name="danger" size="sm" />
                </span>
                <div>
                  <h2 id="ck-access-denied-title">
                    {t({ fr: "Accès restreint à cette section", ar: "الوصول إلى هذا القسم مقيّد" })}
                  </h2>
                  <p>
                    {t({
                      fr: "Votre profil ne dispose pas des autorisations requises pour consulter ce module. Les contrôles d’accès sont vérifiés côté serveur.",
                      ar: "لا يملك حسابك الصلاحيات المطلوبة لعرض هذا القسم. يتم التحقق من الصلاحيات على مستوى الخادم.",
                    })}
                  </p>
                  {fallbackTab && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => handleNavigate(fallbackTab)}
                    >
                      {t({ fr: "Retourner à ", ar: "العودة إلى " })}{t(SECTIONS[fallbackTab])}
                    </Button>
                  )}
                </div>
              </section>
            ) : activeTab !== "dashboard" && children ? (
              <div key={activeTab} className="dispatch-module" data-module={activeTab}>
                {children}
              </div>
            ) : (
            <CockpitDashboard
              snapshot={snapshot}
              financeDetail={financeDetail}
              onFinances={() => { updateDashboardUrl({ view: "finance" }); resetScroll(); }}
              onSummary={() => updateDashboardUrl({ view: "summary", period: "week" })}
              lang={lang}
              loading={loading}
              error={error}
              onRetry={onRetry}
              onNewReservation={newReservation}
              onReserveVehicle={canVisit("reservations")
                ? onReserveVehicle ?? (isDemo ? (_id, dates) => toast(`${t({ fr: "Réservation en démonstration", ar: "حجز تجريبي" })}${dates ? ` · ${dates.from} → ${dates.to}` : ""}`) : undefined)
                : undefined}
              onNavigate={handleNavigate}
              canNavigate={canVisit}
              onFleetStatus={status => handleNavigate("vehicles", { kind: "fleet-status", status })}
              onAvailabilitySearch={!isDemo && AVAILABILITY_MODULES.every(canVisit)
                ? dates => handleNavigate("calendar", { kind: "calendar-availability", dates }) : undefined}
              onAction={handleAction}
              onOpenReservation={id => handleNavigate("reservations", { kind: "reservation", id })}
              onMovementAction={handleMovement}
              onRefresh={onRefresh}
              refreshing={refreshing}
              stale={Boolean(staleAt)}
            />
            )}
              </div>
            </main>
            {footer ? <footer className="dispatch-footer">{footer}</footer> : null}
          </div>
        </div>

      {userMenu && signOut && <SignOutConfirmDialog open={confirmAccountSignOut}
        lang={lang} onOpenChange={setConfirmAccountSignOut} onConfirm={signOut} returnFocus={accountTrigger} />}

      {mobileNavigation}

      <MobileNavigation {...navigate} onCreateReservation={newReservation} onCreateVehicle={onCreateVehicle} />

      <CommandPalette
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        index={snapshot.searchIndex}
        lang={lang}
        onSelect={handleSearchSelect}
        placeholder={t({ fr: "Nom, véhicule ou date (JJ/MM/AAAA)…", ar: "اسم أو مركبة أو تاريخ (يوم/شهر/سنة)…" })}
        emptyLabel={t({ fr: "Aucun résultat", ar: "لا نتائج" })}
        searchReservations={!isDemo && canVisit("reservations") ? searchReservations : undefined}
        quickActions={[
          ...(newReservation ? [{ id: "qa-new", label: t({ fr: "Nouvelle réservation", ar: "حجز جديد" }), icon: "add" as const, onSelect: newReservation }] : []),
          ...(["vehicles", "invoices", "calendar"] as const).filter(canVisit).map(tab => ({
            id: `qa-${tab}`, label: t(SECTIONS[tab]),
            icon: ({ vehicles: "fleet", invoices: "invoice", calendar: "calendar" } as const)[tab],
            onSelect: () => handleNavigate(tab),
          })),
        ]}
      />

      <DialogPrimitive.Root open={notificationsOpen} onOpenChange={setNotificationsOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-[60]" />
          <DialogPrimitive.Content
            id="ck-notifications-panel"
            dir={dir}
            aria-describedby={undefined}
            className="dispatch-notifications z-[61]"
            onCloseAutoFocus={event => {
              event.preventDefault();
              notificationsTriggerRef.current?.focus({ preventScroll: true });
            }}
          >
            <div className="flex items-center justify-between border-b border-ds-line px-3.5 py-2.5">
              <DialogPrimitive.Title className="text-ds-sm font-medium text-ds-ink">
                {t({ fr: "Dossiers critiques de l’aperçu", ar: "الملفات الحرجة في المعاينة" })}
              </DialogPrimitive.Title>
              <span className="rounded bg-ds-danger-soft px-1.5 py-0.5 text-ds-xs font-semibold text-ds-danger tabular-nums">
                {criticalActions.length}
              </span>
            </div>
            {criticalActions.length > 0 ? (
              <ul className="max-h-[50vh] overflow-y-auto">
                {criticalActions
                  .slice(0, 4)
                  .map((item) => (
                    <li key={item.id} className="border-b border-ds-line/70 last:border-0">
                      <button
                        type="button"
                        onClick={() => {
                          setNotificationsOpen(false);
                          handleAction(item);
                        }}
                        /* Phase 4 — courbe tokenisée + anneau de focus grenat. */
                        className="w-full px-3.5 py-2.5 text-start transition-colors duration-[var(--ds-dur-1)] ease-ds hover:bg-ds-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-brand focus-visible:ring-inset"
                      >
                        <span className="flex items-center gap-1.5">
                          <AppIcon name="danger" size="sm" className="shrink-0 text-ds-danger" />
                          <span className="truncate text-ds-sm font-medium text-ds-ink">
                            {localized(item.title, lang)}
                          </span>
                        </span>
                        <span className="mt-0.5 block truncate text-ds-sm text-ds-subtle">
                          {localized(item.detail, lang)}
                        </span>
                      </button>
                    </li>
                  ))}
              </ul>
            ) : (
              <p className="px-3.5 py-6 text-center text-ds-sm text-ds-muted">
                {t({ fr: "Aucun dossier critique dans l’aperçu.", ar: "لا ملفات حرجة في المعاينة." })}
              </p>
            )}
            {criticalActions.length > 4 && (
              <p className="dispatch-notif-more">
                {lang === "fr"
                  ? `${criticalActions.length - 4} autre${criticalActions.length - 4 > 1 ? "s" : ""} dossier${criticalActions.length - 4 > 1 ? "s" : ""} critique${criticalActions.length - 4 > 1 ? "s" : ""} dans la file.`
                  : `${criticalActions.length - 4} ملفات حرجة إضافية في القائمة.`}
              </p>
            )}
            <div className="dispatch-notif-footer">
              {criticalActions.length > 0 && canVisit("dashboard") && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={openAllCritical}
                >
                  {t({ fr: "Voir tous les critiques", ar: "عرض كل الحالات الحرجة" })}
                </Button>
              )}
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setNotificationsOpen(false)}
              >
                {t({ fr: "Fermer", ar: "إغلاق" })}
              </Button>
            </div>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
      </div>
    </MotionConfig>
  );
}
