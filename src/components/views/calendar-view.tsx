"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatMAD, formatDate } from "@/lib/format";
import { RESERVATION_STATUS } from "@/lib/constants";
import { ReservationStatusBadge } from "@/components/shared/badges";

import { AppIcon } from "@/components/shared/app-icon";
import { PageHeader } from "@/components/shared/page-header";
import { useI18n } from "@/lib/i18n";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";

/* ------------------------------------------------------------------
   FRISE (timeline) — refonte visuelle uniquement.
   La logique métier (fetch /api/calendar, statuts, handlers) est inchangée :
   RESERVATION_STATUS reste la source de vérité pour les libellés ; la palette
   ci-dessous ne concerne QUE les barres de la frise (bleu/orange/rouge/émeraude).
   ------------------------------------------------------------------ */
const BAR_TONES: Record<string, string> = {
  confirmed: "bg-blue-500 hover:bg-blue-600",
  active: "bg-orange-500 hover:bg-orange-600",
  completed: "bg-emerald-500 hover:bg-emerald-600",
  pending: "bg-slate-400 hover:bg-slate-500",
  no_show: "bg-slate-600 hover:bg-slate-700",
  overdue: "bg-red-500 hover:bg-red-600",
};

// Rayures blanches des barres « immobilisé » (le rouge reste la couleur de fond).
const HATCH = "repeating-linear-gradient(45deg, rgba(255,255,255,0.35) 0 4px, transparent 4px 8px)";

type RangeMode = "week" | "14d" | "month";
type Density = "comfort" | "compact";

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

interface ImmobilisationBlock {
  id: string;
  reference: string;
  startDate: string;
  endDate: string;
  openEnded: boolean;
  active: boolean;
  vehicle: { brand: string; model: string; plate: string };
}

interface CalEvent {
  id: string;
  reference: string;
  status: string;
  startDate: string;
  endDate: string;
  days: number;
  totalTTC: number;
  paymentStatus: string;
  vehicle: { brand: string; model: string; plate: string };
  client: { name: string };
}

/* Contrôle segmenté (Semaine | 14 jours | Mois / Confort | Compact) — purement visuel. */
function Segmented<T extends string>({
  value,
  onChange,
  options,
  ariaLabel,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  ariaLabel: string;
}) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className="inline-flex shrink-0 items-center gap-0.5 rounded-lg border border-slate-200 bg-slate-100 p-0.5"
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={cn(
            "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
            value === o.value
              ? "bg-white text-slate-900 shadow-sm"
              : "text-slate-500 hover:text-slate-800"
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function CalendarView() {
  const { lang, dir } = useI18n();
  const ar = lang === "ar";
  const tx = (fr: string, arabic: string) => ar ? arabic : fr;
  const [currentDate, setCurrentDate] = useState(new Date());
  const [events, setEvents] = useState<CalEvent[]>([]);
  const [blocks, setBlocks] = useState<ImmobilisationBlock[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDay, setSelectedDay] = useState<number | null>(null);

  /* --- État purement visuel de la frise (aucune incidence sur les données) --- */
  // null = défaut responsif : 7 jours sur mobile, 14 jours sur desktop.
  const [viewMode, setViewMode] = useState<RangeMode | null>(null);
  const [density, setDensity] = useState<Density>("comfort");
  const isMobile = useIsMobile();
  const mode: RangeMode = viewMode ?? (isMobile ? "week" : "14d");
  const compact = density === "compact";

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const monthKey = `${year}-${String(month + 1).padStart(2, "0")}`;
  const monthLabel = new Intl.DateTimeFormat(ar ? "ar-MA" : "fr-FR", { month: "long", year: "numeric" }).format(currentDate);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/calendar?month=${monthKey}`);
      if (res.ok) {
        const data = await res.json();
        setEvents(data.events || []);
        setBlocks(data.blocks || []);
      }
    } catch {} finally { setLoading(false); }
  }, [monthKey]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => { void loadData(); });
    return () => window.cancelAnimationFrame(frame);
  }, [loadData]);

  // Jours du mois (la fenêtre de la frise est toujours contenue dans ce mois :
  // le fetch mensuel existant couvre donc tout ce qui est affiché).
  const lastDay = new Date(year, month + 1, 0);
  const daysInMonth = lastDay.getDate();
  const days: number[] = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  // Fenêtre affichée : 7 / 14 jours ancrés sur le jour courant, ou mois entier.
  const step = mode === "week" ? 7 : mode === "14d" ? 14 : daysInMonth;
  const anchorDay = currentDate.getDate();
  const windowDays =
    mode === "month"
      ? days
      : days.slice(anchorDay - 1, Math.min(daysInMonth, anchorDay - 1 + step));
  const colCount = windowDays.length;

  // Événements pour un jour donné (inchangé)
  const dayBounds = (day: number) => ({
    start: new Date(year, month, day, 0, 0, 0),
    end: new Date(year, month, day, 23, 59, 59),
  });
  const getEventsForDay = (day: number): CalEvent[] => {
    const { start, end } = dayBounds(day);
    return events.filter((e) => new Date(e.startDate) <= end && new Date(e.endDate) >= start);
  };
  const getBlocksForDay = (day: number): ImmobilisationBlock[] => {
    const { start, end } = dayBounds(day);
    return blocks.filter((b) => new Date(b.startDate) <= end && new Date(b.endDate) >= start);
  };

  const today = new Date();
  const isToday = (day: number) =>
    today.getDate() === day && today.getMonth() === month && today.getFullYear() === year;

  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1));
  const goToday = () => setCurrentDate(new Date());
  // Navigation de la frise : réutilise setCurrentDate (le fetch mensuel suit).
  const goPrev = () =>
    mode === "month" ? prevMonth() : setCurrentDate(new Date(year, month, anchorDay - step));
  const goNext = () =>
    mode === "month" ? nextMonth() : setCurrentDate(new Date(year, month, anchorDay + step));

  // Libellés d'en-tête de la fenêtre affichée
  const rangeFmt = new Intl.DateTimeFormat(ar ? "ar-MA" : "fr-FR", { day: "numeric", month: "short" });
  const weekdayFmt = new Intl.DateTimeFormat(ar ? "ar-MA" : "fr-FR", { weekday: "short" });
  const rangeLabel =
    mode === "month"
      ? monthLabel
      : `${rangeFmt.format(new Date(year, month, windowDays[0]))} – ${rangeFmt.format(new Date(year, month, windowDays[colCount - 1]))} ${year}`;
  const prevLabel =
    mode === "week"
      ? tx("Semaine précédente", "الأسبوع السابق")
      : mode === "14d"
        ? tx("14 jours précédents", "١٤ يوماً سابقة")
        : tx("Mois précédent", "الشهر السابق");
  const nextLabel =
    mode === "week"
      ? tx("Semaine suivante", "الأسبوع التالي")
      : mode === "14d"
        ? tx("14 jours suivants", "١٤ يوماً تالية")
        : tx("Mois suivant", "الشهر التالي");

  // Stats du mois (inchangées)
  const monthRevenue = events.reduce((s, e) => s + (e.status !== "cancelled" ? e.totalTTC : 0), 0);
  const activeCount = events.filter((e) => e.status === "active").length;
  const confirmedCount = events.filter((e) => e.status === "confirmed").length;

  /* --- Lignes véhicules + segments de barres (géométrie d'affichage) --- */
  // Lignes dérivées des données chargées (aucun fetch supplémentaire).
  const rows = (() => {
    const map = new Map<string, { plate: string; brand: string; model: string; events: CalEvent[]; blocks: ImmobilisationBlock[] }>();
    const rowFor = (v: { brand: string; model: string; plate: string }) => {
      let r = map.get(v.plate);
      if (!r) {
        r = { plate: v.plate, brand: v.brand, model: v.model, events: [], blocks: [] };
        map.set(v.plate, r);
      }
      return r;
    };
    for (const e of events) rowFor(e.vehicle).events.push(e);
    for (const b of blocks) rowFor(b.vehicle).blocks.push(b);
    return [...map.values()].sort((a, b) => a.plate.localeCompare(b.plate));
  })();

  // Index [first..last] d'une plage dans la fenêtre affichée (réutilise dayBounds).
  const windowRange = (startIso: string, endIso: string): { first: number; last: number } | null => {
    const s = new Date(startIso);
    const e = new Date(endIso);
    let first = -1;
    let last = -1;
    for (let i = 0; i < colCount; i++) {
      const b = dayBounds(windowDays[i]);
      if (s <= b.end && e >= b.start) {
        if (first === -1) first = i;
        last = i;
      }
    }
    return first === -1 ? null : { first, last };
  };

  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const isOverdue = (e: CalEvent) => e.status !== "completed" && new Date(e.endDate) < startOfToday;
  const barTone = (e: CalEvent) => BAR_TONES[isOverdue(e) ? "overdue" : e.status] || BAR_TONES.pending;

  interface RowSeg {
    kind: "event" | "block";
    first: number;
    last: number;
    lane: number;
    event?: CalEvent;
    block?: ImmobilisationBlock;
  }

  const buildSegs = (row: (typeof rows)[number]): RowSeg[] => {
    const ranged: Omit<RowSeg, "lane">[] = [];
    for (const b of row.blocks) {
      const r = windowRange(b.startDate, b.endDate);
      if (r) ranged.push({ kind: "block", first: r.first, last: r.last, block: b });
    }
    for (const e of row.events) {
      const r = windowRange(e.startDate, e.endDate);
      if (r) ranged.push({ kind: "event", first: r.first, last: r.last, event: e });
    }
    ranged.sort((a, b) => a.first - b.first);
    // Répartition en « couloirs » pour les (rares) chevauchements d'un même véhicule.
    const laneEnd: number[] = [];
    return ranged.map((seg) => {
      let lane = laneEnd.findIndex((end) => end < seg.first);
      if (lane === -1) {
        lane = laneEnd.length;
        laneEnd.push(seg.last);
      } else {
        laneEnd[lane] = seg.last;
      }
      return { ...seg, lane };
    });
  };

  // Position verticale d'une barre selon densité + couloir.
  const barGeom = (lane: number, multi: boolean) => {
    if (!compact) {
      if (!multi) return "top-1/2 h-[28px] -translate-y-1/2";
      return lane === 0 ? "top-[6px] h-[24px]" : "top-[34px] h-[24px]";
    }
    if (!multi) return "top-1/2 h-[20px] -translate-y-1/2";
    return lane === 0 ? "top-[3px] h-[18px]" : "top-[27px] h-[18px]";
  };

  /* --- Glissement horizontal en bord de piste (mobile) = semaine préc./suiv. --- */
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const touchRef = useRef<{ x: number; y: number } | null>(null);
  const onTouchStart = (ev: React.TouchEvent) => {
    const t = ev.touches[0];
    touchRef.current = { x: t.clientX, y: t.clientY };
  };
  const onTouchEnd = (ev: React.TouchEvent) => {
    const start = touchRef.current;
    touchRef.current = null;
    const el = scrollerRef.current;
    if (!start || !el || !isMobile || mode === "month") return;
    const t = ev.changedTouches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    const atStart = el.scrollLeft <= 2;
    const atEnd = el.scrollLeft >= el.scrollWidth - el.clientWidth - 2;
    if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      if (dx > 0 && atStart) goPrev();
      else if (dx < 0 && atEnd) goNext();
    }
  };

  // Événements du jour sélectionné (inchangé)
  const selectedDayEvents = selectedDay ? getEventsForDay(selectedDay) : [];
  const selectedDayBlocks = selectedDay ? getBlocksForDay(selectedDay) : [];
  // « Voir tout » local : 3 éléments dépliés, pas de défilement interne.
  const [showAllDayEvents, setShowAllDayEvents] = useState(false);

  /* Corps du panneau « détails du jour », partagé entre la carte desktop
     et le tiroir mobile (mêmes données, mêmes handlers). */
  const detailBody = !selectedDay ? (
    <div className="flex flex-col items-center justify-center py-8 text-center">
      <AppIcon name="calendar" tone="neutral" size="xl" className="mb-2" />
      <p className="text-xs text-muted-foreground">Cliquez sur un jour pour voir les détails</p>
    </div>
  ) : selectedDayEvents.length === 0 && selectedDayBlocks.length === 0 ? (
    <div className="flex flex-col items-center justify-center py-8 text-center">
      <AppIcon name="success" tone="success" size="xl" className="mb-2" />
      <p className="text-xs text-muted-foreground">{tx("Aucune réservation ni immobilisation ce jour", "لا حجوزات ولا توقف للمركبات هذا اليوم")}</p>
    </div>
  ) : (
    <div className="space-y-2">
      {selectedDayBlocks.map((block) => (
        <div key={`block-${block.id}`} className="rounded-lg bg-destructive/5 p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="h-data-1">{block.vehicle.brand} {block.vehicle.model}</p>
            <span className="status-chip h-badge tone-danger">{tx("Immobilisé", "متوقفة")}</span>
          </div>
          <p className="h-ref mt-1" dir="ltr">{block.vehicle.plate} · {block.reference}</p>
          <p className="h-meta mt-1 tabular-nums">
            {formatDate(block.startDate)} → {block.openEnded ? tx("durée indéterminée", "مدة غير محددة") : formatDate(block.endDate)}
          </p>
        </div>
      ))}
      {(showAllDayEvents ? selectedDayEvents : selectedDayEvents.slice(0, 3)).map((e) => (
        <div key={e.id} className="rounded-lg p-3 hover:bg-surface-card-hover transition-colors">
          <div className="flex items-center justify-between gap-2">
            <p className="h-data-1 truncate">{e.vehicle.brand} {e.vehicle.model}</p>
            <ReservationStatusBadge status={e.status as keyof typeof RESERVATION_STATUS} />
          </div>
          <p className="h-data-2 mt-1 flex items-center gap-1.5 truncate">
            <AppIcon name="client" tone="neutral" size="sm" className="shrink-0" />
            <span className="truncate">{e.client.name}</span>
          </p>
          <div className="mt-1.5 flex items-end justify-between gap-2">
            <p className="h-ref tabular-nums">
              {e.reference} · {formatDate(e.startDate)} → {formatDate(e.endDate)} ({e.days}j)
            </p>
            <p className="h-amount-sm">{formatMAD(e.totalTTC)}</p>
          </div>
        </div>
      ))}
      {selectedDayEvents.length > 3 && (
        <Button
          variant="ghost"
          size="sm"
          className="w-full gap-1 text-xs text-muted-foreground"
          onClick={() => setShowAllDayEvents((v) => !v)}
          aria-expanded={showAllDayEvents}
        >
          {showAllDayEvents ? "Réduire" : `Voir tout (${selectedDayEvents.length})`}
        </Button>
      )}
    </div>
  );

  const legendItems = [
    { label: tx("Confirmée", "مؤكدة"), dot: "bg-blue-500", hatch: false },
    { label: tx("En cours", "جارية"), dot: "bg-orange-500", hatch: false },
    { label: tx("En retard", "متأخرة"), dot: "bg-red-500", hatch: false },
    { label: tx("Terminée", "منتهية"), dot: "bg-emerald-500", hatch: false },
    { label: tx("En attente", "قيد الانتظار"), dot: "bg-slate-400", hatch: false },
    { label: tx("Immobilisé", "متوقفة"), dot: "bg-red-500", hatch: true },
  ];

  return (
    <div className="space-y-6" dir={dir}>
      <PageHeader
        title={tx("Calendrier", "التقويم")}
        description={tx("Réservations et immobilisations", "الحجوزات وتوقف المركبات")}
        actions={<div className="flex w-full flex-wrap items-center justify-between gap-2 sm:w-auto sm:justify-end">
          <Button variant="outline" size="sm" onClick={goToday}>{tx("Aujourd'hui", "اليوم")}</Button>
        </div>}
      />

      {/* Stats rapides */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
        <Card className="p-4">
          <p className="h-eyebrow">{tx("Réservations", "الحجوزات")}</p>
          <p className="h-amount-lg mt-1 tabular-nums">{events.length}</p>
        </Card>
        <Card className="p-4">
          <p className="h-eyebrow">{tx("En cours", "جارية")}</p>
          <p className="h-amount-lg mt-1 tabular-nums text-success">{activeCount}</p>
        </Card>
        <Card className="p-4">
          <p className="h-eyebrow">{tx("Revenus mois", "مداخيل الشهر")}</p>
          <p className="h-amount-lg mt-1">{formatMAD(monthRevenue)}</p>
        </Card>
        <Card className="p-4">
          <p className="h-eyebrow">{tx("Immobilisés", "متوقفة")}</p>
          <p className="h-amount-lg mt-1 tabular-nums text-destructive">{blocks.filter((b) => b.active).length}</p>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-4">
        {/* Frise horizontale : lignes = véhicules, colonnes = jours */}
        <div className="lg:col-span-3">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            {/* En-tête de fenêtre : navigation + bascules vue / densité */}
            <div className="flex flex-col gap-2 border-b border-slate-200 p-3 sm:p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 flex-1 items-center justify-center gap-1 sm:justify-start">
                  <Button variant="outline" size="sm" onClick={goPrev} aria-label={prevLabel}>
                    <AppIcon name="chevron-left" size="sm" />
                    <span className="hidden lg:inline">{prevLabel}</span>
                  </Button>
                  <span className="h-data-1 min-w-0 truncate text-center tabular-nums" title={rangeLabel}>
                    <span className="md:hidden">{mode === "week" ? `${tx("Semaine du", "أسبوع")} ` : ""}</span>
                    {rangeLabel}
                  </span>
                  <Button variant="outline" size="sm" onClick={goNext} aria-label={nextLabel}>
                    <span className="hidden lg:inline">{nextLabel}</span>
                    <AppIcon name="chevron-right" size="sm" />
                  </Button>
                </div>
                <div className="hidden items-center gap-2 md:flex">
                  <Segmented
                    ariaLabel={tx("Période affichée", "الفترة المعروضة")}
                    value={mode}
                    onChange={setViewMode}
                    options={[
                      { value: "week", label: tx("Semaine", "أسبوع") },
                      { value: "14d", label: tx("14 jours", "١٤ يوماً") },
                      { value: "month", label: tx("Mois", "شهر") },
                    ]}
                  />
                  <Segmented
                    ariaLabel={tx("Densité d'affichage", "كثافة العرض")}
                    value={density}
                    onChange={setDensity}
                    options={[
                      { value: "comfort", label: tx("Confort", "مريح") },
                      { value: "compact", label: tx("Compact", "مضغوط") },
                    ]}
                  />
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 md:hidden">
                <Segmented
                  ariaLabel={tx("Période affichée", "الفترة المعروضة")}
                  value={mode}
                  onChange={setViewMode}
                  options={[
                    { value: "week", label: tx("Semaine", "أسبوع") },
                    { value: "14d", label: tx("14 jours", "١٤ يوماً") },
                    { value: "month", label: tx("Mois", "شهر") },
                  ]}
                />
                <Segmented
                  ariaLabel={tx("Densité d'affichage", "كثافة العرض")}
                  value={density}
                  onChange={setDensity}
                  options={[
                    { value: "comfort", label: tx("Confort", "مريح") },
                    { value: "compact", label: tx("Compact", "مضغوط") },
                  ]}
                />
              </div>
            </div>

            {/* Piste défilante */}
            <div className="relative">
              <div
                ref={scrollerRef}
                onTouchStart={onTouchStart}
                onTouchEnd={onTouchEnd}
                className={cn("overflow-x-auto scrollbar-thin transition-opacity", loading && "opacity-60")}
              >
                {/* Semaine mobile : la piste se cale sur 7 colonnes tapables ;
                    sinon gabarit 900 / 1100 px avec défilement horizontal. */}
                <div className={cn("min-w-[900px] md:min-w-[1100px]", isMobile && mode === "week" && "min-w-0")}>
                  {/* En-tête des jours */}
                  <div className="sticky top-0 z-30 flex border-b border-slate-200 bg-white">
                    <div className="sticky left-0 z-20 flex h-12 w-[140px] shrink-0 items-center border-r border-slate-200 bg-white px-3 md:w-[220px]">
                      <span className="h-eyebrow">{tx("Véhicule", "المركبة")}</span>
                    </div>
                    <div className="flex flex-1">
                      {windowDays.map((d) => {
                        const t = isToday(d);
                        return (
                          <div
                            key={d}
                            className={cn(
                              "flex h-12 min-w-[48px] flex-1 flex-col items-center justify-center border-l border-slate-100 md:min-w-[56px]",
                              t && "border-l-2 border-l-blue-500 bg-blue-50"
                            )}
                          >
                            <span className={cn("text-[10px] font-medium uppercase", t ? "text-blue-700" : "text-slate-400")}>
                              {weekdayFmt.format(new Date(year, month, d))}
                            </span>
                            <span className={cn("text-sm font-semibold tabular-nums", t ? "text-blue-700" : "text-slate-700")}>
                              {d}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Lignes véhicules */}
                  {rows.map((row) => {
                    const segs = buildSegs(row);
                    const multi = segs.some((s) => s.lane > 0);
                    const busy = new Set<number>();
                    for (const s of segs) for (let i = s.first; i <= s.last; i++) busy.add(windowDays[i]);
                    return (
                      <div key={row.plate} className={cn("flex border-b border-slate-100", compact ? "h-[48px]" : "h-[64px]")}>
                        {/* Colonne véhicule collante */}
                        <div className="sticky left-0 z-20 flex w-[140px] shrink-0 flex-col justify-center border-r border-slate-200 bg-white px-3 md:w-[220px]">
                          <p className="truncate text-sm font-medium text-slate-800">
                            {row.brand} {row.model}
                          </p>
                          {!compact && (
                            <p className="truncate text-[11px] text-slate-500" dir="ltr">{row.plate}</p>
                          )}
                        </div>
                        {/* Piste des jours + barres */}
                        <div className="relative flex flex-1">
                          {windowDays.map((d, i) => {
                            const t = isToday(d);
                            const free = !busy.has(d);
                            return (
                              <button
                                type="button"
                                key={d}
                                onClick={() => setSelectedDay(selectedDay === d ? null : d)}
                                title={free ? tx("Libre", "متاح") : undefined}
                                className={cn(
                                  "group relative min-w-[48px] flex-1 border-l border-slate-100 bg-white transition-colors hover:bg-slate-50 md:min-w-[56px]",
                                  t && "border-l-2 border-l-blue-500 bg-blue-50/60",
                                  selectedDay === d && "bg-blue-100/50"
                                )}
                              >
                                {free && (
                                  <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-[10px] text-slate-300 opacity-0 transition-opacity group-hover:opacity-100">
                                    {tx("Libre", "متاح")}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                          {/* Barres de réservation / immobilisation */}
                          <div className="pointer-events-none absolute inset-0 z-10">
                            {segs.map((s) => {
                              const left = `${(s.first / colCount) * 100}%`;
                              const width = `${((s.last - s.first + 1) / colCount) * 100}%`;
                              if (s.kind === "block") {
                                const b = s.block!;
                                return (
                                  <button
                                    key={`b-${b.id}`}
                                    type="button"
                                    onClick={() => setSelectedDay(windowDays[s.first])}
                                    title={`${tx("Immobilisé", "متوقفة")} · ${b.vehicle.plate} · ${b.reference}`}
                                    className={cn(
                                      "pointer-events-auto absolute flex items-center gap-1 overflow-hidden rounded-full bg-red-500 px-2 text-xs font-medium text-white shadow-sm hover:bg-red-600",
                                      barGeom(s.lane, multi)
                                    )}
                                    style={{ left, width, backgroundImage: HATCH }}
                                  >
                                    <span aria-hidden>⛔</span>
                                    <span className="hidden min-w-0 truncate md:inline">{b.vehicle.plate}</span>
                                  </button>
                                );
                              }
                              const e = s.event!;
                              const span = s.last - s.first + 1;
                              return (
                                <button
                                  key={`e-${e.id}`}
                                  type="button"
                                  onClick={() => setSelectedDay(windowDays[s.first])}
                                  title={`${e.client.name} · ${e.reference} · ${formatDate(e.startDate)} → ${formatDate(e.endDate)}`}
                                  className={cn(
                                    "pointer-events-auto absolute flex items-center overflow-hidden rounded-full px-2 text-xs font-medium text-white shadow-sm",
                                    barTone(e),
                                    barGeom(s.lane, multi)
                                  )}
                                  style={{ left, width }}
                                >
                                  {/* Desktop : nom du client, initiales si barre courte */}
                                  <span className="hidden min-w-0 truncate md:block">
                                    {span >= 3 ? e.client.name : initialsOf(e.client.name)}
                                  </span>
                                  {/* Mobile : pastille + 2 lettres */}
                                  <span className="flex items-center gap-1 md:hidden">
                                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-white/80" />
                                    {initialsOf(e.client.name)}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {rows.length === 0 && !loading && (
                    <div className="flex flex-col items-center justify-center gap-2 py-10 text-center">
                      <AppIcon name="calendar" tone="neutral" size="xl" />
                      <p className="text-xs text-muted-foreground">
                        {tx("Aucune réservation ni immobilisation sur cette période", "لا حجوزات ولا توقف للمركبات في هذه الفترة")}
                      </p>
                    </div>
                  )}
                </div>
              </div>
              {/* Indicateur de défilement horizontal (mobile) */}
              <div className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-white to-transparent md:hidden" />
            </div>

            {/* Légende */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-slate-100 px-3 py-2 sm:px-4">
              <span className="h-eyebrow">{tx("Légende", "مفتاح")} :</span>
              {legendItems.map((item) => (
                <span key={item.label} className="flex items-center gap-1.5 text-[11px] font-medium text-slate-600">
                  <span className={cn("h-2.5 w-2.5 rounded-full", item.dot)} style={item.hatch ? { backgroundImage: HATCH } : undefined} />
                  {item.label}
                </span>
              ))}
              <span className="ml-auto hidden text-[10px] text-slate-400 md:block">
                {tx("Glissez horizontalement pour voir plus de jours", "اسحب أفقياً لعرض المزيد من الأيام")}
              </span>
            </div>
            <p className="flex items-center justify-center gap-1 border-t border-slate-100 py-1.5 text-[10px] text-slate-400 md:hidden">
              {tx("Faites glisser pour parcourir les jours", "اسحب لعرض الأيام")} →
            </p>
          </div>
        </div>

        {/* Panneau latéral — détails du jour (desktop) */}
        <Card className="hidden lg:flex lg:flex-col">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">
              {selectedDay ? formatDate(new Date(year, month, selectedDay)) : tx("Sélectionnez un jour", "اختر يوماً")}
            </CardTitle>
            <CardDescription className="text-xs">
              {selectedDay
                ? `${selectedDayEvents.length} ${tx("réservation(s)", "حجز")} · ${selectedDayBlocks.length} ${tx("immobilisation(s)", "توقف")}`
                : tx("Cliquez sur un jour du calendrier", "انقر على يوم في التقويم")}
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0">{detailBody}</CardContent>
        </Card>
      </div>

      {/* Tiroir mobile — mêmes détails, logique existante (selectedDay) */}
      <Drawer open={isMobile && selectedDay !== null} onOpenChange={(o) => { if (!o) setSelectedDay(null); }}>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle className="text-base">
              {selectedDay ? formatDate(new Date(year, month, selectedDay)) : tx("Sélectionnez un jour", "اختر يوماً")}
            </DrawerTitle>
            <DrawerDescription className="text-xs">
              {selectedDay
                ? `${selectedDayEvents.length} ${tx("réservation(s)", "حجز")} · ${selectedDayBlocks.length} ${tx("immobilisation(s)", "توقف")}`
                : tx("Cliquez sur un jour du calendrier", "انقر على يوم في التقويم")}
            </DrawerDescription>
          </DrawerHeader>
          <div className="max-h-[60vh] overflow-y-auto px-4 pb-6">{detailBody}</div>
        </DrawerContent>
      </Drawer>
    </div>
  );
}
