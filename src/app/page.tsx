"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import { GlobalSearch, type SearchSelection } from "@/components/shared/global-search";
import { AppHeaderChromeProvider, AppHeaderMobileBar, HEADER_BAR_CONTROL } from "@/components/shared/app-header";
import { DashboardView } from "@/components/views/dashboard-view";
import { FleetManagementView } from "@/components/views/fleet-management-view";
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
  const { t, lang, setLang, dir } = useI18n();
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
  // Barre latérale desktop : repliée (icônes seules, 64 px) par défaut,
  // dépliée (240 px) au clic sur le hamburger de l'en-tête. Sur mobile,
  // la barre reste un tiroir superposé piloté par `sidebarOpen`.
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
  const [alertsCount, setAlertsCount] = useState(0);
  const [infractionsCount, setInfractionsCount] = useState(0);
  // Sur mobile, la recherche de l'en-tête devient une icône qui ouvre un champ.
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  // Résultat choisi dans la recherche globale de l'en-tête : la section cible
  // s'ouvre avec sa propre recherche pré-remplie (immatriculation, référence…).
  // `nonce` force la ré-application même si on choisit deux fois le même terme.
  const [searchFocus, setSearchFocus] = useState<{ tab: Tab; query: string; nonce: number } | null>(null);
  const [fleetReservationIntent, setFleetReservationIntent] = useState<{ vehicleId: string; nonce: number } | null>(null);
  // « + » central de la barre de navigation inférieure (mobile) : il n'ouvre
  // plus directement Réservations, il propose un choix (réservation / véhicule).
  // Chaque choix ouvre le formulaire EXISTANT de sa section grâce à une
  // intention appliquée au montage de la vue — même mécanisme que
  // `fleetReservationIntent`, aucun formulaire n'est dupliqué.
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const quickAddTriggerRef = useRef<HTMLButtonElement>(null);
  const quickAddMenuRef = useRef<HTMLDivElement>(null);
  const quickAddFirstActionRef = useRef<HTMLButtonElement>(null);
  // Scrollport de la zone de contenu (`main`) : remis en haut à chaque
  // changement d'onglet, sinon la vue entrante s'affiche déjà défilée.
  const mainRef = useRef<HTMLElement>(null);
  const [reservationCreateIntent, setReservationCreateIntent] = useState<{ nonce: number } | null>(null);
  const [vehicleCreateIntent, setVehicleCreateIntent] = useState<{ nonce: number } | null>(null);

  const userRole = user?.role as Role | undefined;
  const perms = userRole ? PERMISSIONS[userRole] : null;

  const NAV_ITEMS = ALL_NAV_ITEMS.filter(item => {
    if (!perms) return true;
    return perms.canView.includes(item.id);
  });

  const effectiveTab = perms && !perms.canView.includes(activeTab) ? "dashboard" : activeTab;
  const canCreateReservation = Boolean(perms?.canView.includes("reservations"));
  const canCreateVehicle = Boolean(perms?.canView.includes("vehicles"));
  const canUseQuickAdd = canCreateReservation || canCreateVehicle;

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

  // Menu compact du « + » : fermeture au toucher extérieur et à Échap.
  // L'ouverture place le focus sur la première action ; les flèches du clavier
  // permettent de passer d'une action à l'autre sans enfermer le focus.
  useEffect(() => {
    if (!quickAddOpen) return;

    const getMenuItems = () => Array.from(
      quickAddMenuRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? [],
    );
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (
        target instanceof Node &&
        (quickAddMenuRef.current?.contains(target) || quickAddTriggerRef.current?.contains(target))
      ) return;
      setQuickAddOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setQuickAddOpen(false);
        quickAddTriggerRef.current?.focus({ preventScroll: true });
        return;
      }

      if (!(event.target instanceof Node) || !quickAddMenuRef.current?.contains(event.target)) return;
      const items = getMenuItems();
      if (!items.length) return;
      const currentIndex = items.indexOf(document.activeElement as HTMLButtonElement);
      let nextIndex: number | null = null;
      if (event.key === "ArrowDown") nextIndex = (currentIndex + 1 + items.length) % items.length;
      if (event.key === "ArrowUp") nextIndex = (currentIndex - 1 + items.length) % items.length;
      if (event.key === "Home") nextIndex = 0;
      if (event.key === "End") nextIndex = items.length - 1;
      if (nextIndex !== null) {
        event.preventDefault();
        items[nextIndex]?.focus();
      }
    };
    const onFocusIn = (event: FocusEvent) => {
      const target = event.target;
      if (
        target instanceof Node &&
        (quickAddMenuRef.current?.contains(target) || quickAddTriggerRef.current?.contains(target))
      ) return;
      setQuickAddOpen(false);
    };

    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("focusin", onFocusIn);
    window.addEventListener("keydown", onKeyDown);
    const focusFrame = window.requestAnimationFrame(() => {
      (quickAddFirstActionRef.current ?? getMenuItems()[0])?.focus({ preventScroll: true });
    });

    return () => {
      window.cancelAnimationFrame(focusFrame);
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("focusin", onFocusIn);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [quickAddOpen]);

  // Remise en haut du scrollport à chaque changement d'onglet : sans cela la
  // vue entrante hérite du défilement de la vue quittée, puis la barre mobile
  // rebascule quand l'IntersectionObserver de son bloc titre se déclenche.
  // Placé dans un effet (et non dans `requestTab`) : `handleNavigate` est
  // passé en prop à des vues, donc la règle `react-hooks/refs` interdit d'y
  // lire une ref. Après le commit, la vue cible est déjà montée.
  useEffect(() => {
    mainRef.current?.scrollTo(0, 0);
  }, [effectiveTab]);

  const requestTab = (tab: Tab) => {
    // Bascule immédiate : l'en-tête, la barre du bas et la Sidebar (layout
    // partagé) restent en place ; la vue cible monte aussitôt et affiche
    // ses squelettes de chargement sur-le-champ.
    setActiveTab(tab);
  };

  const handleNavigate = (tab: Tab) => {
    // Navigation manuelle : tout pré-remplissage issu d'une recherche
    // précédente est effacé, sinon une ancienne recherche refiltrerait la
    // section à la prochaine visite.
    setSearchFocus(null);
    requestTab(tab);
    setSidebarOpen(false);
    setQuickAddOpen(false);
  };

  const createReservationForVehicle = (vehicleId: string) => {
    setFleetReservationIntent({ vehicleId, nonce: Date.now() });
    handleNavigate("reservations");
  };

  // Actions du menu de choix : la section cible ouvre son propre formulaire
  // de création dès son montage (mêmes composants et mêmes handlers que les
  // boutons desktop « Nouvelle réservation » / « Ajouter un véhicule »).
  const openReservationForm = () => {
    setReservationCreateIntent({ nonce: Date.now() });
    handleNavigate("reservations");
  };

  const openVehicleForm = () => {
    setVehicleCreateIntent({ nonce: Date.now() });
    handleNavigate("vehicles");
  };

  const openSidebar = () => {
    setQuickAddOpen(false);
    setSidebarOpen(true);
  };

  // Sélection dans la recherche globale : ouvre la section du résultat et
  // pré-remplit sa recherche interne (qui isole la fiche exacte).
  const handleSearchSelect = ({ tab, query }: SearchSelection) => {
    setSearchFocus({ tab, query, nonce: Date.now() });
    requestTab(tab);
    setSidebarOpen(false);
    setMobileSearchOpen(false);
    setQuickAddOpen(false);
  };

  const activeLabel = t(NAV_ITEMS.find((i) => i.id === effectiveTab)?.labelKey || "nav.dashboard");

  const renderBottomNavItem = (tab: Tab, labelKey: string, icon: AppIconName) => {
    if (!NAV_ITEMS.some((item) => item.id === tab)) {
      // Garde la place fixe sans afficher une destination interdite au rôle.
      return <span key={`${tab}-empty`} aria-hidden="true" className="min-h-11 min-w-0" />;
    }

    const isActive = effectiveTab === tab;
    const label = t(labelKey);
    return (
      <button
        key={tab}
        type="button"
        onClick={() => handleNavigate(tab)}
        aria-current={isActive ? "page" : undefined}
        className={cn(
          "flex min-h-11 min-w-0 w-full flex-col items-center justify-center gap-0.5 rounded-xl px-0.5 py-1 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-th-brand-text",
          isActive ? "text-th-brand-text dark:text-th-brand-text" : "text-text-faint dark:text-th-muted",
        )}
      >
        <AppIcon name={icon} size="md" tone={isActive ? "brand" : "neutral"} hoverTone="brand" />
        <span
          className={cn(
            // `bottom-nav-label` : étiquette fonctionnelle de la rangée du bas
            // — seul palier « petit » (12/16) autorisé sur mobile, cf. le bloc
            // « SYSTÈME MOBILE MATERIAL / APPLE » de globals.css.
            "bottom-nav-label max-w-full break-words text-[0.6875rem] leading-tight [overflow-wrap:anywhere]",
            isActive ? "font-semibold" : "font-medium",
          )}
        >
          {label}
        </span>
      </button>
    );
  };

  // Sections migrées vers l'en-tête unifié (AppHeader). Sur ces onglets,
  // la barre mobile ci-dessous se retire : AppHeader fournit la barre
  // (verre clair) ET le bloc titre, dans la zone de défilement.
  // La Navbar desktop reste ici, inchangée.
  const headerMigrated = [
    "dashboard", "vehicles", "reservations", "calendar", "clients", "blacklist",
    "invoices", "maintenance", "sinistres", "infractions", "tasrih", "settings", "audit",
  ].includes(effectiveTab);

  // Contrôles de la barre mobile de AppHeader — mêmes composants et mêmes
  // handlers que la navbar d'origine (recherche plein écran, cloche, avatar).
  // États visuels partagés avec la barre (un seul endroit : AppHeader).
  const headerChrome = {
    // Même titre que la bannière du module, lisible en entier à 360 px.
    title: effectiveTab === "tasrih" ? "Tasrih-Saeq" : activeLabel,
    onMenu: openSidebar,
    controls: (
      <>
        {/* Recherche mobile — icône qui ouvre un champ plein-bar. */}
        <button
          type="button"
          onClick={() => setMobileSearchOpen(true)}
          aria-label={t("header.open_search")}
          className={cn(
            "flex h-11 w-11 items-center justify-center rounded-full",
            HEADER_BAR_CONTROL,
          )}
        >
          <AppIcon name="search" size="md" />
        </button>

        {/* Centre de notifications — mêmes données et mêmes handlers. */}
        <NotificationsMenu
          onBrand
          onNavigate={(tab) => handleNavigate(tab as Tab)}
          className="h-11 w-11"
        />

        {/* Menu utilisateur — avatar seul sur la barre mobile. */}
        <UserMenu
          onBrand
          user={user}
          onUserChange={(u) => setUser((prev) => ({ ...prev, ...u }))}
          className="relative z-10"
        />
      </>
    ),
    // Champ de recherche mobile — remplace la barre à l'ouverture.
    // Même recherche globale que sur desktop ; pose claire pour la
    // lisibilité du champ, au-dessus de la barre.
    overlay: mobileSearchOpen ? (
      <div className="absolute inset-x-0 top-0 z-10 flex h-[calc(3.5rem+env(safe-area-inset-top,0px))] items-center gap-2 bg-th-surface/95 px-3 pt-[env(safe-area-inset-top,0px)] lg:hidden">
        <GlobalSearch
          autoFocus
          onSelect={handleSearchSelect}
          wrapperClassName="min-w-0 flex-1"
        />
        <Button
          variant="ghost"
          size="icon"
          className="h-11 w-11 shrink-0"
          onClick={() => setMobileSearchOpen(false)}
          aria-label={t("header.close_search")}
        >
          <AppIcon name="close" size="md" />
        </Button>
      </div>
    ) : null,
  };

  const renderTab = (tab: Tab) => (
    <>
      {tab === "dashboard" && <DashboardView onNavigate={handleNavigate} />}
      {tab === "vehicles" && <FleetManagementView initialSearch={searchFocus?.tab === "vehicles" ? searchFocus : undefined} onCreateReservation={createReservationForVehicle} createFormIntent={vehicleCreateIntent} onCreateFormIntentHandled={() => setVehicleCreateIntent(null)} />}
      {tab === "reservations" && <ReservationsView initialSearch={searchFocus?.tab === "reservations" ? searchFocus : undefined} createForVehicle={fleetReservationIntent} onCreateForVehicleHandled={() => setFleetReservationIntent(null)} createFormIntent={reservationCreateIntent} onCreateFormIntentHandled={() => setReservationCreateIntent(null)} />}
      {tab === "tasrih" && <TasrihView />}
      {tab === "calendar" && <CalendarView />}
      {tab === "maintenance" && <MaintenanceView />}
      {tab === "sinistres" && <SinistresView />}
      {tab === "clients" && <ClientsView focusClientId={deepLinkClientId} initialSearch={searchFocus?.tab === "clients" ? searchFocus : undefined} />}
      {tab === "invoices" && <InvoicesView initialSearch={searchFocus?.tab === "invoices" ? searchFocus : undefined} />}
      {tab === "blacklist" && <BlacklistView />}
      {tab === "settings" && <SettingsView />}
      {tab === "audit" && <AuditView />}
      {tab === "infractions" && <InfractionsView onNavigate={handleNavigate} />}
    </>
  );

  const renderedTabs = [effectiveTab];

  return (
    /* Coque plein viewport : seul le contenu défile (la feuille), l'en-tête
       et la barre latérale restent en place. Le canevas est LE fond de
       référence : tout le reste s'y définit par palier de ton.
       #F2F5FA = canevas gris-bleu très pâle (alias `--paper`), cartes
       blanches détachées par filet + ombre légère. */
    <div className="app-shell flex h-dvh overflow-hidden">
      {/* Sidebar mobile overlay */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15, ease: "easeOut" }}
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-40 bg-overlay lg:hidden"
          />
        )}
      </AnimatePresence>

      {/* Barre latérale — panneau clair (blanc chaud) : texte pierre, actif navy.
          Desktop : dans le flux (`lg:static`), repliée à 64 px (icônes seules)
          par défaut, dépliée à 240 px au clic sur le hamburger de l'en-tête ;
          une infobulle nomme chaque entrée en mode replié. Mobile : tiroir
          superposé piloté par `sidebarOpen`.
          ⚠️ Cascade Tailwind v4 : le repli hors écran vit uniquement sous `lg`
          (`max-lg:`), sinon il écrase la position desktop (cf. historique). */}
      <aside
        className={cn(
          "app-sidebar flex shrink-0 flex-col border-r border-white/10 bg-gradient-to-b from-[#0B1F4D] to-[#0A1633] transition-[width,transform] duration-200",
          "fixed inset-y-0 start-0 z-50 w-[85vw] max-w-[272px] shadow-[0_16px_40px_-16px_rgba(16,24,40,0.18)] dark:shadow-none",
          sidebarOpen
            ? "translate-x-0"
            : "max-lg:ltr:-translate-x-full max-lg:rtl:translate-x-full",
          "lg:static lg:z-auto lg:shadow-none lg:translate-x-0",
          sidebarCollapsed ? "lg:w-16" : "lg:w-60"
        )}
      >
        {/* Logo — 52 px sur mobile ; 64 px sur desktop, aligné sur la
            navbar h-16 (le drawer mobile garde sa hauteur d'origine). */}
        <div className={cn(
          "flex h-[52px] shrink-0 items-center gap-2 px-2 lg:h-16",
          sidebarCollapsed ? "lg:justify-center lg:px-0" : "lg:px-3"
        )}>
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-lg bg-th-surface/10 border border-white/10">
              <img src="/logo-agence.png" alt="AHMED RED CARS" className="h-full w-full object-cover" />
            </div>
            <div className={cn(sidebarCollapsed && "lg:hidden")}>
              <p className="text-[13px] font-extrabold leading-tight tracking-tight !text-white">
                AHMED<span className="!text-white"> RED </span>CARS
              </p>
              <p className="text-[11px] font-medium tracking-wide !text-white/60">Agence de location · Maroc</p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="ms-auto !text-white/70 hover:!text-white hover:!bg-th-surface/10 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          >
            <AppIcon name="close" size="sm" />
          </Button>
        </div>

        {/* Navigation — groupes discrets en minuscules */}
        <nav className="flex-1 overflow-y-auto px-2 py-2 scrollbar-thin">
          {(() => {
            const groups: string[] = [];
            NAV_ITEMS.forEach((item) => { if (!groups.includes(item.groupKey)) groups.push(item.groupKey); });
            return groups.map((group) => (
              <div key={group} className="mb-2 last:mb-0">
                <p className={cn("drawer-label px-2 pb-1 pt-1 !text-th-faint dark:!text-th-faint uppercase tracking-wider", sidebarCollapsed && "lg:hidden")}>{t(group)}</p>
                <div className="flex flex-col gap-1">
                {NAV_ITEMS.filter((i) => i.groupKey === group).map((item) => {
                  const isActive = effectiveTab === item.id;
                  const label = t(item.labelKey);
                  const badge = item.id === "maintenance" ? alertsCount : item.id === "infractions" ? infractionsCount : 0;
                  const button = (
                    <button
                      onClick={() => handleNavigate(item.id)}
                      aria-current={isActive ? "page" : undefined}
                      aria-label={label}
                      className={cn(
                        "group relative flex w-full items-center gap-2 rounded-lg border-s-2 px-2 py-2 text-[13px] transition-colors duration-150",
                        sidebarCollapsed && "lg:justify-center lg:px-0 lg:border-s-0",
                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1F4D] dark:focus-visible:ring-offset-[#080D18]",
                        isActive
                          ? "border-th-brand-text bg-th-brand font-semibold !text-white shadow-sm dark:shadow-none"
                          : "border-transparent font-medium !text-white/85 dark:!text-th-ink/85 hover:!bg-th-surface/10 hover:!text-white"
                      )}
                    >
                      <AppIcon
                        name={item.icon}
                        size="md"
                        tone="current"
                        hoverTone="current"
                        className={cn("shrink-0 transition-colors", isActive ? "!text-white" : "!text-white/85 dark:!text-th-ink/85 group-hover:!text-white")}
                      />
                      <span className={cn("flex-1 truncate text-start", sidebarCollapsed && "lg:hidden")}>{label}</span>
                      {badge > 0 && (
                        <span className={cn(
                          // Maintenance : compteur ROUGE AHMED RED (#D90429)
                          // qui pulse doucement — c'est le seul signal de la
                          // barre latérale qui appelle une action. Les autres
                          // compteurs (infractions) restent au navy de marque.
                          item.id === "maintenance"
                            ? "animate-pulse rounded-full bg-[#D90429] px-1.5 py-0.5 text-xs font-bold tabular-nums text-white motion-reduce:animate-none"
                            : "rounded-full bg-th-brand px-1.5 py-0.5 text-[11px] font-bold tabular-nums text-brand-foreground",
                          sidebarCollapsed && "lg:absolute lg:end-1 lg:top-1 lg:px-1 lg:py-px"
                        )}>{badge}</span>
                      )}
                    </button>
                  );
                  // Mode replié (desktop) : infobulle au survol — le tiroir
                  // mobile affiche toujours les libellés en clair.
                  if (!sidebarCollapsed) return <div key={item.id}>{button}</div>;
                  return (
                    <Tooltip key={item.id}>
                      <TooltipTrigger asChild>{button}</TooltipTrigger>
                      <TooltipContent side={dir === "rtl" ? "left" : "right"} sideOffset={8}>
                        {label}
                      </TooltipContent>
                    </Tooltip>
                  );
                })}
                </div>
              </div>
            ));
          })()}
        </nav>

        {/* Préférences d'affichage — mobile uniquement (langue et thème
            vivent dans le drawer ; l'en-tête mobile ne garde que
            menu · titre · cloche · avatar). */}
        <div className="mt-2 px-4 py-3 lg:hidden" aria-label={t("header.preferences")}>
          <p className="drawer-label px-0 pb-2 !text-th-faint dark:!text-th-faint uppercase tracking-wider">{t("header.preferences")}</p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLang(lang === "fr" ? "ar" : "fr")}
              className="flex h-11 min-w-0 flex-1 items-center gap-2.5 rounded-xl px-2 text-sm font-medium !text-white/85 dark:!text-th-ink/85 transition-colors hover:!bg-th-surface/10 hover:!text-white"
            >
              <AppIcon name="language" size="md" tone="current" className="shrink-0 !text-white/85 dark:!text-th-ink/85" />
              <span className="flex-1 truncate text-start">{t("drawer.language")}</span>
              <span className="rounded-full bg-th-surface px-2 py-0.5 text-[11px] font-semibold text-[#0B1F4D] dark:bg-th-raised dark:text-th-ink">
                {lang === "fr" ? "AR" : "FR"}
              </span>
            </button>
            <div className="flex h-11 items-center rounded-lg px-1">
              <ThemeToggle className="!text-white/80 hover:!text-white hover:!bg-th-surface/10" />
            </div>
          </div>
        </div>

        {/* Déconnexion toujours accessible, y compris sur mobile (le menu
            utilisateur du bandeau reste le chemin principal). */}
        <div className="p-2">
          <LogoutButton
            className={cn(sidebarCollapsed && "lg:w-10 lg:gap-0 lg:px-0")}
            labelClassName={cn(sidebarCollapsed && "lg:hidden")}
          />
        </div>
      </aside>

      {/* Main content — la barre latérale desktop est dans le flux :
          cette colonne prend tout l'espace restant (80-85 % de l'écran).
          Le fournisseur ci-dessous alimente la barre mobile de AppHeader
          (titre, tiroir, recherche, cloche, avatar) dans les vues migrées. */}
      <AppHeaderChromeProvider value={headerChrome}>
      <div className="flex h-dvh min-w-0 flex-1 flex-col overflow-hidden">
        {/* Navbar desktop +, le temps de la migration, barre mobile des
            onglets non migrés.
            Desktop (≥ lg) — barre claire unifiée : 64 px, verre blanc
            bg-th-surface/80 + flou, filet #E2E8F0, texte #0F172A / #64748B ;
            hamburger (replier/déplier) · fil d'ariane + recherche à gauche ·
            notifications + langue + thème + avatar à droite.
            Mobile (< lg) — onglets NON migrés : ancienne barre claire
            52 px (menu · titre · recherche · cloche · avatar), inchangée ;
            onglets MIGRÉS : retirée — AppHeader
            fournit la barre ET le bloc titre dans la zone de
            défilement. */}
        <header
          className={cn(
            "sticky top-0 z-30 flex shrink-0 items-center gap-2 px-4 py-2",
            // Desktop : verre blanc, filet #E2E8F0, focus bleu #2563EB.
            "lg:h-16 lg:border-b lg:border-th-line lg:bg-th-surface/80 lg:bg-none lg:shadow-none lg:backdrop-blur-md lg:focus-visible:ring-2 lg:focus-visible:ring-th-brand-text dark:lg:border-surface-card-hover dark:lg:bg-surface-sheet/80",
            headerMigrated
              ? // Migré : la barre mobile vit dans AppHeader (la vue).
                "max-lg:hidden"
              : // Non migré : ancienne barre mobile claire, inchangée.
                "h-[52px] border-b border-th-line bg-gradient-to-r from-th-brand-soft via-th-app to-th-surface shadow-sm dark:shadow-none dark:border-surface-card-hover dark:from-surface-sheet dark:via-surface-sheet dark:to-surface-sheet",
          )}
        >
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 lg:hidden"
            onClick={openSidebar}
            aria-label={t("nav.more")}
          >
            <AppIcon name="menu" size="md" />
          </Button>

          {/* Hamburger desktop : replie / déplie la barre latérale */}
          <Button
            variant="ghost"
            size="icon"
            className="hidden h-8 w-8 lg:inline-flex"
            onClick={() => setSidebarCollapsed((v) => !v)}
            aria-label={sidebarCollapsed ? t("header.expand_sidebar") : t("header.collapse_sidebar")}
            aria-expanded={!sidebarCollapsed}
            title={sidebarCollapsed ? t("header.expand_sidebar") : t("header.collapse_sidebar")}
          >
            <AppIcon name="menu" size="md" />
          </Button>

          {/* Titre de la page — mobile */}
          <p className="h-data-1 min-w-0 flex-1 truncate lg:hidden">{activeLabel}</p>

          {/* Fil d'ariane discret — desktop uniquement */}
          <div className="hidden items-center gap-1.5 text-[13px] text-muted-foreground lg:flex">
            <span className="font-medium text-foreground/70">AHMED RED CARS</span>
            <AppIcon name="chevron-right" size="sm" />
            <span className="font-semibold text-foreground">{activeLabel}</span>
          </div>

          {/* Recherche globale — véhicules, clients, réservations, factures.
              Un résultat choisi ouvre la section et pré-remplit sa recherche. */}
          <GlobalSearch
            onSelect={handleSearchSelect}
            wrapperClassName="hidden w-[280px] shrink-0 md:block lg:ms-2"
          />

          <div className="flex flex-1 items-center justify-end gap-1.5 md:flex-none">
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
            <div className="absolute inset-x-0 top-0 z-40 flex h-[52px] items-center gap-2 bg-th-surface/95 px-3 sm:hidden">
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

        {/* === ZONE DE CONTENU ===
            Elle prend tout l'espace restant (flex-1) et défile EN ELLE-MÊME :
            l'en-tête et la barre latérale ne bougent jamais. Densité compacte
            (`p-3`) : la zone de données utile couvre 80-85 % de l'écran.
            Sur mobile, le bas dégage la barre de navigation inférieure. */}
        <main
          ref={mainRef}
          className={cn(
            "relative min-h-0 min-w-0 flex-1 overflow-auto p-3 pb-[calc(8rem+env(safe-area-inset-bottom,0px))] lg:pb-3",
            // La barre mobile partagée est le premier enfant de ce scrollport.
            // Aucun padding haut sur les vues migrées : elle reste collée au
            // bord de la zone de défilement, comme avant.
            headerMigrated && "max-lg:pt-0",
            // Sombre : fond bg-app (th-app) sur le Tableau de bord ; les
            // autres onglets gardent leur fond sombre d'origine.
            effectiveTab === "dashboard" ? "dark:bg-th-app" : "dark:bg-surface-canvas",
            // Fond mobile #F6F8FB pour le Tableau de bord, la Flotte, la
            // Maintenance, les Clients et les Sinistres ; les autres onglets et le
            // desktop gardent leur fond d'origine.
            (effectiveTab === "dashboard" ||
              effectiveTab === "vehicles" ||
              effectiveTab === "maintenance" ||
              effectiveTab === "clients" ||
              effectiveTab === "sinistres") &&
              "max-lg:bg-th-app",
          )}
        >
          <AppHeaderMobileBar />
          {renderedTabs.map((tab) => (
            <motion.div
              key={tab}
              // Aucun fondu depuis 0 : `initial={false}` rend la vue
              // directement à son état final. L'ancienne vue est démontée
              // dans le même commit — un départ à opacity 0 laissait voir le
              // fond nu de `main` pendant 100 ms (effet de clignotement).
              initial={false}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.1, ease: "easeOut" }}
              className="min-w-0"
            >
              {renderTab(tab)}
            </motion.div>
          ))}
        </main>

        {/* Pied de page minimal — 24 px, une ligne centrée. */}
        <footer className="hidden shrink-0 py-1 text-center text-[10px] leading-4 text-th-muted lg:block">
          AHMED RED CARS · {t("nav.tva")}
        </footer>
      </div>
      </AppHeaderChromeProvider>

      {/* === Navigation du bas — mobile uniquement ===
          Cinq emplacements fixes : tableau de bord · flotte · ajout ·
          réservations · clients. Le menu latéral garde toutes les autres
          destinations ; aucun lien n'est dupliqué dans cette barre. */}
      <nav
        aria-label={t("nav.mobile")}
        className={cn(
          "bottom-nav-safe fixed inset-x-0 bottom-0 z-40 border-t border-th-line bg-th-surface lg:hidden grid min-h-16 grid-cols-5 items-stretch gap-0 px-1 pt-1",
          quickAddOpen && "z-[60]",
        )}
      >
        {renderBottomNavItem("dashboard", "nav.dashboard", "dashboard")}
        {renderBottomNavItem("vehicles", "nav.fleet", "fleet")}

        {/* Le bouton reste flottant et rond ; son libellé demeure visible
            sous l'icône, y compris lorsque le menu est ouvert. */}
        {canUseQuickAdd ? (
          <button
            ref={quickAddTriggerRef}
            type="button"
            onClick={() => setQuickAddOpen((open) => !open)}
            aria-label={quickAddOpen ? t("common.close") : t("quickadd.trigger")}
            aria-haspopup="menu"
            aria-expanded={quickAddOpen}
            aria-controls={quickAddOpen ? "quick-add-menu" : undefined}
            className="flex min-h-11 min-w-0 w-full flex-col items-center justify-center gap-0.5 rounded-xl px-0.5 py-1 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-th-brand-text"
          >
            <span className="relative -top-1.5 flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-th-brand text-brand-foreground transition-colors hover:bg-brand-hover dark:bg-th-brand dark:text-white dark:hover:bg-th-brand">
              <AppIcon name={quickAddOpen ? "close" : "add"} size="lg" tone="current" />
            </span>
            <span className="max-w-full break-words text-[0.6875rem] leading-tight text-th-muted [overflow-wrap:anywhere] dark:text-th-muted">
              {quickAddOpen ? t("common.close") : t("quickadd.trigger")}
            </span>
          </button>
        ) : (
          <span aria-hidden="true" className="min-h-11 min-w-0" />
        )}

        {renderBottomNavItem("reservations", "nav.reservations", "reservation")}
        {renderBottomNavItem("clients", "nav.clients", "clients")}

        {/* Menu compact, ancré juste au-dessus de la barre ; il reste dans
            l'écran et s'adapte à la hauteur du téléphone et au texte agrandi. */}
        <AnimatePresence initial={false}>
          {quickAddOpen && (
            <motion.div
              ref={quickAddMenuRef}
              key="quick-add-menu"
              id="quick-add-menu"
              role="menu"
              aria-label={t("quickadd.title")}
              initial={{ opacity: 0, y: 8, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.97 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
              className="absolute bottom-[calc(100%+0.75rem)] left-1/2 z-10 max-h-[calc(100dvh-8rem)] w-[calc(100vw-1.5rem)] max-w-[19rem] -translate-x-1/2 overflow-y-auto overscroll-contain rounded-2xl border border-th-line bg-th-surface p-3 shadow-xl dark:bg-th-raised dark:shadow-none lg:hidden"
            >
              <div className={cn("grid gap-2", canCreateReservation && canCreateVehicle ? "grid-cols-2" : "grid-cols-1")}>
                {canCreateReservation && (
                  <button
                    ref={canCreateReservation ? quickAddFirstActionRef : undefined}
                    type="button"
                    role="menuitem"
                    onClick={openReservationForm}
                    className="flex min-h-[4.5rem] min-w-11 w-full flex-col items-center justify-center gap-1 rounded-xl border border-th-line px-2 py-2 text-center text-th-ink transition-colors hover:bg-th-brand-soft active:bg-th-brand-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-th-brand-text dark:text-th-ink dark:hover:bg-th-brand-soft dark:active:bg-th-brand-soft"
                  >
                    <AppIcon name="calendar-add" size="md" tone="brand" />
                    <span className="max-w-full break-words text-[0.75rem] font-semibold leading-tight [overflow-wrap:anywhere]">
                      {t("quickadd.reservation.title")}
                    </span>
                  </button>
                )}
                {canCreateVehicle && (
                  <button
                    ref={!canCreateReservation ? quickAddFirstActionRef : undefined}
                    type="button"
                    role="menuitem"
                    onClick={openVehicleForm}
                    className="flex min-h-[4.5rem] min-w-11 w-full flex-col items-center justify-center gap-1 rounded-xl border border-th-line px-2 py-2 text-center text-th-ink transition-colors hover:bg-th-brand-soft active:bg-th-brand-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-th-brand-text dark:text-th-ink dark:hover:bg-th-brand-soft dark:active:bg-th-brand-soft"
                  >
                    <span className="relative flex h-6 w-6 shrink-0 items-center justify-center text-th-brand-text dark:text-th-brand-text" aria-hidden="true">
                      <AppIcon name="fleet" size="md" tone="current" />
                      <span className="absolute -bottom-1 -end-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-th-brand text-white ring-2 ring-th-surface dark:ring-th-raised">
                        <AppIcon name="add" size="sm" tone="current" style={{ width: 10, height: 10 }} />
                      </span>
                    </span>
                    <span className="max-w-full break-words text-[0.75rem] font-semibold leading-tight [overflow-wrap:anywhere]">
                      {t("quickadd.vehicle.title")}
                    </span>
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      <Toaster />
    </div>
  );
}
