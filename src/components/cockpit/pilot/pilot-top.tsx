"use client";

import * as React from "react";
import { ArrowDownRight, ArrowRight, Banknote, ArrowUpRight, Minus, ReceiptText, FileClock, CircleCheck, CarFront, CalendarDays, ChevronDown, Phone, RefreshCw, Plus, Info, Wallet, Wrench, ChevronRight } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { ActionItemData, DashboardSnapshot, KpiData, Locale, MovementRow, PlanningRow } from "@/lib/cockpit/dashboard-types";
import { formatCount, formatMAD, formatPct, formatPeriodRange, formatSigned, greetingFirst, localized, todayLabel, arabicUnbilledCount } from "@/lib/cockpit/dashboard-cockpit";
import { FLEET_STATUS_LABEL, orderedFleet } from "@/lib/cockpit/fleet-rules";
import { cumulativeRevenue } from "@/lib/cockpit/finance-series";
import { useChartMotion } from "../chart-motion";
import { IconTip } from "../icon-tip";
import { InstrumentPixels } from "../instrument-pixels";
import { FleetStatusVisual, fleetStatusColor } from "./fleet-status-visual";
import { FleetParking, PARKING_LIMIT } from "./fleet-parking";
import { AverageFile, DueRing } from "./billing-visuals";
import { animateInstrument, kpiEase } from "./instrument-motion";
import { whatsappLink } from "@/lib/cockpit/contact-links";
import { ajouterJours, cleJour, jourCivilMaroc } from "@/lib/date-maroc";
import { LedgerSeal } from "../operations-instruments";
import { MoroccanPlate, isolatePlates } from "./moroccan-plate";

import { DateAvailability } from "../date-availability";
import type { CollectionFilter } from "@/lib/cockpit/receivables";
import type { AvailabilityDates } from "@/lib/rental-availability";
import { buildDemoPlanning } from "@/lib/cockpit/dashboard-demo";
import { freeVehiclesOn, layoutFleetPlanning } from "@/lib/cockpit/fleet-planning";

type L = Record<Locale, string>;
const t = (record: L, lang: Locale) => record[lang] ?? record.fr;

/* ------------------------------------------------------------------ */
/*  HERO                                                              */
/* ------------------------------------------------------------------ */
export function PilotHero({ snapshot, lang, onNew, onRefresh, refreshing, stale }: {
  snapshot: DashboardSnapshot; lang: Locale; onNew?: () => void; onRefresh?: () => void; refreshing?: boolean; stale?: boolean;
}) {
  const now = new Date(snapshot.now);
  const refreshName = t({ fr: "Actualiser les données", ar: "تحديث البيانات" }, lang);
  return (
    <section className="pilot-hero" aria-labelledby="pilot-hero-title">
      <LedgerSeal />
      <div className="pilot-hero-copy">
        <p className="pilot-eyebrow pilot-hero-date">
          {snapshot.user.agency && <><bdi>{snapshot.user.agency.trim()}</bdi> · </>}
          <time dateTime={cleJour(jourCivilMaroc(now))}>{todayLabel(now, lang)}</time>
          {stale && <span className="pilot-hero-stale"> · {t({ fr: "Données à actualiser", ar: "بيانات تحتاج إلى تحديث" }, lang)}</span>}
        </p>
        <h1 id="pilot-hero-title">{greetingFirst(snapshot.user.firstName, now, lang)}</h1>
      </div>
      <div className="pilot-hero-actions">
        {onRefresh && (
          <button type="button" className="pilot-icon-btn pilot-on-dark" onClick={onRefresh} disabled={refreshing}
            aria-label={refreshName} title={refreshName} data-refreshing={refreshing || undefined}>
            <RefreshCw size={18} aria-hidden="true" />
          </button>
        )}
        {onNew && (
          <button type="button" className="pilot-cta pilot-cta-dark" onClick={onNew}>
            <Plus size={18} aria-hidden="true" />{t({ fr: "Nouvelle réservation", ar: "حجز جديد" }, lang)}
          </button>
        )}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  KPI                                                               */
/* ------------------------------------------------------------------ */
function RevenueTrace({ points, from, lang, scope, showPoints = false }: { points: number[]; from: string; lang: Locale; scope: string; showPoints?: boolean }) {
  const [cursor, setCursor] = React.useState<number | null>(null);
  const fillId = React.useId();
  const strokeId = React.useId();
  const clipId = React.useId();
  const [motionRef, settleMotion] = useChartMotion({ mode: "spark", scope, period: from, series: points.length > 1 ? points.join(",") : null });
  const active = Math.min(cursor ?? points.length - 1, points.length - 1);
  if (points.length < 2) return null;
  const fr = lang === "fr";
  const totals = cumulativeRevenue(points);
  const w = 300, h = 90, max = Math.max(1, ...totals), min = Math.min(0, ...totals);
  const x = (i: number) => 6 + i * (w - 12) / (points.length - 1);
  const y = (n: number) => h - 8 - (n - min) / (max - min) * (h - 16);
  const path = totals.map((total, i) => `${i ? "L" : "M"}${x(i)},${y(total)}`).join(" ");
  const formatter = new Intl.DateTimeFormat(fr ? "fr-MA" : "ar-MA", { day: "numeric", month: "short", timeZone: "UTC" });
  const start = jourCivilMaroc(new Date(from));
  const dateLabel = (i: number) => formatter.format(new Date(`${cleJour(ajouterJours(start, i))}T12:00:00Z`));
  const label = fr ? "Encaissements cumulés" : "الحجوزات التراكمية شاملة الضريبة";
  const summary = `${dateLabel(active)} · ${fr ? "Cumul" : "تراكمي"} ${formatMAD(totals[active])} · ${fr ? "Jour" : "اليوم"} ${formatMAD(points[active])}`;

  return <div className="revenue-trace" dir="ltr">
    <div className="revenue-plot" ref={motionRef}>
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden="true">
        <defs><linearGradient id={fillId} x2="0" y2="1">
          <stop stopColor="currentColor" stopOpacity=".24" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient><linearGradient id={strokeId} gradientUnits="userSpaceOnUse" x1={x(0)} x2={x(points.length - 1)}>
          <stop stopColor="var(--revenue-series-start, currentColor)" />
          <stop offset="100%" stopColor="currentColor" />
        </linearGradient><clipPath id={clipId}><rect data-chart-clip="" data-width={w} data-height={h} width={w} height={h} /></clipPath></defs>
        <path className="revenue-grid" d={`M0,${y(0)} H${w}`} />
        <g clipPath={`url(#${clipId})`}>
        <path style={{ fill: `url(#${fillId})` }} d={`${path} L${x(points.length - 1)},${y(0)} L${x(0)},${y(0)} Z`} />
        <path className="revenue-stroke" style={{ "--revenue-line-paint": `url(#${strokeId}) currentColor` } as React.CSSProperties} d={path} />
        {showPoints && totals.map((total, i) => <circle key={i} cx={x(i)} cy={y(total)} r="2.3" fill="currentColor" />)}
        </g>
        {cursor != null && <path className="revenue-cursor" d={`M${x(active)},8 V82`} />}
      </svg>
      <span aria-hidden="true" className="revenue-marker" style={{ left: `${100 * x(active) / w}%`, top: `${100 * y(totals[active]) / h}%` }} />
      <input type="range" min={0} max={points.length - 1} value={active} aria-label={label}
        aria-valuetext={summary} onChange={e => { settleMotion(); setCursor(e.currentTarget.valueAsNumber); }}
        onKeyDown={event => { if (event.key === "Escape") setCursor(null); }}
        onFocus={() => { settleMotion(); setCursor(active); }} onBlur={() => setCursor(null)}
        onPointerMove={event => {
          if (event.pointerType !== "mouse") return;
          settleMotion();
          const rect = event.currentTarget.getBoundingClientRect();
          const fraction = ((event.clientX - rect.left) / rect.width * w - 6) / (w - 12);
          setCursor(Math.max(0, Math.min(points.length - 1, Math.round(fraction * (points.length - 1)))));
        }} onPointerLeave={event => { if (document.activeElement !== event.currentTarget) setCursor(null); }} />
      {cursor != null && <span className="revenue-tooltip" dir={fr ? "ltr" : "rtl"} aria-hidden="true">{summary}</span>}
    </div>
    <div className="revenue-trace-caption" aria-hidden="true"><span>{dateLabel(0)}</span><span>{dateLabel(points.length - 1)}</span></div>
  </div>;
}

function KpiCard({ as: Tag = "article", className = "", ...props }: React.ComponentPropsWithoutRef<"article"> & { as?: "article" | "section" }) {
  return <Tag {...props} className={`pilot-kpi-card ${className}`} />;
}

function KpiInformation({ label, lang, children }: { label: string; lang: Locale; children: React.ReactNode }) {
  return <Popover>
    <IconTip label={label}><PopoverTrigger asChild><button type="button" className="pilot-kpi-info" aria-label={label}>
      <Info size={16} aria-hidden="true" />
    </button></PopoverTrigger></IconTip>
    <PopoverContent className="pilot-kpi-info-content" align="end" collisionPadding={12} dir={lang === "fr" ? "ltr" : "rtl"}>
      <h4>{label}</h4>{children}
    </PopoverContent>
  </Popover>;
}

// The moving digits are visual only; assistive technology gets the actual value.
function AnimatedNumber({ value }: { value: number }) {
  const display = React.useRef<HTMLSpanElement>(null);
  const played = React.useRef(false);
  const formatted = formatCount(value);
  React.useLayoutEffect(() => {
    const node = display.current;
    if (!node) return;
    if (played.current || !Number.isFinite(value) || value === 0) {
      node.textContent = formatCount(value);
      played.current = true;
      return;
    }
    const cancel = animateInstrument(680, 0, fraction => {
      if (fraction > 0) played.current = true;
      node.textContent = formatCount(value * fraction);
    }, kpiEase);
    return () => {
      cancel?.();
      node.textContent = formatCount(value);
    };
  }, [value]);
  return <><span className="pilot-counter" aria-hidden="true"><span className="pilot-counter-final">{formatted}</span><span ref={display} className="pilot-counter-display">{formatted}</span></span><span className="sr-only">{formatted}</span></>;
}

function Money({ value }: { value: number }) {
  return <bdi dir="ltr" className="pilot-money" data-long-amount={Math.abs(Math.round(value)) >= 100_000 || undefined} data-wide-amount={Math.abs(Math.round(value)) >= 10_000_000 || undefined} data-extra-wide={Math.abs(Math.round(value)) >= 1_000_000 || value <= -100_000 || undefined}><AnimatedNumber value={value} /> <small>MAD</small></bdi>;
}

/** Véhicules libres un jour donné, à partir du même aperçu planning que le
 * live et la démo. Décision conservatrice : un véhicule immobilisé ou hors
 * service n'est jamais compté libre, et une barre « maintenance » non plus. */
export function freeOnDay(snapshot: Pick<DashboardSnapshot, "fleet" | "planning">, dayIndex: number) {
  const total = snapshot.fleet.reduce((s, f) => s + f.count, 0);
  const blocked = snapshot.fleet.filter(f => f.id === "maintenance" || f.id === "out").reduce((s, f) => s + f.count, 0);
  const busy = new Set(snapshot.planning.rows.filter((r: PlanningRow) => r.state !== "maintenance" && r.start <= dayIndex && r.end >= dayIndex).map(r => r.plate));
  return Math.max(0, total - blocked - busy.size);
}

const FLEET_PLURAL = { available: "Disponibles", rented: "Loués", reserved: "Réservés", maintenance: "Maintenance", out: "Hors service" };

export function PilotKpis({ snapshot, lang, onFleetStatus, onBill, onInvoices, onCollections, onAvailability, onAvailabilitySearch, onNew, access, mobileFinance, mobilePeriodControl, mobileOverview = false, mobileAfterMetrics, onReservations }: {
  snapshot: DashboardSnapshot; lang: Locale; mobileFinance?: React.ReactNode; mobilePeriodControl?: React.ReactNode;
  mobileOverview?: boolean; mobileAfterMetrics?: React.ReactNode; onReservations?: () => void;
  access?: { fleet: boolean; reservations: boolean; invoices: boolean };
  onFleetStatus?: (status: "rented" | "reserved" | "available" | "maintenance" | "out") => void;
  onInvoices?: () => void;
  onNew?: () => void;
  onBill?: () => void;
  onCollections?: (scope: CollectionFilter) => void;
  onAvailability?: (dayKey: string) => void;
  onAvailabilitySearch?: (dates: AvailabilityDates) => void;
}) {
  const fr = lang === "fr";
  const showFleet = access?.fleet ?? true;
  const showReservations = access?.reservations ?? true;
  const showInvoices = access?.invoices ?? true;
  const now = new Date(snapshot.now);
  const today = jourCivilMaroc(now);
  const kpi = (id: KpiData["id"]) => snapshot.kpis.find(k => k.id === id);
  const available = kpi("available"), occupancy = kpi("occupancy"), revenue = kpi("revenue"), unpaid = kpi("unpaid");
  // Display order belongs to this KPI; other fleet views keep their order.
  const fleet = orderedFleet(snapshot.fleet);
  const statusOrder = ["available", "rented", "maintenance", "reserved", "out"] as const;
  const distribution = [...fleet].sort((a, b) => statusOrder.indexOf(a.id) - statusOrder.indexOf(b.id));
  const total = fleet.reduce((s, f) => s + f.count, 0);
  const [day, setDay] = React.useState(1);
  const days = Array.from({ length: 7 }, (_, i) => ajouterJours(today, i));
  const dayFmt = new Intl.DateTimeFormat(fr ? "fr-MA" : "ar-MA", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
  const keys = days.map(cleJour);
  const demo = snapshot.source === "demo" ? buildDemoPlanning(now) : null;
  // Le planning de démonstration complet inclut les retards et immobilisations.
  const free = demo ? freeVehiclesOn(layoutFleetPlanning(demo.vehicles, demo.calendar, keys, keys[0], snapshot.now), day) : null;
  const dayOfMonth = Number(cleJour(today).slice(8, 10));
  // Delta neutre tant que le mois a moins de 10 jours : trop peu de jours
  // pour qu'une variation soit un signal (règle produit).
  const delta = revenue?.delta;
  const showDelta = delta != null && Number.isFinite(delta) && revenue?.prevTotal !== 0
    && !(revenue?.prevTotal == null && snapshot.source === "live" && revenue?.compareLabel);
  const revenueRange = formatPeriodRange(snapshot.period.from, snapshot.period.to, lang);
  const deltaTone = delta == null || delta === 0 || snapshot.period.key === "month" && dayOfMonth < 10 ? "neutral" : delta > 0 ? "success" : "danger";
  const TrendIcon = !delta ? Minus : delta > 0 ? ArrowUpRight : ArrowDownRight;
  const isNewRevenue = !!revenue?.compareLabel && revenue.value > 0
    && (revenue.prevTotal === 0 || (revenue.prevTotal == null && snapshot.source === "live"));
  const unbilled = snapshot.unbilledReservations;
  const showUnbilled = showReservations && (!!unbilled || !showInvoices || !!snapshot.warnings?.includes("kpis.unbilledReservations"));
  const showUnpaid = showInvoices && (!!unpaid || !showUnbilled || !!snapshot.warnings?.includes("kpis.unpaid"));
  const invoices = snapshot.actions.filter(item => item.kind === "unpaid");
  const unpaidCount = unpaid?.unpaidCount;
  const unpaidIncomplete = snapshot.warnings?.includes("kpis.unpaid");
  const unbilledIncomplete = snapshot.warnings?.includes("kpis.unbilledReservations");
  const overduePreview = invoices.filter(item => (item.invoiceDueInDays ?? 0) < 0);
  const overdue = snapshot.overdueInvoices;
  const overdueBalance = overdue?.amount ?? (overduePreview.every(item => item.amount != null)
    ? overduePreview.reduce((total, item) => total + (item.amount ?? 0), 0) : 0);
  // Sans indicateur autorisé, une liste vide ne prouve pas que le parc est vide.
  const fleetKnown = !!available && !snapshot.warnings?.includes("fleet");
  const financialScope = JSON.stringify([snapshot.source, snapshot.user.agency, snapshot.user.fullName, snapshot.user.role.fr]);
  const instrumentContext = JSON.stringify([snapshot.source, snapshot.user.agency, snapshot.user.fullName,
    snapshot.user.role.fr, snapshot.period.key]);

  const fleetDetails = <>
        <div className="pilot-inline-occupancy" data-kpi="occupancy">
          <span><span id="pilot-kpi-occupancy">{fr ? "Occupation" : "الإشغال"}</span> <bdi dir="ltr">{formatPct(fleetKnown && occupancy?.usableVehicles != null ? occupancy.value : undefined)}</bdi>{fleetKnown && occupancy?.occupiedCount != null && occupancy.usableVehicles != null && <> · </>}
          {fleetKnown && occupancy?.occupiedCount != null && occupancy.usableVehicles != null
            ? occupancy.usableVehicles === 0 ? (fr ? "Aucun véhicule utilisable" : "لا توجد مركبات قابلة للاستعمال")
              : (fr ? `${formatCount(occupancy.occupiedCount)} ${occupancy.occupiedCount === 1 ? "loué" : "loués"} sur ${formatCount(occupancy.usableVehicles)} utilisables`
                : `${formatCount(occupancy.occupiedCount)} مكتراة من ${formatCount(occupancy.usableVehicles)} قابلة للاستعمال`)
            : fleetKnown && occupancy?.compareLabel ? t(occupancy.compareLabel, lang) : undefined}
          </span>
          <KpiInformation lang={lang} label={fr ? "Comprendre le taux d’occupation" : "فهم نسبة الإشغال"}>
            <p>{fr ? "Taux d’occupation" : "نسبة الإشغال"} : <bdi dir="ltr">{formatPct(fleetKnown && occupancy?.usableVehicles != null ? occupancy.value : undefined)}</bdi></p>
            {fleetKnown && occupancy?.occupiedCount != null && occupancy.usableVehicles != null && <p>{formatCount(occupancy.occupiedCount)} / {formatCount(occupancy.usableVehicles)} {fr ? "véhicules utilisables" : "مركبات قابلة للاستعمال"}</p>}
            <p>{fr ? "Les véhicules immobilisés sont exclus du parc utilisable." : "تُستثنى المركبات المتوقفة من الأسطول القابل للاستعمال."}</p>
          </KpiInformation>
        </div>
        {onAvailabilitySearch ? (
          <DateAvailability today={cleJour(today)} lang={lang} onApply={onAvailabilitySearch} />
        ) : free != null ? <Popover>
          <PopoverTrigger className="pilot-check"><CalendarDays size={15} aria-hidden="true" />{fr ? "Vérifier une date" : "التحقق من تاريخ"}<ArrowRight size={15} className="pilot-dir" aria-hidden="true" /></PopoverTrigger>
          <PopoverContent className="pilot-date-popover" dir={fr ? "ltr" : "rtl"} align="start">
          <label className="pilot-free-on">
          <span>{fr ? "Libres le" : "متاحة يوم"}</span>
          <select value={day} onChange={e => { const d = Number(e.target.value); setDay(d); onAvailability?.(cleJour(days[d])); }}
            aria-label={fr ? "Choisir la date" : "اختيار التاريخ"}>
            {days.map((d, i) => <option key={i} value={i}>{i === 0 ? (fr ? "aujourd’hui" : "اليوم") : dayFmt.format(new Date(`${cleJour(d)}T12:00:00Z`))}</option>)}
          </select>
          <span className="pilot-free-on-n"><b dir="ltr">{formatCount(free)}</b> {fr ? (free > 1 ? "véhicules" : "véhicule") : "مركبة"}</span>
        </label>
          </PopoverContent>
        </Popover> : null}
  </>;
  const activeReservations = kpi("active");
  const reservationCount = revenue?.reservationCount;
  const fleetOperational = fleetKnown && total > 0 && available.value > 0;
  if (!showFleet && !showReservations && !showInvoices) return null;

  return (
    <section className="pilot-kpis" aria-label={fr ? "Indicateurs clés" : "المؤشرات الرئيسية"}>
      {showFleet && <KpiCard className="pilot-kpi" data-kpi="available" aria-labelledby="pilot-kpi-available">
        <h3 id="pilot-kpi-available"><span className="pilot-kpi-icon" aria-hidden="true"><CarFront size={20} /></span><span>{fr ? "Disponibilité de la flotte" : "توفر الأسطول"}</span></h3>
        {mobileOverview && fleetOperational && <span className="reference-operational">{fr ? "Opérationnel" : "جاهز للعمل"}</span>}
        <div className="pilot-fleet-stage">
          <div className="pilot-fleet-reading">
            <p className="pilot-kpi-value">{available && fleetKnown
              ? <bdi dir="ltr"><AnimatedNumber value={available.value} /> <span className="pilot-kpi-of">/ <AnimatedNumber value={total} /> <span className="sr-only">{fr ? "véhicules" : "مركبة"}</span></span></bdi>
              : "—"}</p>
            {available && fleetKnown && <p>{fr ? (available.value === 1 ? "véhicule disponible" : "véhicules disponibles") : "مركبات متوفرة"}</p>}
          </div>

        </div>
        {fleetKnown && <Popover>
          <PopoverTrigger asChild>
            <button type="button" className="pilot-fleet-trigger"
              aria-label={`${fr ? "Répartition du parc" : "توزيع الأسطول"} : ${distribution.map(f => `${t(FLEET_STATUS_LABEL[f.id], lang)} : ${formatCount(f.count)}`).join(", ")}`}>
              <span className="pilot-fleet-caption">{fr ? "Répartition du parc" : "توزيع الأسطول"}<ChevronDown size={15} aria-hidden="true" /></span>
              {!mobileOverview && total > 0 && total <= PARKING_LIMIT ? <FleetParking fleet={distribution} /> : <FleetStatusVisual fleet={distribution} context={instrumentContext} />}
              {total === 0 && <span className="pilot-fleet-empty">{fr ? "Aucun véhicule" : "لا توجد مركبات"}</span>}
              <span className="pilot-fleet-summary" aria-hidden="true">
                {distribution.filter(f => f.count > 0 || ["available", "rented", "maintenance"].includes(f.id)).map(f => <span key={f.id}>
                  <span>{mobileOverview && (f.id === "available" || f.id === "rented" || f.id === "maintenance")
                    ? f.id === "available" ? <CircleCheck size={16} className="reference-fleet-ok" /> : f.id === "rented" ? <CarFront size={16} /> : <Wrench size={15} />
                    : <i data-fleet={f.id} style={{ background: fleetStatusColor(f.id) }} />}{fr ? FLEET_PLURAL[f.id] : t(FLEET_STATUS_LABEL[f.id], lang)}</span><b dir="ltr">{formatCount(f.count)}</b>
                </span>)}
              </span>
            </button>
          </PopoverTrigger>
          <PopoverContent align="start" dir={fr ? "ltr" : "rtl"} className="pilot-fleet-popover">
            <p>{fr ? "Répartition du parc" : "توزيع الأسطول"}</p>
            {distribution.map(f => <button key={f.id} type="button" className="distribution-option"
              onClick={() => onFleetStatus?.(f.id)} disabled={!onFleetStatus}>
              <i style={{ background: fleetStatusColor(f.id) }} aria-hidden="true" />
              <span>{t(FLEET_STATUS_LABEL[f.id], lang)}</span><b dir="ltr">{formatCount(f.count)}</b>
            </button>)}
          </PopoverContent>
        </Popover>}
        {!mobileOverview && fleetDetails}
      </KpiCard>}

      {showReservations && <KpiCard className="pilot-kpi" data-kpi="revenue" data-wide-comparison={revenue?.prevTotal != null && Math.abs(Math.round(revenue.prevTotal)) >= 10_000_000 || undefined} aria-labelledby="pilot-kpi-revenue">
        <header>
          <div className="pilot-kpi-heading">
            <h3 id="pilot-kpi-revenue"><span className="pilot-kpi-icon" aria-hidden="true">{mobileOverview ? <Wallet size={20} /> : <ArrowUpRight size={20} />}</span><span>{fr ? "Encaissements" : "المبالغ المحصلة"}<span className="sr-only"> · {fr ? t(snapshot.period.label, lang).replace(/^./, letter => letter.toLowerCase()) : t(snapshot.period.label, lang)}</span></span></h3>
            {mobileOverview && onNew && <button className="reference-new" type="button" onClick={onNew}
              aria-label={fr ? "Nouvelle réservation" : "حجز جديد"}><Plus size={17} aria-hidden="true" />{fr ? "Nouveau" : "جديد"}</button>}
            <KpiInformation lang={lang} label={fr ? "Comprendre les encaissements" : "فهم الحجوزات شاملة الضريبة"}>
              <p>{fr ? "Montant encaissé des réservations" : "المبلغ المحصل من الحجوزات"} : {revenue ? <bdi dir="ltr">{formatMAD(revenue.value)}</bdi> : "—"}</p>
              <p>{t(snapshot.period.label, lang)} : <bdi>{revenueRange}</bdi></p>
              {revenue?.compareLabel && <p>{t(revenue.compareLabel, lang)}{revenue.prevTotal != null && <> : <bdi dir="ltr">{formatMAD(revenue.prevTotal)}</bdi></>}{showDelta && <> · <bdi dir="ltr">{formatSigned(delta, revenue.deltaUnit ?? "pct")}</bdi></>}</p>}
              {showDelta && snapshot.period.key === "month" && dayOfMonth < 10 && <p>{fr ? "Mois trop récent pour conclure" : "الشهر حديث جدًا للحكم"}</p>}
              <p>{fr ? "Par date de création · selon le statut actuel" : "حسب تاريخ الإنشاء · وفق حالة الدفع الحالية"}</p>
            </KpiInformation>
          </div>
          {!mobileOverview && mobilePeriodControl && <div className="pilot-mobile-period">{mobilePeriodControl}</div>}
          <div className="pilot-kpi-reading">
            <p className="pilot-kpi-value">{revenue ? <Money value={revenue.value} /> : "—"}</p>
            {showDelta && <span className="pilot-delta" data-tone={deltaTone} dir="ltr">
              <TrendIcon size={14} aria-hidden="true" />
              {formatSigned(delta, revenue?.deltaUnit ?? "pct")}
            </span>}
            {isNewRevenue && <span className="pilot-new-badge">{fr ? "Nouveau" : "جديد"}</span>}
          </div>
          <p className="pilot-revenue-range">{mobileOverview && <CalendarDays size={15} aria-hidden="true" />}<span className="pilot-revenue-period" aria-hidden="true">{t(snapshot.period.label, lang)} · </span><bdi>{revenueRange}</bdi></p>
          {revenue?.compareLabel && revenue.prevTotal !== 0 && !(revenue.prevTotal == null && snapshot.source === "live") && revenue.value > 0 && <p className="pilot-revenue-comparison">
            {fr && t(revenue.compareLabel, lang).startsWith("vs ") && <span>vs</span>}
            {revenue.prevTotal != null && <strong><bdi dir="ltr">{formatMAD(revenue.prevTotal)}</bdi></strong>}
            {fr ? t(revenue.compareLabel, lang).replace(/^vs /, "") : t(revenue.compareLabel, lang)}
          </p>}
          {showDelta && snapshot.period.key === "month" && dayOfMonth < 10 && <p className="pilot-kpi-note">{fr ? "Mois trop récent pour conclure" : "الشهر حديث جدًا للحكم"}</p>}
        </header>
        {revenue?.reservationCount === 0 && <div className="pilot-revenue-empty">
          <Banknote size={20} aria-hidden="true" />
          <p>{fr ? "Aucun paiement déclaré" : "لا توجد دفعات مسجلة"}<small>{fr ? "Les montants apparaîtront dès qu’une réservation créée sur la période sera payée." : "ستظهر المبالغ عند دفع حجز أُنشئ خلال الفترة."}</small></p>
          {onNew && <button type="button" onClick={onNew}>{fr ? "Nouvelle réservation" : "حجز جديد"}</button>}
        </div>}
        {revenue?.spark && revenue.reservationCount !== 0 && <RevenueTrace scope={financialScope} points={revenue.spark} from={snapshot.period.from} lang={lang} />}
        {mobileFinance && <div className="pilot-revenue-finance">{mobileFinance}</div>}
      </KpiCard>}

      {mobileOverview && showReservations && <KpiCard className="pilot-kpi reference-reservations" data-kpi="reservations" aria-labelledby="reference-reservations-title">
        <div className="pilot-kpi-heading">
          <h3 id="reference-reservations-title"><span className="pilot-kpi-icon" aria-hidden="true"><CalendarDays size={20} /></span>{fr ? "Réservations" : "الحجوزات"}</h3>
          <KpiInformation lang={lang} label={fr ? "À propos des réservations affichées" : "حول الحجوزات المعروضة"}>
            <p>{fr ? "Le nombre de réservations encaissées suit la période sélectionnée. La courbe représente les montants cumulés en MAD, pas le nombre de dossiers." : "يعتمد عدد الحجوزات المحصلة على الفترة المختارة. يمثل الرسم المبالغ التراكمية بالدرهم، لا عدد الملفات."}</p>
            {onReservations && <button type="button" onClick={onReservations}>{fr ? "Ouvrir les réservations" : "فتح الحجوزات"}</button>}
          </KpiInformation>
        </div>
        {mobilePeriodControl}
        <p className="reference-reservation-reading">
          <bdi>{reservationCount != null ? formatCount(reservationCount) : activeReservations ? formatCount(activeReservations.value) : "—"}</bdi>
          <span>{reservationCount != null || !activeReservations ? (fr ? "Réservations encaissées" : "حجوزات محصلة") : (fr ? "Locations en cours" : "كراءات جارية")}</span>
        </p>
        {revenue?.spark && revenue.spark.length >= 2 && revenue.reservationCount !== 0 && <div className="reference-reservation-chart">
          <span>{fr ? "Encaissements cumulés · MAD" : "المبالغ المحصلة تراكمياً · درهم"}</span>
          <RevenueTrace scope={financialScope} points={revenue.spark} from={snapshot.period.from} lang={lang} showPoints />
        </div>}
      </KpiCard>}
      {mobileAfterMetrics}
      {mobileOverview && showFleet && <details className="reference-fleet-detail">
        <summary><span className="pilot-kpi-icon" aria-hidden="true"><CarFront size={20} /></span>
          {fr ? "Disponibilité de la flotte" : "توفر الأسطول"} <ChevronRight className="pilot-dir" size={18} aria-hidden="true" />
        </summary>
        <div>{fleetDetails}</div>
      </details>}
      {(showUnpaid || showUnbilled) && <article className="pilot-kpi pilot-billing" data-kpi="collect" aria-label={fr ? "Facturation" : "الفوترة"}>
        {showUnbilled && <KpiCard as="section" className="pilot-billing-side" data-billing="unbilled" data-status={unbilled && (unbilled.count > 0 || unbilled.amount > 0) ? "pending" : !unbilledIncomplete && unbilled?.count === 0 && unbilled.amount === 0 ? "clear" : "unknown"} aria-labelledby="pilot-kpi-unbilled">
          <h3 id="pilot-kpi-unbilled"><span className="pilot-kpi-icon" aria-hidden="true"><FileClock className="pilot-status-default" size={20} /><CircleCheck className="pilot-status-check" size={20} /></span><span className="pilot-kpi-title">{fr ? "À facturer" : "للفوترة"}</span></h3>
          <p className="pilot-kpi-value" data-zero={unbilled?.amount === 0 && unbilled.count === 0 && !unbilledIncomplete || undefined}>{unbilled ? <Money value={unbilled.amount} /> : "—"}</p>
          <div className="pilot-billing-status pilot-billing-count">{unbilledIncomplete ? (fr ? "Données incomplètes" : "بيانات غير مكتملة") : unbilled && <>{unbilled.count === 0 && unbilled.amount === 0 && <CircleCheck size={14} aria-hidden="true" />}{fr ? (unbilled.count === 0 && unbilled.amount === 0 ? "Aucun dossier à facturer" : `${formatCount(unbilled.count)} ${unbilled.count === 1 ? "dossier" : "dossiers"} à facturer`) : unbilled.count === 0 && unbilled.amount === 0 ? "لا توجد ملفات للفوترة" : arabicUnbilledCount(unbilled.count)}</>}</div>
          {unbilled && unbilled.count > 0 && !unbilledIncomplete && <AverageFile count={unbilled.count} amount={unbilled.amount} lang={lang} />}
          {unbilled && unbilled.count > 0 && onBill && <button type="button" className="pilot-billing-action" onClick={onBill}
            aria-label={fr ? (unbilled.count === 1 ? "Voir le dossier à facturer" : `Voir les ${formatCount(unbilled.count)} dossiers à facturer`) : `عرض ${arabicUnbilledCount(unbilled.count)}`}>
            <span>{fr ? (unbilled.count === 1 ? "Voir le dossier" : "Voir les dossiers") : "عرض الملفات"}</span>
            <ArrowRight size={14} className="pilot-dir" aria-hidden="true" />
          </button>}
        </KpiCard>}
        {showUnpaid && <KpiCard as="section" className="pilot-billing-side" data-billing="unpaid" data-status={unpaid && unpaid.value > 0 ? "due" : !unpaidIncomplete && unpaid?.unpaidCount === 0 && unpaid.value === 0 ? "clear" : "unknown"} data-due={unpaid != null && unpaid.value > 0 || undefined} aria-labelledby="pilot-kpi-unpaid">
          <h3 id="pilot-kpi-unpaid"><span className="pilot-kpi-icon" aria-hidden="true"><ReceiptText className="pilot-status-default" size={20} /><CircleCheck className="pilot-status-check" size={20} /></span><span className="pilot-kpi-title"><span className="pilot-desktop-label">{fr ? "Factures impayées" : "فواتير غير مسددة"}</span><span className="pilot-mobile-label" aria-hidden="true">{fr ? "Impayées" : "فواتير غير مسددة"}</span></span></h3>
          <p className="pilot-kpi-value" data-zero={unpaid?.value === 0 && unpaidCount === 0 && !unpaidIncomplete || undefined}>{unpaid ? <Money value={unpaid.value} /> : "—"}</p>
          <div className="pilot-billing-status">
            {unpaidIncomplete ? <p>{fr ? "Données incomplètes" : "بيانات غير مكتملة"}</p> : unpaidCount === 0 && unpaid?.value === 0
              ? <p className="pilot-billing-clear"><CircleCheck size={14} aria-hidden="true" /><span><span className="pilot-desktop-label">{fr ? "Aucune facture impayée" : "لا توجد فواتير غير مسددة"}</span><span className="pilot-mobile-label" aria-hidden="true">{fr ? "Aucune facture" : "لا توجد فواتير غير مسددة"}</span></span></p>
              : unpaidCount != null && <div>{formatCount(unpaidCount)} {fr ? (unpaidCount === 1 ? "facture impayée" : "factures impayées") : "فواتير غير مسددة"}</div>}
            {overdueBalance > 0 && unpaid && <p className="pilot-overdue">
              {overdue || unpaidCount === invoices.length ? (fr ? "Dont factures en retard" : "منها متأخرة") : (fr ? "Factures en retard (aperçu)" : "متأخرة في المعاينة")} <bdi>{formatMAD(overdueBalance)}</bdi>
              {onCollections && <button type="button" className="pilot-billing-action" onClick={() => onCollections("overdue")}>
                {fr ? "Voir les factures en retard" : "عرض الفواتير المتأخرة"}<ArrowRight size={14} className="pilot-dir" aria-hidden="true" />
              </button>}
            </p>}
          </div>
          {!unpaidIncomplete && unpaid && (unpaid.value > 0 ? overdue && <DueRing share={overdueBalance / unpaid.value} lang={lang} /> : unpaidCount === 0 && <DueRing share={null} lang={lang} />)}
          {(onCollections || onInvoices) && <button type="button" className="pilot-billing-action" onClick={onCollections ? () => onCollections("outstanding") : onInvoices} aria-label={fr ? "Voir les factures impayées" : "عرض الفواتير غير المسددة"}>
            <span>{fr ? "Voir les factures" : "عرض الفواتير"}</span><ArrowRight size={14} className="pilot-dir" aria-hidden="true" />
          </button>}
        </KpiCard>}
      </article>}
    </section>
  );
}


/* ------------------------------------------------------------------ */
/*  ACTIONS PRIORITAIRES                                              */
/* ------------------------------------------------------------------ */
const ACTION_LIMIT = 4;
const SEVERITY_LABEL: Record<ActionItemData["severity"], L> = {
  critical: { fr: "Critique", ar: "حرج" }, high: { fr: "Urgent", ar: "عاجل" }, medium: { fr: "À surveiller", ar: "للمتابعة" },
};
// Verbe contextuel unique par type d'action (la donnée peut le préciser
// via actionLabel ; sinon on retombe sur ce verbe).
const FALLBACK_VERB: Partial<Record<ActionItemData["kind"], L>> = {
  late_return: { fr: "Traiter le retour", ar: "معالجة الإرجاع" },
  document: { fr: "Renouveler le document", ar: "تجديد الوثيقة" },
  unpaid: { fr: "Relancer le client", ar: "تذكير العميل" },
};

export function PilotActions({ actions, lang, onAction, partial }: {
  actions: ActionItemData[]; lang: Locale; onAction: (item: ActionItemData) => void; partial?: boolean;
}) {
  const fr = lang === "fr";
  const [expanded, setExpanded] = React.useState(false);
  const shown = expanded ? actions : actions.slice(0, ACTION_LIMIT);
  const remaining = actions.length - ACTION_LIMIT;
  return (
    <section className="pilot-panel pilot-actions" aria-labelledby="ck-actions-title">
      <header className="pilot-panel-head">
        <div>
          <p className="pilot-eyebrow">{fr ? "Actions prioritaires" : "إجراءات ذات أولوية"}</p>
          <h2 id="ck-actions-title" tabIndex={-1}>
            {fr ? `${formatCount(actions.length)} ${actions.length > 1 ? "actions" : "action"}` : `${formatCount(actions.length)} إجراءات`}
          </h2>
        </div>
      </header>
      {partial && <p className="pilot-notice" role="status">{fr ? "Liste partielle : certains dossiers sont indisponibles." : "القائمة غير مكتملة: بعض الملفات غير متاحة."}</p>}
      {actions.length === 0 ? (
        <div className="pilot-empty"><strong>{fr ? "Rien d’urgent" : "لا شيء عاجل"}</strong><span>{fr ? "Aucune action en attente." : "لا توجد إجراءات معلقة."}</span></div>
      ) : (
        <ol className="pilot-action-list">
          {shown.map(item => {
            const verb = item.actionLabel ? t(item.actionLabel, lang) : FALLBACK_VERB[item.kind] ? t(FALLBACK_VERB[item.kind]!, lang) : (fr ? "Ouvrir" : "فتح");
            const title = isolatePlates(localized(item.title, lang));
            return (
              <li key={item.id} className="pilot-action" data-severity={item.severity}>
                {/* Ligne entière cliquable : bouton étiré sous le contenu. */}
                <button type="button" className="pilot-row-hit" onClick={() => onAction(item)} aria-label={`${title} — ${verb}`} />
                <span className="pilot-sev" aria-hidden="true" />
                <div className="pilot-action-copy">
                  <span className="pilot-action-meta">{t(SEVERITY_LABEL[item.severity], lang)}</span>
                  <strong>{title}</strong>
                  <span className="pilot-action-detail">{isolatePlates(localized(item.detail, lang))}</span>
                </div>
                <div className="pilot-action-side">
                  {item.amount != null && <span className="pilot-amount" dir="ltr">{formatMAD(item.amount)}</span>}
                  <button type="button" className="pilot-btn" onClick={() => onAction(item)}>{verb}</button>
                </div>
              </li>
            );
          })}
        </ol>
      )}
      {remaining > 0 && (
        <button type="button" className="pilot-more" aria-expanded={expanded} onClick={() => setExpanded(v => !v)}>
          {expanded ? (fr ? "Réduire la liste" : "تقليص القائمة")
            : fr ? `Afficher les ${formatCount(remaining)} actions restantes` : `عرض ${formatCount(remaining)} إجراءات متبقية`}
        </button>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  MOUVEMENTS DU JOUR                                                */
/* ------------------------------------------------------------------ */
type MoveTab = "all" | "departures" | "returns" | "late";
const TONE_ROLE: Record<string, string> = { danger: "danger", warning: "warning", info: "info", success: "success", neutral: "neutral", brand: "neutral" };

export function PilotMovements({ snapshot, lang, onRow, onAll }: {
  snapshot: DashboardSnapshot; lang: Locale; onRow: (row: MovementRow) => void; onAll?: () => void;
}) {
  const fr = lang === "fr";
  const [tab, setTab] = React.useState<MoveTab>("all");
  const controlsId = React.useId();
  const { departures, returns } = snapshot.movements;
  const todayReturns = returns.filter(r => r.offsetDays === 0);
  const late = returns.filter(r => r.offsetDays < 0);
  const lists: Record<MoveTab, MovementRow[]> = {
    all: [...late, ...departures, ...todayReturns],
    departures, returns: todayReturns, late,
  };
  const rows = [...lists[tab]].sort((a, b) => (a.offsetDays < 0 ? -1 : 0) - (b.offsetDays < 0 ? -1 : 0) || a.at.localeCompare(b.at));
  const tabs: { id: MoveTab; label: L }[] = [
    { id: "all", label: { fr: "Tous", ar: "الكل" } },
    { id: "departures", label: { fr: "Départs", ar: "المغادرات" } },
    { id: "returns", label: { fr: "Retours", ar: "العودات" } },
    { id: "late", label: { fr: "Retours en retard", ar: "الإرجاعات المتأخرة" } },
  ];
  const empty: Record<MoveTab, L> = {
    all: { fr: "Aucun mouvement aujourd’hui", ar: "لا توجد حركات اليوم" },
    departures: { fr: "Aucun départ aujourd’hui", ar: "لا توجد مغادرات اليوم" },
    returns: { fr: "Aucun retour aujourd’hui", ar: "لا توجد عودات اليوم" },
    late: { fr: "Aucun retour en retard", ar: "لا توجد عودات متأخرة" },
  };
  const time = new Intl.DateTimeFormat("fr-MA", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Casablanca" });
  const hourOf = (iso: string) => {
    const [h, m] = time.format(new Date(iso)).split(":").map(Number);
    return h + m / 60;
  };
  const todayEvents = [...departures, ...todayReturns];
  const nowHour = hourOf(snapshot.now);

  return (
    <section className="pilot-panel pilot-moves" aria-labelledby="ck-activity-title">
      <header className="pilot-panel-head">
        <div>
          <p className="pilot-eyebrow">{fr ? "Aujourd’hui" : "اليوم"}</p>
          <h2 id="ck-activity-title" tabIndex={-1}>{fr ? "Mouvements du jour" : "حركات اليوم"}</h2>
        </div>
        {onAll && <button type="button" className="pilot-link" onClick={onAll}>{fr ? "Réservations" : "الحجوزات"}<ArrowRight size={16} className="pilot-dir" aria-hidden="true" /></button>}
      </header>
      {/* Frise 24 h : un marqueur par mouvement du jour, trait « maintenant ».
          Axe logique : 00h à droite en arabe (RTL), chiffres latins conservés. */}
      <div className="pilot-frieze" role="img"
        aria-label={fr ? `${todayEvents.length} mouvements prévus aujourd’hui` : `${todayEvents.length} حركات مبرمجة اليوم`}>
        {[0, 6, 12, 18, 24].map(h => <span key={h} className="pilot-frieze-tick" style={{ insetInlineStart: `${h / 24 * 100}%` }}>{String(h).padStart(2, "0")}h</span>)}
        <i className="pilot-frieze-now" style={{ insetInlineStart: `${nowHour / 24 * 100}%` }} />
        {todayEvents.map(e => <b key={`${e.kind}:${e.id}`} data-kind={e.kind} style={{ insetInlineStart: `${hourOf(e.at) / 24 * 100}%` }} />)}
      </div>
      <div className="pilot-tabs" role="tablist" aria-label={fr ? "Filtrer les mouvements" : "تصفية الحركات"}>
        {tabs.map(x => (
          <button key={x.id} type="button" role="tab" aria-selected={tab === x.id} aria-controls={controlsId} onClick={() => setTab(x.id)}>
            {t(x.label, lang)} <span className="pilot-count" dir="ltr">{lists[x.id].length}</span>
          </button>
        ))}
      </div>
      {rows.length === 0 ? (
        <div className="pilot-empty" role="tabpanel" id={controlsId}><strong>{t(empty[tab], lang)}</strong></div>
      ) : (
        <ol className="pilot-move-list" role="tabpanel" id={controlsId}>
          {rows.map(row => {
            const isLate = row.offsetDays < 0;
            const wa = whatsappLink(row, lang);
            return (
              <li key={`${row.kind}:${row.id}`} className="pilot-move">
                <button type="button" className="pilot-row-hit" onClick={() => onRow(row)}
                  aria-label={`${row.vehicle} · ${row.client} · ${t(row.status.label, lang)}`} />
                <time className="pilot-move-time" dateTime={row.at} dir="ltr">{isLate ? row.lateLabel : time.format(new Date(row.at))}</time>
                <span className="pilot-thumb" aria-hidden="true"><CarFront size={18} /></span>
                <div className="pilot-move-copy">
                  <strong>{row.vehicle} <MoroccanPlate plate={row.plate} size="sm" /></strong>
                  <span><bdi>{row.client}</bdi>{row.balance ? <> · <span className="pilot-amount" dir="ltr">{formatMAD(row.balance)}</span></> : null}</span>
                </div>
                <span className="pilot-badge" data-role={TONE_ROLE[row.status.tone]}>{t(row.status.label, lang)}</span>
                <div className="pilot-move-contact">
                  {row.phone && <a className="pilot-icon-btn" href={`tel:${row.phone.replace(/\s/g, "")}`}
                    aria-label={fr ? `Appeler ${row.client}` : `الاتصال بـ ${row.client}`}><Phone size={16} aria-hidden="true" /></a>}
                  {wa && <a className="pilot-icon-btn pilot-wa" href={wa} target="_blank" rel="noreferrer"
                    aria-label={fr ? `Écrire à ${row.client} sur WhatsApp` : `مراسلة ${row.client} عبر واتساب`}>
                    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.6.3-.2.2-.8.8-.8 2s.8 2.3.9 2.5c.1.2 1.6 2.5 4 3.5 1.5.6 2.1.7 2.8.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z"/></svg>
                  </a>}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
