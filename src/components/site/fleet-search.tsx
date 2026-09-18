"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  CalendarCheck,
  Clock,
  MapPin,
  Search,
  SlidersHorizontal,
  Users,
  Settings2,
  Fuel,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { vehicleSlug } from "@/lib/utils";
import { formatMAD } from "@/lib/format";
import { DEFAULT_DROPOFF_INDEX, DEFAULT_PICKUP_INDEX, locationAt } from "@/lib/content";
import { useI18n } from "@/components/site/i18n-provider";
import { Button } from "@/components/ui/button";
import { Input, Select, FieldLabel } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { VehicleImage, statusLabelFrom, statusTone } from "@/components/site/vehicle-card";
import type { AvailabilityResult, AvailabilitySearchResponse, AvailabilitySort } from "@/lib/types";

/**
 * MOTEUR DE RÉSERVATION — Mobile-first, premium, simple
 * -------------------------------------------------------
 * Séquence logique demandée:
 * 1. Lieu prise  2. Lieu retour  3. Date prise  4. Date retour  5. Heure prise (24h)  6. Heure retour (24h)  7. Véhicule
 *
 * UX: cibles tactiles 52px, labels clairs uppercase, états focus visibles,
 * messages de validation précis, pas de débordement horizontal.
 * Heure en format 24h (09:00, 14:30...), pas AM/PM.
 */

const FUEL_LABEL: Record<string, string> = {
  essence: "Essence",
  diesel: "Diesel",
  hybride: "Hybride",
  électrique: "Électrique",
  electric: "Électrique",
};

const TRANS_LABEL: Record<string, string> = {
  manuelle: "Manuelle",
  automatique: "Automatique",
};

function formatDay(dateStr: string): string {
  const [y, m, d] = dateStr.split("-");
  return d && m && y ? `${d}/${m}/${y}` : dateStr;
}

function toDateInput(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function addDays(dateStr: string, n: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  return toDateInput(new Date(Date.UTC(y, m - 1, d + n)));
}

function todayInput(): string {
  return toDateInput(new Date());
}

function dateTimeToISO(dateStr: string, timeStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const [hh, mm] = timeStr.split(":").map(Number);
  return new Date(y, m - 1, d, hh || 0, mm || 0).toISOString();
}

type SearchState =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "done"; data: AvailabilitySearchResponse };

function openNativePicker(id: string): void {
  const el = document.getElementById(id);
  if (!(el instanceof HTMLInputElement)) return;
  try {
    el.showPicker();
  } catch {
    el.focus();
  }
}

export function FleetSearchForm() {
  const { t } = useI18n();
  const locations = t.booking.pickupLocations;

  const [startDate, setStartDate] = useState(todayInput);
  const [endDate, setEndDate] = useState(() => addDays(todayInput(), 2));
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("09:00");
  const [pickupIdx, setPickupIdx] = useState(DEFAULT_PICKUP_INDEX);
  const [dropoffIdx, setDropoffIdx] = useState(DEFAULT_DROPOFF_INDEX);
  const [state, setState] = useState<SearchState>({ kind: "idle" });
  const [notice, setNotice] = useState<string | null>(null);
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const pickup = locationAt(locations, pickupIdx);
  const dropoff = locationAt(locations, dropoffIdx);

  const selectLocation = (value: string, set: (i: number) => void) => {
    const i = locations.indexOf(value);
    if (i >= 0) set(i);
  };

  const resultsRef = useRef<HTMLDivElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const tokenRef = useRef(0);

  const minEnd = useMemo(() => addDays(startDate, 1), [startDate]);

  // Validation précise
  const errors = useMemo(() => {
    const e: Record<string, string> = {};
    if (!pickup) e.pickup = "Veuillez sélectionner un lieu de prise en charge.";
    if (!dropoff) e.dropoff = "Veuillez sélectionner un lieu de restitution.";
    if (!startDate) e.startDate = "Veuillez sélectionner une date de prise en charge.";
    if (!endDate) e.endDate = "Veuillez sélectionner une date de restitution.";
    if (!startTime) e.startTime = "Veuillez sélectionner une heure de prise en charge.";
    if (!endTime) e.endTime = "Veuillez sélectionner une heure de restitution.";
    if (startDate && endDate && endDate < startDate) {
      e.endDate = "La date de restitution doit être après la date de prise en charge.";
    }
    if (startDate && endDate && startDate === endDate && startTime && endTime && endTime <= startTime) {
      e.endTime = "L'heure de restitution doit être après l'heure de prise en charge.";
    }
    return e;
  }, [pickup, dropoff, startDate, endDate, startTime, endTime]);

  const hasErrors = Object.keys(errors).length > 0;

  useEffect(() => {
    if (endDate <= startDate) setEndDate(addDays(startDate, 1));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startDate]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const runSearch = useCallback(async () => {
    setTouched({ pickup: true, dropoff: true, startDate: true, endDate: true, startTime: true, endTime: true });
    if (Object.keys(errors).length > 0) {
      const first = Object.keys(errors)[0];
      setNotice(errors[first]);
      return;
    }
    if (endDate < minEnd) {
      setNotice(t.booking.errorDates);
      return;
    }
    setNotice(null);
    const token = ++tokenRef.current;
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    setState({ kind: "loading" });
    const params = new URLSearchParams({ startDate, endDate, pickup, dropoff });
    try {
      const res = await fetch(`/api/public/search?${params.toString()}`, {
        cache: "no-store",
        headers: { Accept: "application/json" },
        signal: ctrl.signal,
      });
      const data = await res.json().catch(() => null);
      if (token !== tokenRef.current) return;
      if (!res.ok) {
        setState({
          kind: "error",
          message: (data && typeof data.error === "string" && data.error) || t.booking.searchError,
        });
        return;
      }
      setState({ kind: "done", data: data as AvailabilitySearchResponse });
      requestAnimationFrame(() => {
        resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      });
    } catch {
      if (ctrl.signal.aborted || token !== tokenRef.current) return;
      setState({ kind: "error", message: t.booking.searchError });
    }
  }, [dropoff, endDate, minEnd, pickup, startDate, errors, t.booking.errorDates, t.booking.searchError]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runSearch();
  };

  const reset = () => setState({ kind: "idle" });
  const oneWay = Boolean(pickup) && pickup !== dropoff;

  return (
    <div>
      <form onSubmit={handleSubmit} data-arc-console="" className="p-5 sm:p-7">
        {/* Indicateur de progression — mobile first */}
        <div className="mb-6 flex items-center gap-2">
          <div className="flex items-center gap-1.5">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-red text-[11px] font-bold text-white">1</span>
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-foreground">Lieux</span>
          </div>
          <span className="h-px w-4 bg-border-strong" aria-hidden="true" />
          <div className="flex items-center gap-1.5">
            <span className="flex h-6 w-6 items-center justify-center rounded-full border border-border bg-surface text-[11px] font-bold text-foreground-faint">2</span>
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-foreground-faint">Dates</span>
          </div>
          <span className="h-px w-4 bg-border-strong" aria-hidden="true" />
          <div className="flex items-center gap-1.5">
            <span className="flex h-6 w-6 items-center justify-center rounded-full border border-border bg-surface text-[11px] font-bold text-foreground-faint">3</span>
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-foreground-faint">Horaires</span>
          </div>
          <span className="h-px w-4 bg-border-strong" aria-hidden="true" />
          <div className="flex items-center gap-1.5">
            <span className="flex h-6 w-6 items-center justify-center rounded-full border border-border bg-surface text-[11px] font-bold text-foreground-faint">4</span>
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-foreground-faint">Véhicule</span>
          </div>
        </div>

        <div className="flex flex-col gap-6">
          {/* ——— ÉTAPE 1: Lieux ——— */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-red-soft text-[10px] font-bold text-red">1</span>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-foreground">Lieu de prise en charge</p>
            </div>
            <div className="relative group">
              <MapPin className="pointer-events-none absolute left-3.5 top-1/2 z-10 h-[18px] w-[18px] -translate-y-1/2 text-red" strokeWidth={2.2} aria-hidden="true" />
              <Select
                id="hero-pickup"
                value={pickup}
                onChange={(e) => selectLocation(e.target.value, setPickupIdx)}
                aria-label={t.booking.pickup}
                aria-invalid={!!errors.pickup && touched.pickup}
                selectClassName={`h-[52px] rounded-xl bg-white pl-11 pr-10 text-[14px] font-medium shadow-[inset_0_1px_0_rgba(0,0,0,0.02)] focus:border-red/50 focus:ring-[3px] focus:ring-red/10 truncate ${errors.pickup && touched.pickup ? "border-danger" : "border-border"}`}
              >
                {locations.map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </Select>
            </div>
            {errors.pickup && touched.pickup && (
              <p className="flex items-center gap-1.5 text-[12px] font-medium text-danger"><AlertCircle className="h-3.5 w-3.5" />{errors.pickup}</p>
            )}
          </div>

          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-red-soft text-[10px] font-bold text-red">2</span>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-foreground">Lieu de restitution</p>
            </div>
            <div className="relative group">
              <MapPin className="pointer-events-none absolute left-3.5 top-1/2 z-10 h-[18px] w-[18px] -translate-y-1/2 text-red" strokeWidth={2.2} aria-hidden="true" />
              <Select
                id="hero-dropoff"
                value={dropoff}
                onChange={(e) => selectLocation(e.target.value, setDropoffIdx)}
                aria-label={t.booking.dropoff}
                aria-invalid={!!errors.dropoff && touched.dropoff}
                selectClassName={`h-[52px] rounded-xl bg-white pl-11 pr-10 text-[14px] font-medium shadow-[inset_0_1px_0_rgba(0,0,0,0.02)] focus:border-red/50 focus:ring-[3px] focus:ring-red/10 truncate ${errors.dropoff && touched.dropoff ? "border-danger" : "border-border"}`}
              >
                {locations.map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </Select>
            </div>
            {errors.dropoff && touched.dropoff && (
              <p className="flex items-center gap-1.5 text-[12px] font-medium text-danger"><AlertCircle className="h-3.5 w-3.5" />{errors.dropoff}</p>
            )}
          </div>

          {/* ——— ÉTAPE 2: Dates ——— */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-red-soft text-[10px] font-bold text-red">3</span>
                <FieldLabel className="mb-0 text-[11px] font-bold uppercase tracking-[0.16em] text-foreground">Date de prise</FieldLabel>
              </div>
              <div className="relative group">
                <button type="button" onClick={() => openNativePicker("hero-start-date")} aria-label={t.booking.startDate} tabIndex={-1} className="absolute inset-y-0 left-0 z-10 flex w-11 items-center justify-center text-red">
                  <Calendar className="h-[18px] w-[18px]" strokeWidth={2.2} aria-hidden="true" />
                </button>
                <Input
                  id="hero-start-date"
                  type="date"
                  value={startDate}
                  min={todayInput()}
                  onChange={(e) => { setStartDate(e.target.value); setTouched((p) => ({ ...p, startDate: true })); }}
                  onBlur={() => setTouched((p) => ({ ...p, startDate: true }))}
                  aria-label={t.booking.startDate}
                  aria-invalid={!!errors.startDate && touched.startDate}
                  className={`h-[52px] rounded-xl bg-white pl-11 pr-3 text-[14px] font-medium shadow-[inset_0_1px_0_rgba(0,0,0,0.02)] focus:border-red/50 focus:ring-[3px] focus:ring-red/10 ${errors.startDate && touched.startDate ? "border-danger" : "border-border"}`}
                />
              </div>
              {errors.startDate && touched.startDate && (
                <p className="flex items-center gap-1.5 text-[12px] font-medium text-danger"><AlertCircle className="h-3.5 w-3.5" />{errors.startDate}</p>
              )}
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-red-soft text-[10px] font-bold text-red">4</span>
                <FieldLabel className="mb-0 text-[11px] font-bold uppercase tracking-[0.16em] text-foreground">Date de retour</FieldLabel>
              </div>
              <div className="relative group">
                <button type="button" onClick={() => openNativePicker("hero-end-date")} aria-label={t.booking.endDate} tabIndex={-1} className="absolute inset-y-0 left-0 z-10 flex w-11 items-center justify-center text-red">
                  <Calendar className="h-[18px] w-[18px]" strokeWidth={2.2} aria-hidden="true" />
                </button>
                <Input
                  id="hero-end-date"
                  type="date"
                  value={endDate}
                  min={minEnd}
                  onChange={(e) => { setEndDate(e.target.value); setTouched((p) => ({ ...p, endDate: true })); }}
                  onBlur={() => setTouched((p) => ({ ...p, endDate: true }))}
                  aria-label={t.booking.endDate}
                  aria-invalid={!!errors.endDate && touched.endDate}
                  className={`h-[52px] rounded-xl bg-white pl-11 pr-3 text-[14px] font-medium shadow-[inset_0_1px_0_rgba(0,0,0,0.02)] focus:border-red/50 focus:ring-[3px] focus:ring-red/10 ${errors.endDate && touched.endDate ? "border-danger" : "border-border"}`}
                />
              </div>
              {errors.endDate && touched.endDate && (
                <p className="flex items-center gap-1.5 text-[12px] font-medium text-danger"><AlertCircle className="h-3.5 w-3.5" />{errors.endDate}</p>
              )}
            </div>
          </div>

          {/* ——— ÉTAPE 3: Horaires 24h ——— */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-red-soft text-[10px] font-bold text-red">5</span>
                <FieldLabel className="mb-0 text-[11px] font-bold uppercase tracking-[0.16em] text-foreground">Heure de prise <span className="normal-case tracking-normal text-foreground-faint">(24h)</span></FieldLabel>
              </div>
              <div className="relative group">
                <button type="button" onClick={() => openNativePicker("hero-start-time")} aria-label={t.booking.startTime} tabIndex={-1} className="absolute inset-y-0 left-0 z-10 flex w-11 items-center justify-center text-red">
                  <Clock className="h-[18px] w-[18px]" strokeWidth={2.2} aria-hidden="true" />
                </button>
                <Input
                  id="hero-start-time"
                  type="time"
                  step={900}
                  value={startTime}
                  onChange={(e) => { setStartTime(e.target.value); setTouched((p) => ({ ...p, startTime: true })); }}
                  onBlur={() => setTouched((p) => ({ ...p, startTime: true }))}
                  aria-label={t.booking.startTime}
                  aria-invalid={!!errors.startTime && touched.startTime}
                  className={`h-[52px] rounded-xl bg-white pl-11 pr-3 text-[14px] font-medium tabular-nums shadow-[inset_0_1px_0_rgba(0,0,0,0.02)] focus:border-red/50 focus:ring-[3px] focus:ring-red/10 ${errors.startTime && touched.startTime ? "border-danger" : "border-border"}`}
                />
              </div>
              <p className="text-[11px] text-foreground-faint">Format 24h — ex: 09:00, 13:30, 18:45</p>
              {errors.startTime && touched.startTime && (
                <p className="flex items-center gap-1.5 text-[12px] font-medium text-danger"><AlertCircle className="h-3.5 w-3.5" />{errors.startTime}</p>
              )}
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-red-soft text-[10px] font-bold text-red">6</span>
                <FieldLabel className="mb-0 text-[11px] font-bold uppercase tracking-[0.16em] text-foreground">Heure de retour <span className="normal-case tracking-normal text-foreground-faint">(24h)</span></FieldLabel>
              </div>
              <div className="relative group">
                <button type="button" onClick={() => openNativePicker("hero-end-time")} aria-label={t.booking.endTime} tabIndex={-1} className="absolute inset-y-0 left-0 z-10 flex w-11 items-center justify-center text-red">
                  <Clock className="h-[18px] w-[18px]" strokeWidth={2.2} aria-hidden="true" />
                </button>
                <Input
                  id="hero-end-time"
                  type="time"
                  step={900}
                  value={endTime}
                  onChange={(e) => { setEndTime(e.target.value); setTouched((p) => ({ ...p, endTime: true })); }}
                  onBlur={() => setTouched((p) => ({ ...p, endTime: true }))}
                  aria-label={t.booking.endTime}
                  aria-invalid={!!errors.endTime && touched.endTime}
                  className={`h-[52px] rounded-xl bg-white pl-11 pr-3 text-[14px] font-medium tabular-nums shadow-[inset_0_1px_0_rgba(0,0,0,0.02)] focus:border-red/50 focus:ring-[3px] focus:ring-red/10 ${errors.endTime && touched.endTime ? "border-danger" : "border-border"}`}
                />
              </div>
              <p className="text-[11px] text-foreground-faint">Format 24h — ex: 09:00, 13:30, 18:45</p>
              {errors.endTime && touched.endTime && (
                <p className="flex items-center gap-1.5 text-[12px] font-medium text-danger"><AlertCircle className="h-3.5 w-3.5" />{errors.endTime}</p>
              )}
            </div>
          </div>

          {/* ——— Bouton Rechercher ——— */}
          <div className="pt-2">
            <Button
              type="submit"
              variant="primary"
              size="lg"
              disabled={state.kind === "loading"}
              aria-busy={state.kind === "loading"}
              className="h-[56px] w-full rounded-full bg-red px-8 text-[15px] font-bold tracking-[-0.01em] shadow-[0_8px_20px_-8px_rgba(221,10,17,0.45),0_1px_2px_rgba(0,0,0,0.08)] transition-all hover:bg-red-deep hover:shadow-[0_12px_28px_-10px_rgba(221,10,17,0.5)] active:scale-[0.98] sm:text-[16px]"
            >
              {state.kind === "loading" ? (
                <span className="h-4 w-4 shrink-0 animate-spin rounded-full border-[2px] border-white/70 border-t-transparent" aria-hidden="true" />
              ) : (
                <Search className="h-[18px] w-[18px]" strokeWidth={2.2} aria-hidden="true" />
              )}
              {state.kind === "loading" ? t.booking.searching : "Voir les véhicules disponibles"}
              {state.kind !== "loading" && <ArrowRight className="rtl-flip h-[18px] w-[18px]" strokeWidth={2.2} aria-hidden="true" />}
            </Button>

            {notice && (
              <div role="alert" className="mt-4 flex items-start gap-2.5 rounded-xl border border-danger-border bg-danger-bg px-4 py-3 text-[13px] font-medium text-danger">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />{notice}
              </div>
            )}
            {oneWay && (
              <p className="mt-4 flex items-start gap-2.5 rounded-xl bg-amber-bg px-4 py-3 text-[12.5px] leading-5 text-amber ring-1 ring-amber-border">
                <ShieldCheck className="mt-px h-4 w-4 shrink-0 text-amber" strokeWidth={2} aria-hidden="true" />
                {t.booking.oneWayNote}
              </p>
            )}
          </div>
        </div>
      </form>

      {state.kind !== "idle" && (
        <div ref={resultsRef} className="border-t border-border bg-warm-white/60 px-4 py-6 sm:px-6" aria-live="polite" aria-busy={state.kind === "loading"}>
          {state.kind === "loading" && <ResultsSkeleton />}
          {state.kind === "error" && <ResultsError message={state.message} />}
          {state.kind === "done" && (
            <ResultsList
              data={state.data}
              oneWay={oneWay}
              stale={state.data.period.startDate !== startDate || state.data.period.endDate !== endDate || state.data.pickupLocation !== pickup || state.data.dropoffLocation !== dropoff}
              onEdit={reset}
              periodHref={(vehicle) => `/reservation/${vehicleSlug(vehicle)}?${new URLSearchParams({ start: dateTimeToISO(startDate, startTime), end: dateTimeToISO(endDate, endTime), pickup, dropoff }).toString()}`}
            />
          )}
        </div>
      )}
    </div>
  );
}

function ResultsList({
  data,
  oneWay,
  stale,
  onEdit,
  periodHref,
}: {
  data: AvailabilitySearchResponse;
  oneWay: boolean;
  stale: boolean;
  onEdit: () => void;
  periodHref: (vehicle: AvailabilityResult["vehicle"]) => string;
}) {
  const { t } = useI18n();
  const [category, setCategory] = useState("");
  const [sort, setSort] = useState<AvailabilitySort>("price_asc");

  const categories = useMemo(() => {
    const seen = new Map<string, string>();
    for (const r of data.results) if (!seen.has(r.vehicle.category.name)) seen.set(r.vehicle.category.name, r.vehicle.category.name);
    return [...seen.keys()];
  }, [data.results]);

  const shown = useMemo(() => {
    let list = data.results;
    if (category) list = list.filter((r) => r.vehicle.category.name === category);
    if (sort === "price_desc") list = [...list].sort((a, b) => b.pricing.totalTTC - a.pricing.totalTTC);
    else if (sort === "year_desc") list = [...list].sort((a, b) => b.vehicle.year - a.vehicle.year || a.pricing.totalTTC - b.pricing.totalTTC);
    else list = [...list].sort((a, b) => a.pricing.totalTTC - b.pricing.totalTTC);
    return list;
  }, [data.results, category, sort]);

  const days = data.period.days;
  const daysLabel = `${days} ${days > 1 ? t.booking.days : t.booking.day}`;

  return (
    <div>
      {/* Étape 7: Sélection véhicule — indicateur clair */}
      <div className="mb-5 flex items-center gap-2">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-red text-[11px] font-bold text-white">7</span>
        <h3 className="font-display text-[15px] font-bold tracking-[-0.015em] text-foreground sm:text-[16.5px]">Choisissez votre véhicule</h3>
        <span className="ms-2 inline-flex items-baseline gap-1 text-[12.5px] font-medium text-foreground-soft tnum">
          <strong className="font-display text-[16px] font-extrabold text-foreground">{shown.length}</strong> {t.fleet.results}
        </span>
      </div>

      {stale && (
        <p className="mb-4 flex items-start gap-2 rounded-xl border border-amber-border bg-amber-bg px-3.5 py-2.5 text-[12px] font-medium leading-5 text-amber">
          <Search className="mt-px h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
          {t.booking.staleNotice}
        </p>
      )}

      <div className="flex flex-wrap items-end justify-between gap-x-5 gap-y-3 rounded-xl bg-surface px-4 py-3 ring-1 ring-border">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-[12px] font-semibold text-foreground">
            <CheckCircle2 className="h-4 w-4 text-ok" /> Période confirmée
          </p>
          <p className="mt-1 text-[12px] font-medium text-foreground-soft">
            <span className="tnum font-semibold text-foreground">{formatDay(data.period.startDate)}</span>
            <span className="mx-1" aria-hidden="true">→</span>
            <span className="tnum font-semibold text-foreground">{formatDay(data.period.endDate)}</span>
            <span className="mx-1.5 text-border-strong" aria-hidden="true">·</span>
            <span className="tnum rounded-full bg-ink px-2 py-0.5 text-[11px] font-bold text-ivory">{daysLabel}</span>
          </p>
          <p className="mt-1 text-[11px] text-foreground-faint truncate">{data.pickupLocation}{oneWay && ` → ${data.dropoffLocation}`}</p>
        </div>
        <button type="button" onClick={onEdit} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-border-strong bg-white px-3.5 text-[12.5px] font-semibold text-foreground transition-colors hover:border-foreground/30">
          <CalendarCheck className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
          {t.booking.editSearch}
        </button>
      </div>

      {data.results.length > 1 && (
        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-foreground-faint">
            <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
            {t.fleet.filters}
          </span>
          <Select value={category} onChange={(e) => setCategory(e.target.value)} aria-label={t.fleet.category} className="inline-block min-w-0" selectClassName="h-9 min-w-0 py-0 text-[12.5px] rounded-full">
            <option value="">{t.fleet.all}</option>
            {categories.map((c) => (<option key={c} value={c}>{c}</option>))}
          </Select>
          <Select value={sort} onChange={(e) => setSort(e.target.value as AvailabilitySort)} aria-label={t.fleet.sort} className="inline-block min-w-0" selectClassName="h-9 min-w-0 py-0 text-[12.5px] rounded-full">
            <option value="price_asc">{t.fleet.priceAsc}</option>
            <option value="price_desc">{t.fleet.priceDesc}</option>
            <option value="year_desc">{t.fleet.newest}</option>
          </Select>
        </div>
      )}

      {shown.length > 0 ? (
        <ul className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((r) => (<AvailabilityResultCard key={r.vehicle.id} result={r} days={days} href={periodHref(r.vehicle)} />))}
        </ul>
      ) : (
        <div className="mt-4 rounded-2xl border border-dashed border-border-strong bg-surface px-6 py-10 text-center">
          <p className="font-display text-[15px] font-bold text-foreground">{t.booking.resultsEmptyTitle}</p>
          <p className="mx-auto mt-2 max-w-md text-[13px] leading-6 text-foreground-soft">{t.booking.resultsEmptyDesc}</p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-4">
            <Link href="/vehicules" className="inline-flex text-[13.5px] font-semibold text-red hover:text-red-deep">{t.nav.fleet}<ArrowRight className="rtl-flip ms-1.5 h-4 w-4" /></Link>
            <Link href="/contact" className="inline-flex text-[13.5px] font-semibold text-foreground-soft hover:text-foreground">{t.contact.send}</Link>
          </div>
        </div>
      )}
    </div>
  );
}

function AvailabilityResultCard({ result, days, href }: { result: AvailabilityResult; days: number; href: string }) {
  const { t } = useI18n();
  const { vehicle, pricing } = result;

  return (
    <li>
      <Link href={href} className="group panel panel-interactive flex h-full flex-col overflow-hidden focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-red/30">
        <div className="relative">
          <VehicleImage vehicle={vehicle} className="aspect-[16/9] w-full" sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" />
          <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-2.5">
            <Badge tone={statusTone(vehicle.status)} dot className="border-border/70 bg-white/90 backdrop-blur-sm">{statusLabelFrom(vehicle.status, t)}</Badge>
            <span className="rounded-full border border-border/70 bg-white/90 px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.08em] text-foreground backdrop-blur-sm tnum">{days} {days > 1 ? t.booking.days : t.booking.day} · {formatMAD(pricing.dailyPriceHT)}{t.common.jul}</span>
          </div>
          <div className="absolute bottom-2.5 right-2.5 hidden sm:flex">
            <span className="inline-flex items-center gap-1 rounded-full bg-ink/85 px-2.5 py-1 text-[10px] font-semibold text-ivory backdrop-blur-md">
              <CheckCircle2 className="h-3 w-3 text-emerald-400" /> Sélection claire
            </span>
          </div>
        </div>

        <div className="flex flex-1 flex-col p-4">
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-foreground-faint">{vehicle.category.name} <span className="mx-1.5 text-border-strong" aria-hidden="true">/</span><span className="tabular-nums">{vehicle.year}</span></p>
          <h4 className="mt-1 font-display text-[16px] font-bold leading-snug tracking-[-0.02em] text-foreground">{vehicle.brand} {vehicle.model}</h4>

          <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11.5px] text-foreground-soft">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-muted px-2 py-1"><Settings2 className="h-3 w-3 text-foreground-faint" strokeWidth={1.8} aria-hidden="true" />{TRANS_LABEL[vehicle.transmission] || vehicle.transmission}</span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-muted px-2 py-1"><Fuel className="h-3 w-3 text-foreground-faint" strokeWidth={1.8} aria-hidden="true" />{FUEL_LABEL[vehicle.fuelType] || vehicle.fuelType}</span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-muted px-2 py-1"><Users className="h-3 w-3 text-foreground-faint" strokeWidth={1.8} aria-hidden="true" />{vehicle.seats} places</span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-warm-white p-3 ring-1 ring-border/60">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-foreground-faint">Tarif / jour</p>
              <p className="mt-1 font-display text-[14px] font-bold tnum text-foreground">{formatMAD(pricing.dailyPriceHT)}<span className="text-[11px] font-medium text-foreground-faint"> HT</span></p>
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-foreground-faint">Durée</p>
              <p className="mt-1 font-display text-[14px] font-bold tnum text-foreground">{days} {days > 1 ? "jours" : "jour"}</p>
            </div>
            <div className="col-span-2 border-t border-border pt-2">
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-foreground-faint">Total période <span className="normal-case tracking-normal">TTC · hors options</span></p>
              <p className="mt-1 font-display text-[18px] font-extrabold leading-none tracking-[-0.03em] text-foreground tnum">{formatMAD(pricing.totalTTC)}</p>
            </div>
          </div>

          <div className="mt-auto flex items-center justify-between gap-3 border-t border-border pt-3.5">
            <p className="text-[11px] font-medium text-foreground-faint">Sélection visuelle claire</p>
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-red px-4 py-2 text-[12.5px] font-bold text-white transition-colors duration-200 group-hover:bg-red-deep">
              {t.booking.chooseVehicle}
              <ArrowRight className="rtl-flip h-3.5 w-3.5" strokeWidth={2.2} aria-hidden="true" />
            </span>
          </div>
        </div>
      </Link>
    </li>
  );
}

function ResultsSkeleton() {
  const { t } = useI18n();
  return (
    <div role="status" className="text-center sm:text-start">
      <p className="inline-flex items-center gap-2 text-[12.5px] font-semibold text-foreground-soft">
        <span className="h-3.5 w-3.5 animate-spin rounded-full border-[1.5px] border-red/60 border-t-transparent" aria-hidden="true" />
        {t.booking.searching}
      </p>
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="overflow-hidden rounded-2xl border border-border bg-surface">
            <div className="skeleton aspect-[16/9] w-full" />
            <div className="space-y-2.5 p-4">
              <div className="skeleton h-3 w-1/3 rounded-md" />
              <div className="skeleton h-4 w-2/3 rounded-md" />
              <div className="skeleton h-3 w-1/2 rounded-md" />
              <div className="skeleton mt-4 h-7 w-28 rounded-full" />
            </div>
          </div>
        ))}
      </div>
      <span className="sr-only">{t.booking.searching}</span>
    </div>
  );
}

function ResultsError({ message }: { message: string }) {
  const { t } = useI18n();
  return (
    <div role="alert" className="rounded-2xl border border-danger-border bg-danger-bg px-5 py-6 text-center">
      <p className="flex items-center justify-center gap-2 text-[13.5px] font-semibold text-danger"><AlertCircle className="h-4 w-4" />{message}</p>
      <div className="mt-4 flex flex-wrap items-center justify-center gap-4">
        <Link href="/vehicules" className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-foreground hover:text-red-deep">{t.nav.fleet}<ArrowRight className="rtl-flip h-4 w-4" /></Link>
        <Link href="/contact" className="inline-flex text-[13.5px] font-semibold text-foreground-soft hover:text-foreground">{t.contact.send}</Link>
      </div>
    </div>
  );
}
