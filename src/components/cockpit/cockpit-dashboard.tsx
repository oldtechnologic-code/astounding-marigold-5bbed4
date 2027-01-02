"use client";

import type { CockpitDestination } from "./cockpit-app";
import type { AvailabilityDates } from "@/lib/rental-availability";
import * as React from "react";
import { CaretRight } from "@phosphor-icons/react";
import { CalendarDays, ChevronDown, ChevronRight, CircleCheck, ClipboardCheck, MessageCircle, Phone, RotateCcw, Search, SlidersHorizontal, TriangleAlert, UserRound, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import * as ActionPopover from "@radix-ui/react-popover";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { DispatchTicket } from "./dispatch-ticket";
import { Amount, LinkAction } from "@/components/shared/semantic-colors";
import { DashboardLoading } from "./dashboard-loading";
import { ErrorState } from "./ck-primitives";
import { DashboardVehicle, type DashboardVehiclePhoto } from "./dashboard-vehicle";
import type { PlanningVehicle } from "@/lib/cockpit/fleet-planning";
import { FleetPlanning } from "./fleet-planning";
import { InstrumentPixels } from "./instrument-pixels";
import { ACTION_PROBLEM, PRIORITY_LABEL, ActionItem, FleetSplit, KPI_DEFINITION, actionTiming, formatMovementAge } from "./dashboard-components";
import { MovementScale, CollectionStatement } from "./operations-instruments";
import { CountHistory, PeriodComparison } from "./reading-charts";
import { DailyRevenue } from "./daily-revenue";
import { WorkspaceIndex } from "./workspace-index";
import "./workspace.css";
import "./pilot/pilot.css";
import "./operational-panels.css";
/* Finition premium : dernière couche, après toutes les autres. */
import "./premium.css";
import "./aurora.css";
import { PilotKpis } from "./pilot/pilot-top";
import type { ChartPresentation } from "./chart-motion";
import { FinanceSummary } from "./finance-summary";
import { dashboardAttention } from "@/lib/cockpit/dashboard-attention";
import { AttentionBrief } from "./attention-brief";
import { DispatchHero } from "./dispatch-hero";
import { MobileHeroReturn } from "./mobile-hero-return";
import { heroReturn } from "@/lib/cockpit/hero-return";
import { BillingQueue } from "./billing-queue";
import { whatsappLink } from "@/lib/cockpit/contact-links";
import { ajouterJours, cleJour, dateDuJourMaroc, jourCivilMaroc } from "@/lib/date-maroc";
import type {
  ActionItemData,
  ActionKind,
  DashboardPeriodKey,
  DashboardSnapshot,
  FleetSlice,
  Locale,
  MovementRow,
} from "@/lib/cockpit/dashboard-types";
import { dashboardPeriod, parseDashboardPeriod } from "@/lib/cockpit/dashboard-period";
import {
  updateDashboardUrl,
  useDashboardUrl,
  type DashboardActionFilter,
  type DashboardMovementTab,
} from "@/lib/cockpit/dashboard-url";
import {
  formatCount,
  formatMAD,
  localized,
  sortActions,
  splitClientName,
} from "@/lib/cockpit/dashboard-cockpit";

let lowerPanelsPresented = false;

function useLowerPanelEntrance(ready: boolean) {
  const [entering, setEntering] = React.useState(false);
  React.useEffect(() => {
    if (!ready || lowerPanelsPresented) return;
    const frame = window.requestAnimationFrame(() => {
      if (lowerPanelsPresented) return;
      lowerPanelsPresented = true;
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) setEntering(true);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [ready]);
  React.useEffect(() => {
    if (!entering) return;
    const timer = window.setTimeout(() => setEntering(false), 460);
    return () => window.clearTimeout(timer);
  }, [entering]);
  return entering && ready;
}

const tr = (record: Record<Locale, string>, lang: Locale) => record[lang] ?? record.fr;

function normalizeSearch(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

const ACTION_CATEGORIES: readonly { id: DashboardActionFilter; label: Record<Locale, string>; kinds?: ActionKind[] }[] = [
  { id: "critical", label: { fr: "Critiques", ar: "حرجة" } },
  { id: "late", label: { fr: "Départs et retours", ar: "الانطلاق والإرجاع" }, kinds: ["late_departure", "late_return"] },
  { id: "unpaid", label: { fr: "Impayés", ar: "غير مؤداة" }, kinds: ["unpaid"] },
  { id: "due", label: { fr: "Conformité", ar: "الامتثال" }, kinds: ["document", "infraction", "claim"] },
  { id: "maintenance", label: { fr: "Atelier", ar: "الورشة" }, kinds: ["maintenance"] },
];

const ACTION_URGENCIES: readonly { id: DashboardActionFilter; label: Record<Locale, string> }[] = [
  { id: "all", label: { fr: "Tous", ar: "الكل" } },
  { id: "urgent", label: { fr: "Critiques et urgentes", ar: "حرجة وعاجلة" } },
  { id: "watch", label: { fr: "À surveiller", ar: "للمتابعة" } },
];

function matchesAction(item: ActionItemData, filter: string) {
  if (filter === "all") return true;
  if (filter === "urgent") return item.severity !== "medium";
  if (filter === "watch") return item.severity === "medium";
  if (filter === "critical") return item.severity === "critical";
  return ACTION_CATEGORIES.some((category) => category.id === filter && category.kinds?.includes(item.kind));
}

const MOVEMENT_TABS = {
  timeline: { fr: "Chronologie", ar: "التسلسل الزمني" },
  departures: { fr: "Départs", ar: "المغادرات" },
  returns: { fr: "Retours", ar: "العودات" },
  overdueReturns: { fr: "Retours en retard", ar: "الإرجاعات المتأخرة" },
};
type MovementTab = DashboardMovementTab;
const movementTabs = Object.keys(MOVEMENT_TABS) as MovementTab[];

const ACTION_LIMIT = 4;
/** En dessous, filtrer la liste n'apporte rien : elle tient d'un coup d'œil. */
const FILTER_THRESHOLD = 3;
const MOVEMENT_LIMIT = 6;
const mobileQuery = "(max-width: 600px)";
function subscribeMobile(onChange: () => void) {
  const media = window.matchMedia(mobileQuery);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}
function mobileSnapshot() { return window.matchMedia(mobileQuery).matches; }
function serverMobileSnapshot() { return false; }
const PERIOD_KEYS: DashboardPeriodKey[] = ["month", "previous", "week"];

function focusRegisterAction(list: HTMLUListElement | null, actionId: string) {
  const row = Array.from(list?.children ?? []).find((element) => element.getAttribute("data-action-id") === actionId);
  const button = row?.querySelector<HTMLButtonElement>(".queue-open") ?? row?.querySelector<HTMLButtonElement>(".inbox-summary");
  if (!button) return false;
  button.focus({ preventScroll: true });
  button.scrollIntoView({ block: "center", behavior: "instant" });
  return true;
}

function QueueMessage({ title, hint, clear }: { title: string; hint?: string; clear?: boolean }) {
  return <div role="status" className="queue-message" data-clear={clear || undefined}>
    {clear ? <ClipboardCheck size={48} strokeWidth={1.25} aria-hidden="true" /> : <Search size={20} aria-hidden="true" />}
    <div><strong>{title}</strong>{hint && <p>{hint}</p>}</div>
  </div>;
}

export function CockpitDashboard({
  snapshot,
  lang,
  loading,
  error,
  financeDetail, onFinances, onSummary,
  onRetry,
  onNewReservation,
  onReserveVehicle,
  onNavigate,
  onAction,
  canNavigate,
  onFleetStatus,
  onAvailabilitySearch,
  onMovementAction, onOpenReservation,
  onRefresh,
  stale,
  refreshing,
}: {
  snapshot: DashboardSnapshot;
  lang: Locale;
  loading?: boolean;
  error?: boolean;
  financeDetail?: boolean; onFinances: () => void; onSummary: () => void;
  onRetry?: () => void;
  onNewReservation?: () => void;
  /** Création pré-remplie depuis le planning (véhicule + dates). */
  onReserveVehicle?: (vehicleId: string, dates?: AvailabilityDates) => void;
  onNavigate: (tab: string, destination?: CockpitDestination) => void;
  onAction: (item: ActionItemData) => void;
  canNavigate: (tab: string) => boolean;
  onFleetStatus: (status: FleetSlice["id"]) => void;
  onAvailabilitySearch?: (dates: AvailabilityDates) => void;
  onMovementAction: (row: MovementRow) => void;
  onOpenReservation: (id: string) => void;
  onRefresh?: () => void;
  refreshing?: boolean;
  stale?: boolean;
}) {
  const urlState = useDashboardUrl();
  const movementTab = urlState.movements;
  const todayOnly = urlState.today;
  const actionTab = urlState.actions;
  const [hoveredMovement, setHoveredMovement] = React.useState<MovementRow>();
  const [focusedMovement, setFocusedMovement] = React.useState<MovementRow>();
  const [actionQuery, setActionQuery] = React.useState("");
  const [planningVehicles, setPlanningVehicles] = React.useState<readonly PlanningVehicle[]>([]);
  const [agendaOpen, setAgendaOpen] = React.useState(() => movementTab !== "timeline" || !todayOnly);
  const [movementSearchOpen, setMovementSearchOpen] = React.useState(false);
  const [movementQuery, setMovementQuery] = React.useState("");
  const [actionsExpanded, setActionsExpanded] = React.useState(false);
  const [movementsExpanded, setMovementsExpanded] = React.useState(false);
  const [billing, setBilling] = React.useState(false);
  const lowerEntry = useLowerPanelEntrance(!loading && !error && !financeDetail);
  const financialPresentation = React.useRef<ChartPresentation>(null);
  const billingReturnFocus = React.useRef<HTMLElement | null>(null);
  const collapseActionsRef = React.useRef<HTMLButtonElement | null>(null);
  const actionListRef = React.useRef<HTMLUListElement>(null);
  const pendingActionFocus = React.useRef<string>(null);
  const actionSearchRef = React.useRef<HTMLInputElement>(null);
  const [actionFiltersOpen, setActionFiltersOpen] = React.useState(false);
  const isMobile = React.useSyncExternalStore(subscribeMobile, mobileSnapshot, serverMobileSnapshot);
  const filterTitleRef = React.useRef<HTMLHeadingElement>(null);
  React.useEffect(() => {
    const media = window.matchMedia(mobileQuery);
    const close = () => setActionFiltersOpen(false);
    media.addEventListener("change", close);
    return () => media.removeEventListener("change", close);
  }, []);
  const movementSearchRef = React.useRef<HTMLInputElement>(null);
  const now = React.useMemo(() => new Date(snapshot.now), [snapshot.now]);

  const periodKey = parseDashboardPeriod(snapshot.period.key ?? null);
  const periodLabels = React.useMemo(
    () => PERIOD_KEYS.map((key) => ({ key, label: dashboardPeriod(now, key).period.label[lang] })),
    [now, lang],
  );
  const revenue = canNavigate("reservations") ? snapshot.kpis.find((kpi) => kpi.id === "revenue") : undefined;
  const revenueCompare = revenue?.compareLabel;

  const canSeeMovements = canNavigate("reservations");
  const canSeeMovementDetails = canSeeMovements && canNavigate("vehicles") && canNavigate("clients");
  const actions = React.useMemo(() => sortActions(snapshot.actions.filter(item =>
    canNavigate(item.target) && (item.kind !== "late_return" || canSeeMovementDetails))), [snapshot.actions, canNavigate, canSeeMovementDetails]);
  const { returns, departures } = snapshot.movements;

  const normalizedActionQuery = normalizeSearch(actionQuery);
  const filteredActions = actions.filter((item) => {
    if (!matchesAction(item, actionTab)) return false;
    if (!normalizedActionQuery) return true;
    const haystack = normalizeSearch(
      [
        localized(item.title, lang),
        localized(item.detail, lang),
        ACTION_PROBLEM[item.kind][lang],
        PRIORITY_LABEL[item.severity][lang],
        actionTiming(item, lang) ?? "",
        item.amount != null ? String(item.amount) : "",
        item.kind,
      ].join(" "),
    );
    return haystack.includes(normalizedActionQuery);
  });
  const remainingActions = filteredActions.length - ACTION_LIMIT;
  const visibleActionCount = actionsExpanded ? filteredActions.length : Math.min(filteredActions.length, ACTION_LIMIT);
  const visibleActions = filteredActions.slice(0, actionsExpanded ? undefined : ACTION_LIMIT);
  const hasActiveActionFilters = actionTab !== "all" || normalizedActionQuery.length > 0;
  const category = ACTION_CATEGORIES.find((option) => option.id === actionTab);
  const actionCount = (filter: string) => formatCount(actions.filter((item) => matchesAction(item, filter)).length);
  const hasActionWarning = snapshot.warnings?.some((key) => key.startsWith("actions."));
  const hasActionSources = ["reservations", "vehicles", "invoices", "maintenance", "infractions", "sinistres"].some(canNavigate);
  const canLoadPlanning = ["vehicles", "reservations", "clients"].every(canNavigate);
  const photosByPlate = new Map(canLoadPlanning && snapshot.source === "live" ? planningVehicles.map(vehicle => [vehicle.plate, vehicle]) : []);
  React.useEffect(() => { if (agendaOpen && movementSearchOpen) movementSearchRef.current?.focus(); }, [agendaOpen, movementSearchOpen]);
  const includesOverdue = movementTab === "overdueReturns" || (!todayOnly && movementTab !== "departures");
  const hasMovementWarning = snapshot.warnings?.some(
    (key) =>
      (key === "movements.departures" && (movementTab === "departures" || movementTab === "timeline")) ||
      (key === "movements.returns" && (movementTab === "returns" || movementTab === "timeline")) ||
      (key === "movements.overdueReturns" && includesOverdue),
  );
  const overdueRows = returns.filter((row) => row.offsetDays < 0).sort((a, b) => a.at.localeCompare(b.at));
  const todayReturns = returns.filter((row) => row.offsetDays === 0);
  const todayRows = (
    movementTab === "timeline"
      ? [...departures, ...todayReturns]
      : movementTab === "returns"
        ? [...todayReturns]
        : movementTab === "departures"
          ? [...departures]
          : []
  ).sort((a, b) => a.at.localeCompare(b.at));
  const baseMovements = includesOverdue ? [...todayRows, ...overdueRows] : todayRows;
  const normalizedMovementQuery = normalizeSearch(movementQuery);
  const movements = normalizedMovementQuery
    ? baseMovements.filter((row) =>
        normalizeSearch(
          [row.vehicle, row.plate, row.client, tr(row.status.label, lang), row.lateLabel ?? ""].join(" "),
        ).includes(normalizedMovementQuery),
      )
    : baseMovements;
  const movementTabCounts: Record<MovementTab, number> = {
    timeline: departures.length + todayReturns.length + (todayOnly ? 0 : overdueRows.length),
    departures: departures.length,
    returns: todayReturns.length + (todayOnly ? 0 : overdueRows.length),
    overdueReturns: overdueRows.length,
  };
  const hasActiveMovementFilters =
    movementTab !== "timeline" || !todayOnly || normalizedMovementQuery.length > 0;
  const totalAvailableMovements = departures.length + returns.length;

  const dayCounts = snapshot.todayCounts;
  const expectedToday =
    movementTab === "departures"
      ? dayCounts?.departures
      : movementTab === "returns"
        ? dayCounts?.returns
        : movementTab === "timeline" && dayCounts?.departures != null && dayCounts.returns != null
          ? dayCounts.departures + dayCounts.returns
          : null;
  const partialToday = expectedToday != null && expectedToday > todayRows.length;
  const overdue = snapshot.kpis.find((kpi) => kpi.id === "active")?.overdueCount;
  const partialOverdue = includesOverdue && overdue != null && overdue > overdueRows.length;

  const selectActionTab = (tab: DashboardActionFilter) => {
    if (tab === actionTab) return;
    updateDashboardUrl({ actions: tab }, { replace: true });
    setActionsExpanded(false);
  };
  const resetActionFilters = () => {
    setActionQuery("");
    setActionsExpanded(false);
    updateDashboardUrl({ actions: "all" }, { replace: true });
    setActionFiltersOpen(true);
    actionSearchRef.current?.focus();
  };
  React.useEffect(() => {
    if (pendingActionFocus.current && focusRegisterAction(actionListRef.current, pendingActionFocus.current)) {
      pendingActionFocus.current = null;
    }
  }, [actionTab, actionQuery, actionsExpanded]);

  React.useLayoutEffect(() => {
    if (actionsExpanded || !collapseActionsRef.current) return;
    collapseActionsRef.current.scrollIntoView({ block: "nearest", behavior: "instant" });
    collapseActionsRef.current = null;
  }, [actionsExpanded]);

  const locateAction = (item: ActionItemData) => {
    if (focusRegisterAction(actionListRef.current, item.id)) return;
    // La recherche ou un filtre peut masquer le premier dossier de la file.
    pendingActionFocus.current = item.id;
    setActionQuery("");
    if (!matchesAction(item, actionTab)) selectActionTab("all");
    setActionsExpanded(true);
  };

  const selectMovementTab = (tab: MovementTab) => {
    if (tab === movementTab) return;
    setHoveredMovement(undefined);
    setFocusedMovement(undefined);
    updateDashboardUrl({ movements: tab }, { replace: true });
    setMovementsExpanded(false);
  };
  const setTodayOnly = (checked: boolean) => {
    updateDashboardUrl({ today: checked }, { replace: true });
    setMovementsExpanded(false);
  };
  const resetMovementFilters = () => {
    setMovementQuery("");
    setHoveredMovement(undefined);
    setFocusedMovement(undefined);
    setMovementsExpanded(false);
    updateDashboardUrl({ movements: "timeline", today: true }, { replace: true });
    (movementSearchRef.current ?? document.getElementById("ck-tab-timeline"))?.focus();
  };

  const today = jourCivilMaroc(now);
  const todayKey = cleJour(today);
  const yesterdayKey = cleJour(ajouterJours(today, -1));
  const movementDate = new Intl.DateTimeFormat(lang === "fr" ? "fr-MA" : "ar-MA", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "Africa/Casablanca",
  });
  const dayKey = (row: MovementRow) => cleJour(jourCivilMaroc(new Date(row.at)));

  const snapshotClock = new Intl.DateTimeFormat(lang === "fr" ? "fr-MA" : "ar-MA", {
    hour: "2-digit", minute: "2-digit", timeZone: "Africa/Casablanca",
  }).format(now);
  const renderMovements = (items: MovementRow[], previous?: MovementRow) => (
    <ol className="shift-timeline">
      {items.map((row, index) => {
        const before = items[index - 1] ?? previous;
        const key = dayKey(row);
        return (
          <React.Fragment key={`${row.kind}:${row.id}`}>
            {(!before || dayKey(before) !== key) && (
              <li className="shift-timeline-day">
                <h3>
                  {key === todayKey ? (
                    lang === "fr" ? "Aujourd’hui" : "اليوم"
                  ) : key === yesterdayKey ? (
                    lang === "fr" ? "Hier" : "أمس"
                  ) : (
                    <time dateTime={key}>{movementDate.format(new Date(row.at))}</time>
                  )}
                </h3>
              </li>
            )}
            {before && dayKey(before) === todayKey && key === todayKey
              && new Date(before.at) < now && new Date(row.at) >= now && (
                <li className="shift-now"><time dateTime={snapshot.now}>{snapshotClock}</time>
                  {lang === "fr" ? "À l’actualisation" : "وقت التحديث"}
                </li>
              )}
            <ActivityRow row={row} photo={photosByPlate.get(row.plate)} lang={lang} onAction={selected => { setAgendaOpen(false); onMovementAction(selected); }} />
          </React.Fragment>
        );
      })}
    </ol>
  );

  const invoiceRows = actions
    .filter((action) => action.kind === "unpaid")
    .sort((a, b) => (a.invoiceDueInDays ?? Number.MAX_SAFE_INTEGER) - (b.invoiceDueInDays ?? Number.MAX_SAFE_INTEGER));
  const isLive = snapshot.source === "live";
  // L'API plafonne cet aperçu à 8 dossiers : au-delà, le total exact est inconnu.
  const lateDepartureCount = actions.filter(action => action.kind === "late_departure").length;
  const lateDepartures = !isLive || snapshot.warnings?.includes("actions.late_departure") ? undefined
    : lateDepartureCount >= 8 ? "8+" : formatCount(lateDepartureCount);

  const attention = dashboardAttention({ ...snapshot, actions }, canSeeMovementDetails);
  const linkedReturn = canSeeMovementDetails && attention && "action" in attention && attention.action.kind === "late_return"
    ? returns.find(row => `ret-${row.id}` === attention.action.id)
    : undefined;
  const attentionMovement = attention && "action" in attention ? [...departures, ...returns].find(row =>
    attention.action.id === `${row.kind === "departure" ? "dep" : "ret"}-${row.id}`) : undefined;
  const nextHeroReturn = canSeeMovementDetails && !stale ? heroReturn(snapshot) : undefined;
  const todayHeading = <h2 className="home-section-title home-section-title-first">{lang === "fr" ? "Aujourd’hui" : "اليوم"}</h2>;
  const hero = <DispatchHero snapshot={snapshot} lang={lang} mobile={isMobile} canViewFleet={canNavigate("vehicles")}
    onNew={canNavigate("reservations") ? onNewReservation : undefined}
    onRefresh={onRefresh ?? (error ? onRetry : undefined) ?? (isLive ? undefined : () => window.location.reload())}
    pending={loading || refreshing} stale={stale} loading={loading} error={error} showMovements={canSeeMovementDetails} onOpenMovement={onMovementAction}
    mobileReturn={!loading && !error && nextHeroReturn && !isMobile && !actions.some(action => action.kind === "late_return" && (action.recordId === nextHeroReturn.id || action.id === `ret-${nextHeroReturn.id}`)) ? <MobileHeroReturn row={nextHeroReturn} now={snapshot.now} lang={lang} onOpen={onMovementAction} /> : undefined}
    attention={!loading && !error && attention ? <AttentionBrief attention={attention} now={snapshot.now} movement={attentionMovement} linkedReturn={linkedReturn} summaryOnly={attention.kind === "movement" || visibleActions.some(item => "action" in attention && item.id === attention.action.id)} lang={lang} canNavigate={canNavigate} onLocateAction={locateAction} onMovement={onMovementAction} /> : undefined}
    onMovement={(movement) => {
      setMovementQuery("");
      setMovementsExpanded(false);
      updateDashboardUrl({ movements: movement, today: true }, { replace: true });
      setAgendaOpen(true);
    }} />;

  if (loading) {
    return (
      <div className="pilot-root" data-home-overview="" aria-busy="true">
        {todayHeading}
        {hero}
        <DashboardLoading lang={lang} canNavigate={canNavigate} period={urlState.period} periodLabels={periodLabels}
          onPeriodChange={value => updateDashboardUrl({ period: parseDashboardPeriod(value) })} />
        <p className="sr-only" role="status">{lang === "fr" ? "Chargement du tableau de bord…" : "جارٍ تحميل لوحة التحكم…"}</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="pilot-root" data-home-overview="">
        {todayHeading}
        {hero}
        <div className="ops-error" role="alert"><ErrorState
          title={lang === "fr" ? "Le tableau de bord n’a pas pu se charger" : "تعذّر تحميل لوحة التحكم"}
          hint={
            lang === "fr"
              ? "Les données n’ont pas pu être chargées. Réessayez dans quelques instants."
              : "لم تصل البيانات. لم يُفقد أي شيء."
          }
          onRetry={onRetry}
          retryLabel={lang === "fr" ? "Réessayer" : "إعادة المحاولة"}
        /></div>
      </div>
    );
  }

  const fr = lang === "fr";
  const active = canNavigate("reservations") ? snapshot.kpis.find(kpi => kpi.id === "active") : undefined;
  const mobilePeriodControl = <div className="finance-period-mobile" role="group" aria-label={fr ? "Période financière" : "الفترة المالية"}>
    {periodLabels.map(({ key, label }) => <button type="button" key={key} aria-pressed={key === periodKey} aria-label={label}
      onClick={() => updateDashboardUrl({ period: key })}>
      {key === "month" ? (fr ? "Ce mois" : "هذا الشهر") : key === "previous" ? (fr ? "Mois préc." : "الشهر الماضي") : (fr ? "7 jours" : "7 أيام")}
    </button>)}
  </div>;
  const finances = (
    <>
      {revenue && <FinanceSummary presentation={financialPresentation} snapshot={snapshot} lang={lang} mobile={isMobile && !financeDetail} onOpen={financeDetail ? undefined : onFinances}
        periodControl={isMobile && !financeDetail ? undefined : <select aria-label={fr ? "Période financière" : "الفترة المالية"} value={periodKey}
          onChange={event => updateDashboardUrl({ period: parseDashboardPeriod(event.target.value) })}>
          {periodLabels.map(({ key, label }) => <option key={key} value={key}>{label}</option>)}
        </select>} />}
      {!revenue && canNavigate("reservations") && snapshot.warnings?.includes("kpis.revenue") && (
        <section className="finance-performance feedback-finance-error" aria-labelledby="finance-unavailable-title" role="status">
          <h2 id="finance-unavailable-title">{fr ? "Performance financière" : "الأداء المالي"}</h2>
          <p>{fr ? "Impossible de charger le montant des réservations." : "تعذّر تحميل مبلغ الحجوزات."}</p>
          {onRefresh && <button type="button" className="finance-back" disabled={refreshing} onClick={onRefresh}>
            {fr ? "Réessayer" : "إعادة المحاولة"}
          </button>}
        </section>
      )}
      {!financeDetail && !revenue && (active || canNavigate("invoices")) && (
        <button className="metric-link" onClick={onFinances}>{fr ? "Voir les finances" : "عرض المالية"}</button>
      )}
      {financeDetail && (
        <section className="finance-details" aria-labelledby="ck-kpi-title">
          <header>
            <h2 id="ck-kpi-title" tabIndex={-1}>{fr ? "Détails financiers" : "التفاصيل المالية"}</h2>
            {canNavigate("reservations") && <button type="button" onClick={() => onNavigate("reservations")}>
              {fr ? "Ouvrir les réservations" : "فتح الحجوزات"}
            </button>}
          </header>
          {revenue && <p>{KPI_DEFINITION.revenue[lang]}</p>}
          {revenue?.spark && revenue.spark.length > 0 && (
            <details>
              <summary>{fr ? "Détail journalier" : "التفاصيل اليومية"}</summary>
              <DailyRevenue key={snapshot.period.from} values={revenue.spark} start={snapshot.period.from} lang={lang} />
            </details>
          )}
          {revenue && revenue.prevTotal != null && (
            <details>
              <summary>{fr ? "Évolution" : "التطور"}</summary>
              <PeriodComparison lang={lang} rows={[
                { label: tr(snapshot.period.label, lang), amount: revenue.value },
                { label: revenueCompare ? tr(revenueCompare, lang) : fr ? "Période précédente" : "الفترة السابقة", amount: revenue.prevTotal },
              ]} />
            </details>
          )}
          {active && <details>
            <summary>{tr(active.label, lang)} · {formatCount(active.value)}</summary>
            <p>{KPI_DEFINITION.active[lang]}</p>
            <p>{[active.compareLabel, active.foot].map(value => value && tr(value, lang)).filter(Boolean).join(" · ")}</p>
            {active.spark && active.spark.length > 1 && <CountHistory values={active.spark} lang={lang} />}
          </details>}
          {canNavigate("invoices") && <details>
            <summary>{fr ? "Factures et recouvrement" : "الفواتير والتحصيل"}</summary>
            <p>{KPI_DEFINITION.unpaid[lang]}</p>
            <CollectionStatement
              rows={invoiceRows}
              listUnavailable={!!snapshot.warnings?.includes("actions.unpaid")}
              totalAmount={snapshot.kpis.find((kpi) => kpi.id === "unpaid")?.value}
              invoiceCount={snapshot.kpis.find((kpi) => kpi.id === "unpaid")?.unpaidCount}
              unbilledReservations={canNavigate("reservations") ? snapshot.unbilledReservations : undefined}
              lang={lang}
              onOpen={() => onNavigate("invoices", { kind: "collections", scope: "outstanding" })}
              onOpenUnbilled={canNavigate("reservations") ? () => onNavigate("reservations") : undefined}
              onAction={onAction}
            />
          </details>}
        </section>
      )}
    </>
  );
  if (financeDetail) return (
    <div className="pilot-root">
      <button className="finance-back" onClick={onSummary}>{fr ? "Retour au tableau de bord" : "العودة إلى لوحة التحكم"}</button>
      {finances}
    </div>
  );
  const actionFilterTrigger = <>
    <SlidersHorizontal size={16} aria-hidden="true" />
    <span className="queue-filter-label">{hasActiveActionFilters ? (lang === "fr" ? "Filtres actifs" : "فلاتر نشطة") : (lang === "fr" ? "Filtres" : "الفلاتر")}</span>
    <ChevronDown className="queue-filter-chevron" size={14} aria-hidden="true" />
  </>;
  const actionSearch = <>
                <div className="shift-search-field">
                  <Search size={14} aria-hidden="true" />
                  <input
                    ref={actionSearchRef}
                    type="search"
                    value={actionQuery}
                    onChange={(event) => {
                      setActionQuery(event.target.value);
                      setActionsExpanded(false);
                    }}
                    placeholder={lang === "fr" ? "Véhicule, plaque ou dossier…" : "مركبة أو لوحة أو ملف…"}
                    aria-label={lang === "fr" ? "Rechercher dans les actions à traiter" : "البحث في الإجراءات المطلوبة"}
                  />
                  {actionQuery && (
                    <button
                      type="button"
                      className="shift-search-clear"
                      onClick={() => { setActionQuery(""); actionSearchRef.current?.focus(); }}
                      title={lang === "fr" ? "Effacer la recherche" : "مسح البحث"} aria-label={lang === "fr" ? "Effacer la recherche" : "مسح البحث"}
                    >
                      <X size={13} aria-hidden="true" />
                    </button>
                  )}
                </div>
  </>;
  const actionFilterControls = <>
                {isMobile && actionSearch}
                <p className="queue-filter-scope">{lang === "fr" ? "Totaux avant recherche" : "الإجماليات قبل البحث"}</p>
                <div className="shift-pill-group" role="group" aria-label={lang === "fr" ? "Urgence" : "الأولوية"}>
                  {ACTION_URGENCIES.map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      className="shift-pill-btn" data-urgency={option.id}
                      aria-pressed={actionTab === option.id}
                      onClick={() => selectActionTab(option.id)}
                    >
                      <span>{option.label[lang]}</span>
                      <span className="shift-tab-count" dir="ltr">{actionCount(option.id)}</span>
                    </button>
                  ))}
                </div>
                <select
                  className="shift-select"
                  aria-label={lang === "fr" ? "Catégorie" : "الفئة"}
                  value={category?.id ?? ""}
                  onChange={(event) => selectActionTab((event.target.value || "all") as DashboardActionFilter)}
                >
                  <option value="">{lang === "fr" ? "Toutes catégories" : "كل الفئات"}</option>
                  {ACTION_CATEGORIES.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.label[lang]} ({actionCount(option.id)})
                    </option>
                  ))}
                </select>
                {!isMobile && actionSearch}
                {hasActiveActionFilters && (
                  <button
                    type="button"
                    className="shift-reset-btn"
                    onClick={resetActionFilters}
                  >
                    <RotateCcw size={13} aria-hidden="true" />
                    <span>{lang === "fr" ? "Réinitialiser" : "إعادة الضبط"}</span>
                  </button>
                )}
  </>;
  const movementsPanel = canSeeMovementDetails && (
          <section id="ck-activity" data-desk-target="ck-activity-title" aria-labelledby="ck-activity-title" className="dispatch-ticket-shell">
            <Sheet open={agendaOpen} onOpenChange={setAgendaOpen}>
              <DispatchTicket rows={[...departures, ...returns]} now={snapshot.now} lang={lang} handledActions={actions} onLocateAction={locateAction} lateDepartures={lateDepartures}
                counts={[
                  dayCounts?.departures ?? null,
                  dayCounts?.returns ?? null,
                  overdue ?? null,
                ]}
                partial={!!stale || dayCounts?.departures == null || dayCounts?.returns == null || overdue == null || !!snapshot.warnings?.some(key => key.startsWith("movements.") || key.startsWith("todayCounts."))
                  || (dayCounts?.departures ?? 0) > departures.length || (dayCounts?.returns ?? 0) > todayReturns.length
                  || (overdue ?? 0) > overdueRows.length}
                onOpen={onMovementAction}
                agenda={<SheetTrigger asChild><button type="button" className="dispatch-agenda-trigger">
                  {lang === "fr" ? "Voir l’agenda" : "عرض الجدول"} <ChevronRight size={15} className="pilot-dir" />
                </button></SheetTrigger>} />
              <SheetContent className="dispatch-agenda w-full sm:max-w-xl overflow-y-auto"
                side={lang === "ar" ? "left" : "right"} dir={lang === "ar" ? "rtl" : "ltr"}>
                <div className="dispatch-agenda-body">
            <header className="shift-section">
              <div>
                <SheetTitle className="shift-panel-title">
                  {lang === "fr" ? "Mouvements du jour" : "سجل الحركات"}
                </SheetTitle>
                <SheetDescription className="sr-only">{lang === "fr" ? "Départs, retours et retards de l’agence." : "مغادرات الوكالة وإرجاعاتها وتأخيراتها."}</SheetDescription>
                <time className="shift-date-context" dateTime={todayKey}>{movementDate.format(now)}</time>
              </div>
              {canNavigate("calendar") && <button type="button" className="shift-link" onClick={() => { setAgendaOpen(false); onNavigate("calendar"); }}>
                {lang === "fr" ? "Voir le planning" : "عرض التخطيط"}<ChevronRight className="pilot-dir" size={18} aria-hidden="true" />
              </button>}
            </header>

            <div
              role="tablist"
              aria-label={lang === "fr" ? "Type de mouvement" : "نوع الحركة"}
              className="shift-tabs-bar"
              onKeyDown={(event) => {
                if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
                event.preventDefault();
                const delta = (event.key === "ArrowRight" ? 1 : -1) * (lang === "ar" ? -1 : 1);
                const index = movementTabs.indexOf(movementTab);
                const next =
                  event.key === "Home"
                    ? movementTabs[0]
                    : event.key === "End"
                      ? movementTabs[movementTabs.length - 1]
                      : movementTabs[(index + delta + movementTabs.length) % movementTabs.length];
                selectMovementTab(next);
                document.getElementById(`ck-tab-${next}`)?.focus();
              }}
            >
              {movementTabs.map((tab) => (
                <TabButton
                  key={tab}
                  id={`ck-tab-${tab}`}
                  controlsId="ck-panel-movements"
                  active={movementTab === tab}
                  onClick={() => selectMovementTab(tab)}
                  label={tab === "timeline" ? (lang === "fr" ? "Tous" : "الكل") : tab === "overdueReturns" ? (lang === "fr" ? "Retours en retard" : "الإرجاعات المتأخرة") : tr(MOVEMENT_TABS[tab], lang)}
                  fullLabel={tab === "timeline" || tab === "overdueReturns" ? `${tr(MOVEMENT_TABS[tab], lang)} ${formatCount(movementTabCounts[tab])}` : undefined}
                  count={movementTabCounts[tab]}
                />
              ))}
            </div>

            <div className="shift-tools">
              {(movementTab === "timeline" || movementTab === "returns") && (
                <label className="shift-today-toggle">
                  <input
                    type="checkbox"
                    checked={todayOnly}
                    onChange={(event) => setTodayOnly(event.target.checked)}
                  />
                  <span>{lang === "fr" ? "Aujourd’hui uniquement" : "اليوم فقط"}</span>
                </label>
              )}
              {totalAvailableMovements > 0 && <button type="button" className="shift-reset-btn shift-search-toggle"
                aria-expanded={movementSearchOpen} aria-controls="ck-movement-search"
                onClick={() => setMovementSearchOpen(open => !open)}>
                <Search size={15} aria-hidden="true" />{lang === "fr" ? "Rechercher" : "بحث"}
              </button>}
              {totalAvailableMovements > 0 && (
                <div className="shift-search-field" id="ck-movement-search" hidden={!movementSearchOpen}>
                  <Search size={14} aria-hidden="true" />
                  <input
                    ref={movementSearchRef}
                    type="search"
                    value={movementQuery}
                    onChange={(event) => {
                      setMovementQuery(event.target.value);
                      setMovementsExpanded(false);
                    }}
                    placeholder={lang === "fr" ? "Rechercher…" : "بحث…"}
                    aria-label={lang === "fr" ? "Rechercher dans le journal des mouvements" : "البحث في سجل الحركات"}
                  />
                  {movementQuery && (
                    <button
                      type="button"
                      className="shift-search-clear"
                      onClick={() => { setMovementQuery(""); movementSearchRef.current?.focus(); }}
                      title={lang === "fr" ? "Effacer la recherche" : "مسح البحث"} aria-label={lang === "fr" ? "Effacer la recherche" : "مسح البحث"}
                    >
                      <X size={13} aria-hidden="true" />
                    </button>
                  )}
                </div>
              )}
              {hasActiveMovementFilters && (
                <button
                  type="button"
                  className="shift-reset-btn"
                  onClick={resetMovementFilters}
                >
                  <RotateCcw size={13} aria-hidden="true" />
                  <span>{lang === "fr" ? "Réinitialiser" : "إعادة الضبط"}</span>
                </button>
              )}
            </div>

            <p className="sr-only" role="status">{lang === "fr"
              ? `${formatCount(movements.length)} mouvement${movements.length > 1 ? "s" : ""} correspondant${movements.length > 1 ? "s" : ""}`
              : `${formatCount(movements.length)} حركة مطابقة`}</p>

            <div id="ck-panel-movements" role="tabpanel" aria-labelledby={`ck-tab-${movementTab}`}>
              {hasMovementWarning && (
                <p role="status" className="dispatch-data-notice mb-2">
                  {lang === "fr" ? "Certains mouvements n’ont pas pu être chargés." : "تعذّر تحميل بعض الحركات."}
                </p>
              )}
              {partialToday && (
                <p className="dispatch-data-notice mb-2">
                  {lang === "fr"
                    ? `Aperçu : ${todayRows.length} sur ${expectedToday} mouvements du jour.`
                    : `معاينة: ${todayRows.length} من ${expectedToday} حركة اليوم.`}{" "}
                  <button type="button" className="underline" onClick={() => { setAgendaOpen(false); onNavigate("reservations"); }}>
                    {lang === "fr" ? "Ouvrir les réservations" : "فتح الحجوزات"}
                  </button>
                </p>
              )}
              {partialOverdue && (
                <p className="dispatch-data-notice mb-2">
                  {lang === "fr"
                    ? `Aperçu : ${overdueRows.length} sur ${overdue} retours en retard avant aujourd’hui.`
                    : `معاينة: ${overdueRows.length} من ${overdue} إرجاعات متأخرة قبل اليوم.`}{" "}
                  <button type="button" className="underline" onClick={() => { setAgendaOpen(false); onNavigate("reservations"); }}>
                    {lang === "fr" ? "Ouvrir les réservations" : "فتح الحجوزات"}
                  </button>
                </p>
              )}
              {movements.length === 0 ? (
                (!hasMovementWarning && !partialToday && !partialOverdue) || normalizedMovementQuery.length > 0 ? (
                  <div className="py-4">
                    <QueueMessage
                      title={
                        normalizedMovementQuery
                          ? lang === "fr"
                            ? "Aucun mouvement ne correspond à cette recherche"
                            : "لا توجد حركة مطابقة لهذا البحث"
                          : lang === "fr"
                            ? (movementTab==="departures" ? "Aucun départ aujourd’hui" : "Aucun mouvement à afficher")
                            : (movementTab==="departures" ? "لا مغادرات اليوم" : "لا حركات للعرض")
                      }
                    />
                    {hasActiveMovementFilters && totalAvailableMovements > 0 && (
                      <div className="ops-empty-reset">
                        <button type="button" className="shift-reset-btn" onClick={resetMovementFilters}>
                          <RotateCcw size={13} aria-hidden="true" />
                          <span>{lang === "fr" ? "Réinitialiser les filtres" : "إعادة ضبط الفلاتر"}</span>
                        </button>
                      </div>
                    )}
                  </div>
                ) : null
              ) : (
                <>
                  {renderMovements(movements.slice(0, MOVEMENT_LIMIT))}
                  <OverviewDisclosure
                    id="ck-more-movements"
                    label={lang === "fr" ? "mouvements" : "حركات"}
                    lang={lang}
                    expanded={movementsExpanded}
                    onToggle={() => setMovementsExpanded((value) => !value)}
                    remaining={movements.length - MOVEMENT_LIMIT}
                  >
                    {renderMovements(movements.slice(MOVEMENT_LIMIT), movements[MOVEMENT_LIMIT - 1])}
                  </OverviewDisclosure>
                </>
              )}
            </div>
            {dayCounts?.departures != null && dayCounts.returns != null && !hasMovementWarning && (
              <div className="movement-summary">
                <CalendarDays size={18} aria-hidden="true" />
                <span>{lang === "fr"
                  ? `${formatCount(dayCounts.departures + dayCounts.returns)} mouvement${dayCounts.departures + dayCounts.returns > 1 ? "s" : ""} aujourd’hui`
                  : `${formatCount(dayCounts.departures + dayCounts.returns)} حركة اليوم`}</span>

              </div>
            )}
            <div className="shift-links">
              <LinkAction onClick={() => { setAgendaOpen(false); onNavigate("reservations"); }}>{lang === "fr" ? "Réservations" : "الحجوزات"}</LinkAction>
              {canNavigate("calendar") && (
                <LinkAction onClick={() => { setAgendaOpen(false); onNavigate("calendar"); }}>{lang === "fr" ? "Calendrier" : "التقويم"}</LinkAction>
              )}
            </div>
                </div>
              </SheetContent>
            </Sheet>
          </section>
        );
  const prioritiesPanel = (!isMobile || hasActionSources) && <section aria-labelledby="ck-actions-title" className="shift-panel operational-inbox" data-compact={visibleActionCount <= 2 || undefined} data-status={actions.length ? "pending" : !loading && !error && !hasActionWarning && hasActionSources && !stale ? "clear" : "unknown"}>
          <InstrumentPixels />
          <header className="shift-section">
            <h2 id="ck-actions-title" tabIndex={-1}><span className="panel-heading-icon" aria-hidden="true"><TriangleAlert className="pilot-status-default" size={20} /><CircleCheck className="pilot-status-check" size={20} /></span><span className="action-heading-standard">{lang === "fr" ? "Actions prioritaires" : "إجراءات للمعالجة"}</span><span className="action-heading-clear">{lang === "fr" ? "Aucune action prioritaire" : "لا يلزم أي إجراء"}</span></h2>
            <span className="reference-queue-clear">{fr ? "Tout est à jour pour le moment" : "كل شيء محدّث حاليًا"}</span>
            <ChevronDown className="reference-queue-chevron" size={18} aria-hidden="true" />
            <strong role="status" dir="ltr">{formatCount(actions.length)}</strong>
          {(actions.length > FILTER_THRESHOLD || hasActiveActionFilters) && (isMobile ? (
              <DialogPrimitive.Root open={actionFiltersOpen} onOpenChange={setActionFiltersOpen}>
                <DialogPrimitive.Trigger className="queue-filter-trigger" data-filtered={hasActiveActionFilters}>
                  {actionFilterTrigger}
                </DialogPrimitive.Trigger>
                <DialogPrimitive.Portal>
                  <DialogPrimitive.Overlay className="mobile-sheet-overlay" />
                  <DialogPrimitive.Content className="mobile-sheet mobile-filter-sheet" dir={lang === "ar" ? "rtl" : "ltr"}
                    aria-describedby={undefined} onOpenAutoFocus={event => { event.preventDefault(); filterTitleRef.current?.focus(); }}>
                    <div className="mobile-sheet-heading">
                      <DialogPrimitive.Title ref={filterTitleRef} tabIndex={-1}>{lang === "fr" ? "Filtres des actions" : "فلاتر الإجراءات"}</DialogPrimitive.Title>
                      <DialogPrimitive.Close className="mobile-sheet-close" aria-label={lang === "fr" ? "Fermer" : "إغلاق"}>×</DialogPrimitive.Close>
                    </div>
                    <div className="mobile-sheet-body queue-controls">{actionFilterControls}</div>
                  </DialogPrimitive.Content>
                </DialogPrimitive.Portal>
              </DialogPrimitive.Root>
            ) : (
              <ActionPopover.Root open={actionFiltersOpen} onOpenChange={setActionFiltersOpen}>
                <ActionPopover.Trigger className="queue-filter-trigger" data-filtered={hasActiveActionFilters}>
                  {actionFilterTrigger}
                </ActionPopover.Trigger>
                <ActionPopover.Content className="shift-action-toolbar queue-controls" align={lang === "ar" ? "start" : "end"}
                  sideOffset={8} collisionPadding={12} aria-label={lang === "fr" ? "Filtres des actions" : "فلاتر الإجراءات"}
                  onOpenAutoFocus={event => { event.preventDefault(); actionSearchRef.current?.focus(); }}>
                  {actionFilterControls}
                </ActionPopover.Content>
              </ActionPopover.Root>
            ))}

          </header>

          {hasActionWarning && (
            <p role="status" className="dispatch-data-notice mb-3">
              {lang === "fr" ? "Liste partielle : certains dossiers sont indisponibles." : "القائمة غير مكتملة: بعض الملفات غير متاحة."}
            </p>
          )}

          {filteredActions.length === 0 ? (
            <div className="py-4">
              <QueueMessage
                clear={actions.length === 0 && !hasActionWarning && hasActionSources && !stale}
                title={
                  !hasActionSources ? (lang === "fr" ? "Accès aux actions restreint" : "الوصول إلى الإجراءات مقيّد")
                    : stale && !actions.length ? (lang === "fr" ? "Données non actualisées" : "البيانات غير محدّثة")
                    : actions.length
                    ? lang === "fr"
                      ? "Aucune action ne correspond à ces filtres"
                      : "لا توجد إجراءات لهذا الفلتر"
                    : hasActionWarning
                      ? lang === "fr"
                        ? "Dossiers indisponibles"
                        : "الملفات غير متاحة"
                      : lang === "fr"
                        ? "Aucune action prioritaire"
                        : "لا يلزم أي إجراء"
                }
                hint={
                  actions.length
                    ? lang === "fr"
                      ? "Essayez un autre terme ou réinitialisez les filtres actifs."
                      : "جرّب عبارة أخرى أو أعد ضبط الفلاتر النشطة."
                    : !hasActionWarning && hasActionSources && !stale
                      ? lang === "fr"
                        ? "Aucun dossier ne demande votre attention pour le moment."
                        : "ستظهر هنا الملفات التي تتطلب انتباهك."
                      : undefined
                }
              />
              {actions.length > 0 && hasActiveActionFilters && (
                <div className="ops-empty-reset">
                  <button type="button" className="shift-reset-btn" onClick={resetActionFilters}>
                    <RotateCcw size={13} aria-hidden="true" />
                    <span>{lang === "fr" ? "Réinitialiser les filtres" : "إعادة ضبط الفلاتر"}</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <ul ref={actionListRef} key={actionTab} className="shift-action-list" id="ck-queue-items">
              {visibleActions.map((item, index) => {
                const vehicle = item.kind === "late_return" ? returns.find(row => item.recordId === row.id || `ret-${row.id}` === item.id)
                  : item.kind === "late_departure" ? departures.find(row => item.recordId === row.id || `dep-${row.id}` === item.id) : undefined;
                const documentVehicle = item.kind === "document" && canLoadPlanning && snapshot.source === "live" ? planningVehicles.find(row => row.id === item.recordId) : undefined;
                return <ActionItem
                  key={item.id}
                  item={item}
                  reveal={index >= ACTION_LIMIT && filteredActions.length - ACTION_LIMIT <= 12}
                  lang={lang}
                  onAction={canNavigate(item.target) ? onAction : undefined}
                  movement={vehicle}
                  now={snapshot.now}
                  vehicle={vehicle ? { name: vehicle.vehicle, plate: vehicle.plate, photo: photosByPlate.get(vehicle.plate) }
                    : documentVehicle ? { name: `${documentVehicle.brand} ${documentVehicle.model}`, plate: documentVehicle.plate, photo: documentVehicle }
                    : canNavigate("vehicles") && item.vehiclePlate ? { plate: item.vehiclePlate } : undefined}
                />;
              })}
            </ul>
          )}

          {actions.length > 0 && (remainingActions > 0 || hasActiveActionFilters) && (
            <div className="queue-timeline-footer">
              <span role="status">{lang === "fr"
                ? `${formatCount(visibleActionCount)} action${visibleActionCount === 1 ? "" : "s"} affichée${visibleActionCount === 1 ? "" : "s"} sur ${formatCount(filteredActions.length)}${hasActiveActionFilters ? " résultats" : ""}`
                : `${formatCount(visibleActionCount)} من ${formatCount(filteredActions.length)} إجراءات`}</span>
              {remainingActions > 0 && (
                <button
                  className="shift-show-more-btn"
                  type="button"
                  aria-expanded={actionsExpanded}
                  aria-controls="ck-queue-items"
                  onClick={event => {
                    if (actionsExpanded) collapseActionsRef.current = event.currentTarget;
                    setActionsExpanded(value => !value);
                  }}
                >
                  <span>{actionsExpanded
                    ? lang === "fr" ? "Réduire la liste" : "طي القائمة"
                    : lang === "fr" ? (remainingActions === 1 ? "Voir l’autre action" : `Voir les ${formatCount(remainingActions)} autres actions`)
                    : (remainingActions === 1 ? "عرض الإجراء الآخر" : `عرض ${formatCount(remainingActions)} إجراءات أخرى`)}</span>
                  <ChevronDown size={16} aria-hidden="true" className={actionsExpanded ? "rotate-180" : undefined} />
                </button>
              )}
            </div>
          )}
        </section>;
  const operations = (!isMobile || hasActionSources || canSeeMovementDetails) && (
    <div className="shift-grid-primary">
      <h2 className="home-section-title">{fr ? "À suivre" : "للمتابعة"}</h2>
      {isMobile ? <>{prioritiesPanel}{movementsPanel}</> : <>{movementsPanel}{prioritiesPanel}</>}
    </div>
  );
  const kpis = <PilotKpis snapshot={snapshot} lang={lang} mobileFinance={isMobile && revenue ? finances : undefined} mobilePeriodControl={isMobile && canNavigate("reservations") ? mobilePeriodControl : undefined}
        mobileAfterMetrics={isMobile ? operations : undefined} mobileOverview={isMobile} onReservations={() => onNavigate("reservations")}
        access={{ fleet: canNavigate("vehicles"), reservations: canNavigate("reservations"), invoices: canNavigate("invoices") }}
        onInvoices={canNavigate("invoices") ? () => onNavigate("invoices") : undefined}
        onFleetStatus={canNavigate("vehicles") ? onFleetStatus : undefined}
        onOpenVehicle={id => onNavigate("vehicles", { kind: "vehicle", id })}
        onOpenFleet={() => onNavigate("vehicles")}
        onReserveVehicle={onReserveVehicle}
        onOpenReservation={canNavigate("reservations") ? onOpenReservation : undefined}
        onAvailabilitySearch={onAvailabilitySearch}
        onNew={canNavigate("reservations") ? onNewReservation : undefined}
        onCollections={canNavigate("invoices") ? scope => onNavigate("invoices", { kind: "collections", scope }) : undefined}
        onBill={canNavigate("reservations") && canNavigate("invoices") ? () => {
          billingReturnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
          setBilling(true);
        } : undefined} />;
  return (
    <div className="pilot-root" data-home-overview="" data-hierarchy={attention?.kind ?? "calm"} data-lower-entry={lowerEntry || undefined} data-mobile-reference={isMobile || undefined} aria-busy={refreshing || undefined}>
      {todayHeading}
      {hero}
      {billing && canNavigate("reservations") && canNavigate("invoices") && <BillingQueue lang={lang} demo={snapshot.source === "demo"} onClose={(restoreFocus = true) => {
        setBilling(false);
        if (restoreFocus) requestAnimationFrame(() => {
          if (billingReturnFocus.current?.isConnected) billingReturnFocus.current.focus();
        });
      }} onOpen={onOpenReservation} />}
      {kpis}
      {isMobile && !canNavigate("reservations") && !canNavigate("invoices") && !canNavigate("vehicles") ? operations : null}
      {!isMobile && operations}
      {snapshot.notices.length > 0 && (
        <section aria-label={lang === "fr" ? "Pour information" : "للعلم"} className="shift-notices">
          <button
            type="button"
            onClick={() => onNavigate("settings")}
            className="shift-badge-count hover:text-[var(--rb-brand)] cursor-pointer"
          >
            {lang === "fr" ? "Pour information" : "للعلم"}
          </button>
          {snapshot.notices.slice(0, 2).map((notice) => (
            <span key={notice.id} className="flex min-w-0 items-center gap-2 text-sm text-[var(--rb-muted)]">
              <span
                className={cn(
                  "size-2 shrink-0 rounded-full",
                  notice.tone === "info"
                    ? "bg-ds-info"
                    : notice.tone === "warning"
                      ? "bg-ds-warning"
                      : notice.tone === "danger"
                        ? "bg-ds-danger"
                        : "bg-ds-subtle",
                )}
                aria-hidden="true"
              />
              <span className="truncate" title={tr(notice.message, lang)}>
                {tr(notice.message, lang)}
              </span>
            </span>
          ))}
        </section>
      )}
      {(!isMobile || !revenue) && finances}
      {canNavigate("calendar") && (
        <>
        <h2 className="home-section-title">{fr ? "7 prochains jours" : "الأيام السبعة القادمة"}</h2>
        <div className="shift-grid-planning" data-desk-target="fleet-planning-title">
          <div className="gantt-panel">
            <FleetPlanning
              key={canLoadPlanning ? "planning-authorized" : "planning-restricted"}
              now={snapshot.now}
              live={snapshot.source === "live"}
              allowed={canLoadPlanning}
              onVehicles={setPlanningVehicles}
              preview={snapshot.planning.rows}
              lang={lang}
              onOpen={() => onNavigate("calendar")}
              onOpenReservation={canNavigate("reservations") ? onOpenReservation : undefined}
              onReserve={onReserveVehicle}
              onAvailabilitySearch={onAvailabilitySearch}
              availabilityAnchor={snapshot.source === "demo" && canNavigate("vehicles") ? "#pilot-kpi-available" : undefined}
            />
          </div>
        </div>
        </>
      )}
    </div>
  );
}

function TabButton({
  id,
  controlsId,
  active,
  onClick,
  label,
  fullLabel,
  count,
}: {
  id: string;
  controlsId: string;
  active: boolean;
  onClick: () => void;
  label: string;
  fullLabel?: string;
  count?: number;
}) {
  return (
    <button
      id={id}
      type="button"
      role="tab"
      aria-selected={active}
      aria-label={fullLabel}
      title={fullLabel}
      aria-controls={controlsId}
      tabIndex={active ? 0 : -1}
      onClick={onClick}
      className="shift-tab-btn"
    >
      <span>{label}</span>
      {count != null && (
        <span className="shift-tab-count" dir="ltr">
          {formatCount(count)}
        </span>
      )}
    </button>
  );
}

function OverviewDisclosure({
  id,
  label,
  lang,
  expanded,
  remaining,
  onToggle,
  children,
}: {
  id: string;
  label: string;
  lang: Locale;
  expanded: boolean;
  remaining: number;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  if (remaining <= 0) return null;
  return (
    <>
      <button
        type="button"
        className="shift-show-more-btn inline-flex items-center justify-center gap-1.5"
        aria-expanded={expanded}
        aria-controls={id}
        onClick={onToggle}
      >
        <span>
          {expanded
            ? lang === "fr"
              ? "Réduire la liste"
              : "طي القائمة"
            : lang === "fr"
              ? `Afficher la suite (+${remaining})`
              : `عرض المزيد (+${remaining})`}
        </span>
        <span className="sr-only"> · {label}</span>
        <CaretRight size={14} className={expanded ? "rotate-90" : undefined} aria-hidden="true" />
      </button>
      <div id={id} hidden={!expanded} className="mt-2">
        {expanded && children}
      </div>
    </>
  );
}

function ActivityRow({
  row,
  photo,
  lang,
  onAction,
}: {
  row: MovementRow;
  photo?: DashboardVehiclePhoto;
  lang: Locale;
  onAction?: (row: MovementRow) => void;
}) {
  const { display } = splitClientName(row.client);
  const time = new Intl.DateTimeFormat("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Casablanca",
  }).format(new Date(row.at));
  const pill = formatMovementAge(row, lang) ?? { tone: row.status.tone, label: tr(row.status.label, lang) };
  const hasAmount = typeof row.balance === "number";
  const phone = row.phone.trim();
  const wa = whatsappLink({ ...row, clientLang: row.clientLang ?? row.clientLocale }, lang);
  const departure = row.kind === "departure";
  const kind = departure ? (lang === "fr" ? "Départ" : "مغادرة") : lang === "fr" ? "Retour" : "عودة";
  return (
    <li className="shift-timeline-row"
      data-tone={row.offsetDays < 0 ? "danger" : departure ? "info" : "brand"}>
      <div className="shift-timeline-time">
        <time dateTime={row.at} dir="ltr">{time}</time>
        <span aria-hidden="true" className="movement-marker" />
      </div>
      <button
        type="button"
        onClick={() => onAction?.(row)}
        disabled={!onAction}
        aria-label={[kind, time, row.vehicle, row.plate, display, pill.label].join(" · ")}
        className="shift-timeline-main"
      >
        <span className="movement-details">
          <span className="shift-timeline-meta"><span className="shift-timeline-kind">{kind}</span>
            <span className="shift-state-pill" data-tone={pill.tone}>{pill.label}</span>
          </span>
          <DashboardVehicle name={row.vehicle} plate={row.plate} photo={photo} />
          <span className="shift-timeline-person">
            <UserRound size={17} aria-hidden="true" /><span>{display}</span>
            {row.flagged && <span className="shift-state-pill" data-tone="danger">
              {lang === "fr" ? "Liste noire" : "القائمة السوداء"}
            </span>}
            {hasAmount && <Amount value={formatMAD(row.balance)} size="sm" dir="ltr" className="font-semibold tabular-nums" />}
          </span>
        </span>
        <span className="movement-open" aria-hidden="true"><ChevronRight className="pilot-dir" size={22} /></span>
      </button>
      <div className="movement-contact">{wa && <a href={wa} target="_blank" rel="noopener noreferrer" aria-label={"WhatsApp · "+display} title="WhatsApp"><MessageCircle size={17}/></a>}{phone && (
        <Button asChild variant="ghost" size="icon" className="min-h-11 min-w-11 shrink-0">
          <a href={"tel:" + phone.replace(/[\s()-]/g, "")} title={(lang === "fr" ? "Appeler " : "اتصال ") + display} aria-label={(lang === "fr" ? "Appeler " : "اتصال ") + display}>
            <Phone size={16} aria-hidden="true" />
          </a>
        </Button>
      )}</div>
    </li>
  );
}
