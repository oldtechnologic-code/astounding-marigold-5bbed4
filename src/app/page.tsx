"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";
import { GlobalSearch, type SearchSelection } from "@/components/shared/global-search";
import { DashboardView } from "@/components/views/dashboard-view";
import { VehiclesView } from "@/components/views/vehicles-view";
import { ReservationsView } from "@/components/views/reservations-view";
import { MaintenanceView } from "@/components/views/maintenance-view";
import { ClientsView } from "@/components/views/clients-view";
import { InvoicesView } from "@/components/views/invoices-view";
import { BlacklistView } from "@/components/views/blacklist-view";
import { SettingsView } from "@/components/views/settings-view";
import { CalendarView } from "@/components/views/calendar-view";
import { AuditView } from "@/components/views/audit-view";
import { InfractionsView } from "@/components/views/infractions-view";
import { TasrihView } from "@/components/views/tasrih-view";
import { SinistresView } from "@/components/views/sinistres-view";
import { LanguageToggle } from "@/components/shared/language-toggle";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { NotificationsMenu } from "@/components/shared/notifications-menu";
import { LogoutButton, UserMenu } from "@/components/shared/user-menu";
import { useI18n } from "@/lib/i18n";
import { PERMISSIONS, type Role } from "@/lib/permissions";

import { AppIcon, type AppIconName } from "@/components/shared/app-icon";

type Tab = "dashboard" | "vehicles" | "reservations" | "calendar" | "maintenance" | "clients" | "invoices" | "blacklist" | "settings" | "audit" | "infractions" | "tasrih" | "sinistres";

interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: string;
  agency: string;
  lastLoginAt?: string | null;
  createdAt?: string | null;
  /** Versionne l'URL de la photo de profil (cache navigateur). */
  updatedAt?: string | null;
}

// Une section = un nom d'icône sémantique (cf. icon-registry.ts).
// Aucun composant d'icône n'est manipulé ici.
const ALL_NAV_ITEMS: { id: Tab; labelKey: string; icon: AppIconName; roles?: Role[]; groupKey: string }[] = [
  { id: "dashboard", labelKey: "nav.dashboard", icon: "dashboard", groupKey: "nav.group.overview" },
  { id: "vehicles", labelKey: "nav.vehicles", icon: "fleet", roles: ["admin", "agent"], groupKey: "nav.group.operations" },
  { id: "reservations", labelKey: "nav.reservations", icon: "reservation", roles: ["admin", "agent"], groupKey: "nav.group.operations" },
  { id: "calendar", labelKey: "nav.calendar", icon: "calendar", roles: ["admin", "agent"], groupKey: "nav.group.operations" },
  { id: "clients", labelKey: "nav.clients", icon: "clients", groupKey: "nav.group.operations" },
  { id: "blacklist", labelKey: "nav.blacklist", icon: "blacklist", roles: ["admin", "agent"], groupKey: "nav.group.operations" },
  { id: "invoices", labelKey: "nav.invoices", icon: "invoice", roles: ["admin", "comptable"], groupKey: "nav.group.finance" },
  { id: "maintenance", labelKey: "nav.maintenance", icon: "maintenance", roles: ["admin", "agent"], groupKey: "nav.group.management" },
  { id: "sinistres", labelKey: "nav.sinistres", icon: "claims", roles: ["admin", "agent", "comptable"], groupKey: "nav.group.management" },
  { id: "infractions", labelKey: "nav.infractions", icon: "infraction", roles: ["admin", "agent", "comptable"], groupKey: "nav.group.management" },
  { id: "tasrih", labelKey: "nav.tasrih", icon: "tasrih", roles: ["admin", "agent", "comptable"], groupKey: "nav.group.management" },
  { id: "settings", labelKey: "nav.settings", icon: "settings", roles: ["admin"], groupKey: "nav.group.management" },
  { id: "audit", labelKey: "nav.audit", icon: "audit", roles: ["admin"], groupKey: "nav.group.management" },
];

export default function Home() {
  const { t, lang, setLang } = useI18n();
  // Utilisateur réel de la session (vérifiée par le middleware).
  // Le repli n'est utilisé que le temps du chargement.
  const [user, setUser] = useState<SessionUser>({
    id: "",
    email: "",
    name: "Administrateur",
    role: "admin",
    agency: "Casablanca",
  });

  // Charge l'utilisateur connecté ; redirige vers /login si la session a expiré.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/auth/me", { credentials: "include" });
        if (res.status === 401) {
          window.location.href = "/login";
          return;
        }
        const data = await res.json();
        if (!cancelled && data?.user) setUser(data.user);
      } catch {
        /* réseau indisponible : on garde le repli */
      }
    })();
    return () => { cancelled = true; };
  }, []);
  const [activeTab, setActiveTab] = useState<Tab>("dashboard");
  // Lien profond « ?tab=clients&client=<id> » : utilisé par les écrans qui
  // renvoient vers une fiche à corriger (ex. GSM invalide dans la
  // déclaration préalable). Lu une seule fois, au montage.
  const [deepLinkClientId, setDeepLinkClientId] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      // Appliqué après le montage : l'URL n'est lue que côté navigateur,
      // donc aucun écart d'hydratation avec le rendu serveur.
      await Promise.resolve();
      if (cancelled || typeof window === "undefined") return;
      const params = new URLSearchParams(window.location.search);
      const tab = params.get("tab");
      if (tab && ALL_NAV_ITEMS.some((i) => i.id === tab)) setActiveTab(tab as Tab);
      const client = params.get("client");
      if (client) setDeepLinkClientId(client);
    })();
    return () => { cancelled = true; };
  }, []);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [alertsCount, setAlertsCount] = useState(0);
  const [infractionsCount, setInfractionsCount] = useState(0);
  // Sur mobile, la recherche de l'en-tête devient une icône qui ouvre un champ.
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  // Résultat choisi dans la recherche globale de l'en-tête : la section cible
  // s'ouvre avec sa propre recherche pré-remplie (immatriculation, référence…).
  // `nonce` force la ré-application même si on choisit deux fois le même terme.
  const [searchFocus, setSearchFocus] = useState<{ tab: Tab; query: string; nonce: number } | null>(null);

  const userRole = user?.role as Role | undefined;
  const perms = userRole ? PERMISSIONS[userRole] : null;

  const NAV_ITEMS = ALL_NAV_ITEMS.filter(item => {
    if (!perms) return true;
    return perms.canView.includes(item.id);
  });

  const effectiveTab = perms && !perms.canView.includes(activeTab) ? "dashboard" : activeTab;

  // Charger les alertes au démarrage
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/dashboard", { credentials: "include" });
        if (res.ok) {
          const data = await res.json();
          if (!cancelled) {
            setAlertsCount(data.maintenanceDue?.length || 0);
            // Badge Infractions : dossiers nécessitant une action (données DB).
            setInfractionsCount(data.infractions?.needsAction || 0);
          }
        }
      } catch {}
    })();
    return () => { cancelled = true; };
  }, []);

  const handleNavigate = (tab: Tab) => {
    // Navigation manuelle : tout pré-remplissage issu d'une recherche
    // précédente est effacé, sinon une ancienne recherche refiltrerait la
    // section à la prochaine visite.
    setSearchFocus(null);
    setActiveTab(tab);
    setSidebarOpen(false);
  };

  // Sélection dans la recherche globale : ouvre la section du résultat et
  // pré-remplit sa recherche interne (qui isole la fiche exacte).
  const handleSearchSelect = ({ tab, query }: SearchSelection) => {
    setSearchFocus({ tab, query, nonce: Date.now() });
    setActiveTab(tab);
    setSidebarOpen(false);
    setMobileSearchOpen(false);
  };

  const activeLabel = t(NAV_ITEMS.find((i) => i.id === effectiveTab)?.labelKey || "nav.dashboard");

  return (
    /* Coque plein viewport : seul le contenu défile (la feuille), l'en-tête
       et la barre latérale restent en place. Le canevas est LE fond de
       référence : tout le reste s'y définit par palier de ton. */
    <div className="flex h-dvh overflow-hidden bg-surface-canvas">
      {/* Sidebar mobile overlay */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-40 bg-overlay lg:hidden"
          />
        )}
      </AnimatePresence>

      {/* Sidebar — panneau clair (blanc chaud) : texte graphite, actif rouge.
          ⚠️ Cascade Tailwind v4 : le repli hors écran (`ltr:/rtl:-translate-x-full`)
          est émis APRÈS `lg:translate-x-0` dans la couche utilities, avec la même
          spécificité (le :where() de ltr:/rtl: compte pour zéro). Sans `max-lg:`,
          `ltr:-translate-x-full` écrase donc `lg:translate-x-0` sur desktop et la
          barre reste invisible (colonne vide de 272 px). Le repli doit vivre
          uniquement sous `lg` (comportement tiroir mobile). */}
      <aside
        className={cn(
          "fixed inset-y-0 start-0 z-50 flex w-[85vw] max-w-[272px] flex-col border-e border-slate-200 bg-white shadow-xl transition-transform duration-300 dark:border-surface-card-hover dark:bg-surface-sheet lg:translate-x-0",
          sidebarOpen
            ? "translate-x-0"
            : "max-lg:ltr:-translate-x-full max-lg:rtl:translate-x-full"
        )}
      >
        {/* Logo */}
        <div className="flex h-16 shrink-0 items-center justify-between px-5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-lg bg-surface-card">
              <img src="/logo-agence.png" alt="AHMED RED CARS" className="h-full w-full object-cover" />
            </div>
            <div>
              <p className="text-[13px] font-extrabold leading-tight tracking-tight text-text-title">
                AHMED<span className="text-brand-text"> RED </span>CARS
              </p>
              <p className="text-[11px] font-medium tracking-wide text-text-faint">Agence de location · Maroc</p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground lg:hidden"
            onClick={() => setSidebarOpen(false)}
          >
            <AppIcon name="close" size="sm" />
          </Button>
        </div>

        {/* Navigation — groupes discrets en minuscules */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 scrollbar-thin">
          {(() => {
            const groups: string[] = [];
            NAV_ITEMS.forEach((item) => { if (!groups.includes(item.groupKey)) groups.push(item.groupKey); });
            return groups.map((group) => (
              <div key={group} className="mb-3 last:mb-0">
                <p className="drawer-label pb-2 pt-1">{t(group)}</p>
                {NAV_ITEMS.filter((i) => i.groupKey === group).map((item) => {
                  const isActive = effectiveTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => handleNavigate(item.id)}
                      aria-current={isActive ? "page" : undefined}
                      className={cn(
                        "group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors duration-150",
                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-offset-2 focus-visible:ring-offset-surface-canvas",
                        isActive
                          ? // Actif : pilule plate, aplat de marque — aucun liseré, dégradé ni halo
                            "bg-surface-selected font-semibold text-brand-text"
                          : // Repos : neutre ; survol → simple remplissage tonal
                            "font-medium text-text-subtitle hover:bg-surface-card hover:text-text-title"
                      )}
                    >
                      {/* Menu : neutre au repos, marque au survol et à l'état actif. */}
                      {/* Menu desktop/mobile : ton neutral au repos,
                          brand au survol et à l'état actif. */}
                      <AppIcon
                        name={item.icon}
                        size="md"
                        tone={isActive ? "brand" : "neutral"}
                        hoverTone="brand"
                        className="transition-colors"
                      />
                      <span className="flex-1 truncate text-start">{t(item.labelKey)}</span>
                      {item.id === "maintenance" && alertsCount > 0 && (
                        <span className="rounded-full bg-brand-solid px-1.5 py-0.5 text-[11px] font-bold tabular-nums text-brand-foreground">{alertsCount}</span>
                      )}
                      {item.id === "infractions" && infractionsCount > 0 && (
                        <span className="rounded-full bg-brand-solid px-1.5 py-0.5 text-[11px] font-bold tabular-nums text-brand-foreground">{infractionsCount}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            ));
          })()}
        </nav>

        {/* Préférences d'affichage — mobile uniquement (langue et thème
            vivent dans le drawer ; l'en-tête mobile ne garde que
            menu · titre · cloche · avatar). */}
        <div className="mt-2 px-4 py-3 lg:hidden" aria-label={t("header.preferences")}>
          <p className="drawer-label px-0 pb-2">{t("header.preferences")}</p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLang(lang === "fr" ? "ar" : "fr")}
              className="flex h-11 min-w-0 flex-1 items-center gap-2.5 rounded-lg px-2 text-sm font-medium text-ink-mute transition-colors hover:bg-surface-card hover:text-ink"
            >
              <AppIcon name="language" size="md" className="shrink-0" />
              <span className="flex-1 truncate text-start">{t("drawer.language")}</span>
              <span className="rounded-full bg-surface-field px-2 py-0.5 text-[11px] font-bold text-secondary-foreground">
                {lang === "fr" ? "AR" : "FR"}
              </span>
            </button>
            <div className="flex h-11 items-center rounded-lg px-1">
              <ThemeToggle />
            </div>
          </div>
        </div>

        {/* Bandeau réglementaire — une ligne, contexte discret */}
        <div className="space-y-3 p-4">
          <p className="h-meta flex items-center gap-2">
            <AppIcon name="tax" tone="neutral" size="sm" className="shrink-0" />
            {t("drawer.tva_line")}
          </p>
          {/* Déconnexion toujours accessible, y compris sur mobile (le menu
              utilisateur du bandeau reste le chemin principal). */}
          <LogoutButton />
        </div>
      </aside>

      {/* Main content */}
      <div className="flex h-dvh min-w-0 flex-1 flex-col overflow-hidden lg:ps-[272px]">
        {/* Top bar — mobile : menu · titre de page · recherche (icône) ·
            cloche · avatar. Desktop : fil d'ariane + recherche + actions. */}
        <header className="relative z-30 flex h-16 shrink-0 items-center gap-2 bg-transparent px-3 sm:px-4 lg:px-6">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setSidebarOpen(true)}
            aria-label={t("nav.more")}
          >
            <AppIcon name="menu" size="md" />
          </Button>

          {/* Titre de la page — mobile */}
          <p className="h-data-1 min-w-0 truncate lg:hidden">{activeLabel}</p>

          {/* Fil d'ariane discret — desktop uniquement */}
          <div className="hidden items-center gap-1.5 text-sm text-muted-foreground lg:flex">
            <span className="font-medium text-foreground/70">AHMED RED CARS</span>
            <AppIcon name="chevron-right" size="sm" />
            <span className="font-semibold text-foreground">{activeLabel}</span>
          </div>

          {/* Recherche globale — véhicules, clients, réservations, factures.
              Un résultat choisi ouvre la section et pré-remplit sa recherche. */}
          <GlobalSearch
            onSelect={handleSearchSelect}
            wrapperClassName="hidden max-w-md flex-1 sm:block lg:ms-4"
          />

          <div className="flex flex-1 items-center justify-end gap-2 md:flex-none">
            {/* Recherche mobile — icône qui ouvre un champ plein écran */}
            {!mobileSearchOpen && (
              <Button
                variant="ghost"
                size="icon"
                className="sm:hidden"
                onClick={() => setMobileSearchOpen(true)}
                aria-label={t("header.open_search")}
              >
                <AppIcon name="search" size="md" />
              </Button>
            )}

            {/* Centre de notifications — nouvelles réservations en tête,
                puis alertes (retours, maintenances, impayés, infractions).
                Visible par tous les rôles : le contenu est filtré côté API. */}
            <NotificationsMenu onNavigate={(tab) => handleNavigate(tab as Tab)} />

            {/* Langue et thème — desktop dans l'en-tête, mobile dans le drawer */}
            <div className="hidden items-center gap-1.5 sm:flex">
              <LanguageToggle />
              <ThemeToggle />
            </div>

            {/* Menu utilisateur — avatar seul sur mobile, identité complète
                sur desktop (« Mon profil », mot de passe, déconnexion). */}
            <UserMenu
              user={user}
              onUserChange={(u) => setUser((prev) => ({ ...prev, ...u }))}
              className="relative z-10 max-md:ms-1 max-md:h-11 max-md:w-11 max-md:justify-center max-md:rounded-xl"
            />
          </div>

          {/* Champ de recherche mobile — remplace la barre à l'ouverture.
              Même recherche globale que sur desktop. */}
          {mobileSearchOpen && (
            <div className="absolute inset-x-0 top-0 z-40 flex h-16 items-center gap-2 bg-surface-canvas px-3 sm:hidden">
              <GlobalSearch
                autoFocus
                onSelect={handleSearchSelect}
                wrapperClassName="flex-1"
              />
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setMobileSearchOpen(false)}
                aria-label={t("header.close_search")}
              >
                <AppIcon name="close" size="md" />
              </Button>
            </div>
          )}
        </header>

        {/* === LA FEUILLE ===
            Un seul grand plan qui se détache du canevas par son TON, avec
            coins 20 px et inset logique (10 px côté fin et en bas) au-delà
            de 1024 px. Elle défile EN ELLE-MÊME : l'en-tête et la barre
            latérale ne bougent jamais. Sous 1024 px elle est pleine largeur
            (aucun inset, aucun rayon). Padding intérieur inchangé. */}
        <main className="app-sheet page-bottom-safe min-h-0 flex-1 bg-slate-100 p-4 pb-28 lg:p-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={effectiveTab}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
            >
              {effectiveTab === "dashboard" && <DashboardView onNavigate={handleNavigate} />}
              {effectiveTab === "vehicles" && <VehiclesView initialSearch={searchFocus?.tab === "vehicles" ? searchFocus : undefined} />}
              {effectiveTab === "reservations" && <ReservationsView initialSearch={searchFocus?.tab === "reservations" ? searchFocus : undefined} />}
              {effectiveTab === "tasrih" && <TasrihView />}
              {effectiveTab === "calendar" && <CalendarView />}
              {effectiveTab === "maintenance" && <MaintenanceView />}
              {effectiveTab === "sinistres" && <SinistresView />}
              {effectiveTab === "clients" && <ClientsView focusClientId={deepLinkClientId} initialSearch={searchFocus?.tab === "clients" ? searchFocus : undefined} />}
              {effectiveTab === "invoices" && <InvoicesView initialSearch={searchFocus?.tab === "invoices" ? searchFocus : undefined} />}
              {effectiveTab === "blacklist" && <BlacklistView />}
              {effectiveTab === "settings" && <SettingsView />}
              {effectiveTab === "audit" && <AuditView />}
              {effectiveTab === "infractions" && <InfractionsView onNavigate={handleNavigate} />}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Pied de page — dernier élément de la feuille, sans filet :
            la séparation vient de l'espace et du ton. */}
        <footer className="hidden px-8 pb-6 pt-2 text-center text-xs text-text-faint lg:block">
          AHMED RED CARS · {t("nav.tva")}
        </footer>
      </div>

      {/* === Bottom Navigation — Mobile only ===
          Barre claire, éléments neutres ; seul l'élément actif passe au
          rouge de marque. Le « + » central reste le point rouge de
          l'interface. Zone de sécurité iOS via .bottom-nav-safe. */}
      <nav className="bottom-nav-safe fixed bottom-0 left-0 right-0 z-40 flex h-16 items-center justify-around bg-surface-card lg:hidden">
        <button
          onClick={() => handleNavigate("dashboard")}
          aria-current={effectiveTab === "dashboard" ? "page" : undefined}
          className={cn("group flex min-h-11 min-w-14 flex-col items-center justify-center gap-0.5 px-2 transition-colors", effectiveTab === "dashboard" ? "text-brand-text" : "text-text-faint")}
        >
          <AppIcon name="dashboard" size="md" tone={effectiveTab === "dashboard" ? "brand" : "neutral"} hoverTone="brand" />
          <span className={cn("text-[11px]", effectiveTab === "dashboard" ? "font-semibold" : "font-medium")}>{t("nav.dashboard")}</span>
        </button>
        {perms?.canView.includes("vehicles") && (
          <button
            onClick={() => handleNavigate("vehicles")}
            aria-current={effectiveTab === "vehicles" ? "page" : undefined}
            className={cn("group flex min-h-11 min-w-14 flex-col items-center justify-center gap-0.5 px-2 transition-colors", effectiveTab === "vehicles" ? "text-brand-text" : "text-text-faint")}
          >
            <AppIcon name="fleet" size="md" tone={effectiveTab === "vehicles" ? "brand" : "neutral"} hoverTone="brand" />
            <span className={cn("text-[11px]", effectiveTab === "vehicles" ? "font-semibold" : "font-medium")}>{t("nav.fleet")}</span>
          </button>
        )}
        {/* Central + button — véritable action principale */}
        {perms?.canView.includes("reservations") && (
          <button
            onClick={() => handleNavigate("reservations")}
            aria-label={t("nav.reservations")}
            className="flex h-12 w-12 -mt-4 items-center justify-center rounded-full bg-brand-solid text-brand-foreground"
          >
            <AppIcon name="add" size="lg" tone="current" />
          </button>
        )}
        {perms?.canView.includes("reservations") && (
          <button
            onClick={() => handleNavigate("reservations")}
            aria-current={effectiveTab === "reservations" ? "page" : undefined}
            className={cn("group flex min-h-11 min-w-14 flex-col items-center justify-center gap-0.5 px-2 transition-colors", effectiveTab === "reservations" ? "text-brand-text" : "text-text-faint")}
          >
            <AppIcon name="reservation" size="md" tone={effectiveTab === "reservations" ? "brand" : "neutral"} hoverTone="brand" />
            <span className={cn("text-[11px]", effectiveTab === "reservations" ? "font-semibold" : "font-medium")}>{t("nav.reservations")}</span>
          </button>
        )}
        {/* More menu */}
        <button
          onClick={() => setSidebarOpen(true)}
          aria-label={t("nav.more")}
          className="group flex min-h-11 min-w-14 flex-col items-center justify-center gap-0.5 px-2 text-muted-foreground transition-colors"
        >
          <AppIcon name="menu" size="md" tone="neutral" hoverTone="brand" />
          <span className="text-[11px] font-medium">{t("nav.more")}</span>
        </button>
      </nav>

      <Toaster />
    </div>
  );
}
