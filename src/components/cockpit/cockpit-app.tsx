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
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { TopbarIconButton, type NavGroup } from "./ck-shell";
import { DispatchHeader, DispatchRail } from "./dispatch-navigation";
import { MotionConfig, motion } from "framer-motion";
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
  | { kind: "fleet-status"; status: FleetSlice["id"] }
  | { kind: "reservation" | "invoice" | "vehicle"; id: string };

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
  /* Phase 4, étape 13 — migration de coque : la coque cockpit rend
     TOUS les onglets, pas seulement le tableau de bord. Toutes ces props
     sont optionnelles : sans elles (démo /cockpit), le comportement est
     inchangé (onglet interne, toast « sera branché »). */
  activeTab: controlledTab,
  children,
  onSearchSelect,
  visibleTabs,
  /* Restauration (audit pertes §4.1) — branchements optionnels depuis
     l'app réelle (`page.tsx`) : sans eux (/cockpit, /demo), la coque
     garde ses comportements simulés d'aperçu. */
  onSignOut,
  userMenu,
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
  /** Menu profil réel de l'app. La démo affiche les initiales du snapshot. */
  userMenu?: React.ReactNode;
  /** Contenu additionnel en pied de sidebar (relayé vers le
      `footerExtra` de `Sidebar`). Défaut : rien. */
  footerExtra?: React.ReactNode;
  /** Pied de page sous `main` (desktop seul). Défaut : rien. */
  footer?: React.ReactNode;
  mobileNavigation?: React.ReactNode;
}) {
  const { lang: contextLang, setLang: setContextLang } = useI18n();
  const lang: Locale = contextLang ?? initialLanguage;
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
  const [internalTab, setInternalTab] = React.useState<CockpitTab>("dashboard");
  const notificationsTriggerRef = React.useRef<HTMLButtonElement>(null);
  /* Onglet effectif : piloté par l'app quand `activeTab` est fourni,
     interne sinon (démo /cockpit, sans branchement réel). */
  const isDemo = rawSnapshot.source === "demo";
  const allowedTabs = visibleTabs ?? (isDemo ? undefined : NO_TABS);
  const canVisit = React.useCallback((tab: string): tab is CockpitTab =>
    isCockpitTab(tab) && (!allowedTabs || allowedTabs.includes(tab)), [allowedTabs]);
  const activeTab = controlledTab ?? internalTab;
  const scrollport = React.useRef<HTMLElement>(null);
  React.useLayoutEffect(() => {
    scrollport.current?.scrollTo(0, 0);
  }, [activeTab]);
  const snapshot = React.useMemo<DashboardSnapshot>(() => ({
    ...rawSnapshot,
    actions: rawSnapshot.actions.filter(item => canVisit(item.target)).map(item => ({
      ...item, action: "open", actionLabel: SECTIONS[item.target as CockpitTab],
    })),
    searchIndex: rawSnapshot.searchIndex.filter(entry => canVisit(SEARCH_DESTINATION[entry.kind])),
  }), [rawSnapshot, canVisit]);
  const dir: "ltr" | "rtl" = lang === "ar" ? "rtl" : "ltr";

  /* Persistance du repli de la barre latérale (spec § 2.1 : « Repli à 64 px, mémorisé »). */
  const toggleCollapsed = React.useCallback(() => {
    try {
      const next = localStorage.getItem("ck-sidebar-collapsed") !== "1";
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
      if (!notificationsOpen && (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen((open) => !open);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [notificationsOpen]);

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
    else if (!isDemo && item.recordId && item.kind === "unpaid") handleNavigate("invoices", { kind: "invoice", id: item.recordId });
    else if (!isDemo && item.recordId && item.kind === "document") handleNavigate("vehicles", { kind: "vehicle", id: item.recordId });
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
  const navigate = { groups, active: activeTab, lang, onSelect: handleNavigate };

  return (
    <MotionConfig reducedMotion="user">
      <div dir={dir} className="ck dispatch-shell">
        <DispatchHeader
          agency={snapshot.user.agency}
          {...navigate}
          className="pt-[env(safe-area-inset-top,0px)]"
          searchLabel={t({ fr: "Rechercher un nom ou une référence…", ar: "ابحث عن اسم أو مرجع…" })}
          onSearch={() => setSearchOpen(true)}
          onSignOut={signOut}
          right={
            <>
              <TopbarIconButton
                ref={notificationsTriggerRef}
                icon="notification"
                label={t({ fr: "Notifications", ar: "الإشعارات" })}
                badge={snapshot.actions.filter((a) => a.severity === "critical").length}
                ariaExpanded={notificationsOpen}
                ariaHasPopup="dialog"
                ariaControls={notificationsOpen ? "ck-notifications-panel" : undefined}
                onClick={() => setNotificationsOpen((open) => !open)}
              />
              <ThemeToggle />
              <button
                type="button"
                onClick={() => setContextLang(lang === "fr" ? "ar" : "fr")}
                aria-label={t({ fr: "العربية", ar: "Français" })}
                aria-pressed={lang === "ar"}
                title={t({ fr: "العربية", ar: "Français" })}
                /* Phase 4 — courbe tokenisée + anneau de focus grenat. */
                className="dispatch-language"
              >
                <span className="text-ds-sm">ع</span>
                <span className="hidden sm:inline">{lang === "fr" ? "العربية" : "Français"}</span>
              </button>
              <span className="mx-0.5 hidden h-5 w-px bg-ds-line sm:block" aria-hidden="true" />
              {userMenu ?? (
              <button
                type="button"
                /* Phase 4 — courbe tokenisée + anneau de focus grenat. */
                className="dispatch-preview-user"
                aria-label={`${snapshot.user.fullName} · ${t(snapshot.user.role)} · ${snapshot.user.agency}`}
                onClick={() => toast(t({ fr: "Profil : aperçu", ar: "الملف: معاينة" }))}
              >
                <span
                  aria-hidden="true"
                  className="flex size-7 items-center justify-center rounded-full bg-ds-line text-ds-xs font-semibold text-ds-ink"
                >
                  {snapshot.user.fullName.split(/\s+/).slice(0, 2).map(part => part.charAt(0)).join("")}
                </span>
                {/* Nom + rôle masqués sous lg : à 768 px ils comprimaient
                    le titre de section jusqu'à « T… » (phase 6, QA A n° 7).
                    L'avatar reste visible, le menu profil est inchangé. */}
                <span className="hidden text-start leading-tight lg:block">
                  <span className="block max-w-[120px] truncate text-ds-xs font-medium text-ds-ink">
                    {snapshot.user.fullName}
                  </span>
                  <span className="block text-ds-xs text-ds-subtle">
                    {t(snapshot.user.role)} · {snapshot.user.agency}
                  </span>
                </span>
              </button>
              )}
            </>
          }
        />

        <div className="dispatch-body">
          <DispatchRail
            {...navigate}
            compact={collapsed}
            onToggle={toggleCollapsed}
            agency={snapshot.user.agency}
            onSignOut={signOut}
            extra={footerExtra}
          />
          <div className="dispatch-workspace" data-active-tab={activeTab}>
            <main ref={scrollport} id="contenu-principal" tabIndex={-1} className="dispatch-scroll ck-scroll">
              <div className="dispatch-content">
            {staleAt && (
              <p role="status" className="mb-3 rounded-ds-control border border-ds-line px-3 py-2 text-ds-sm text-ds-text">
                {t({ fr: "Actualisation impossible. Dernières données du cockpit : ", ar: "تعذّر التحديث. آخر بيانات لوحة التحكم: " })}
                <time dateTime={staleAt}>{new Intl.DateTimeFormat(lang === "fr" ? "fr-MA" : "ar-MA", {
                  dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Casablanca",
                }).format(new Date(staleAt))}</time>
              </p>
            )}
            {!canVisit(activeTab) ? (
              <p role="status">{t({ fr: "Section inaccessible.", ar: "هذا القسم غير متاح." })}</p>
            ) : activeTab !== "dashboard" && children ? (
              <motion.div
                key={activeTab}
                className="dispatch-module"
                data-module={activeTab}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.19, ease: "easeOut" }}
              >
                {children}
              </motion.div>
            ) : (
            <CockpitDashboard
              snapshot={snapshot}
              lang={lang}
              loading={loading}
              error={error}
              onRetry={onRetry}
              onNewReservation={newReservation}
              onNavigate={handleNavigate}
              canNavigate={canVisit}
              onFleetStatus={status => handleNavigate("vehicles", { kind: "fleet-status", status })}
              onAvailabilitySearch={!isDemo && AVAILABILITY_MODULES.every(canVisit)
                ? dates => handleNavigate("calendar", { kind: "calendar-availability", dates }) : undefined}
              onAction={handleAction}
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

      {mobileNavigation}

      <CommandPalette
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        index={snapshot.searchIndex}
        lang={lang}
        onSelect={handleSearchSelect}
        placeholder={t({ fr: "Rechercher un nom ou une référence…", ar: "ابحث عن اسم أو مرجع…" })}
        emptyLabel={t({ fr: "Aucun résultat", ar: "لا نتائج" })}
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
                {snapshot.actions.filter((a) => a.severity === "critical").length}
              </span>
            </div>
            {snapshot.actions.some((a) => a.severity === "critical") ? (
              <ul className="max-h-[50vh] overflow-y-auto">
                {snapshot.actions
                  .filter((a) => a.severity === "critical")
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
            <div className="flex justify-end border-t border-ds-line px-2 py-1.5">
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
