"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CalendarCheck,
  MapPin,
  Search,
  SlidersHorizontal,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { cn, vehicleSlug } from "@/lib/utils";
import { nowTime24h } from "@/lib/fr-datetime";
import { DEFAULT_DROPOFF_INDEX, DEFAULT_PICKUP_INDEX, locationAt } from "@/lib/content";
import {
  PICKUP_PRESET_EVENT,
  isPickupPresetEvent,
} from "@/lib/pickup-intent";
import { useI18n } from "@/components/site/i18n-provider";
import { Button } from "@/components/ui/button";
import { Select, FieldLabel } from "@/components/ui/input";
import { DateField, TimeField } from "@/components/ui/date-time-field";
import { Stepper } from "@/components/ui/stepper";
import { VehicleCardWithPricing } from "@/components/site/vehicle-card";
import type { AvailabilityResult, AvailabilitySearchResponse, AvailabilitySort } from "@/lib/types";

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

export function FleetSearchForm() {
  const { t, locale } = useI18n();
  const isAr = locale === "ar";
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

  /* Assistant en trois temps : Lieux → Dates & horaires → Véhicule.
     Un seul écran de champs à la fois, au lieu de tout empiler. */
  const WIZARD_STEPS = useMemo(
    () => [
      { label: t.booking.wizard.locations, fullLabel: `${t.booking.pickup} · ${t.booking.dropoff}` },
      { label: t.booking.wizard.schedule, fullLabel: `${t.booking.startDate} · ${t.booking.startTime}` },
      { label: t.booking.wizard.vehicle, fullLabel: t.booking.resultsTitle },
    ],
    [t],
  );
  const [step, setStep] = useState(0);
  const [maxVisited, setMaxVisited] = useState(0);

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

  /* HEURE RÉELLE DU VISITEUR — semée une seule fois, à l'ouverture du
     formulaire (donc côté navigateur seulement). Les initialiseurs de
     useState restent à « 09:00 », valeur neutre identique au rendu
     serveur : le serveur tourne en UTC et une heure calculée pendant le
     rendu produirait un HTML différent du premier rendu client (erreur
     d'hydratation). Départ et retour portent la même heure : avec la
     date de retour à J+2, la période proposée fait exactement 48 h.
     Une heure déjà modifiée par le visiteur (touched) n'est jamais
     écrasée, et l'heure ne suit pas l'horloge — elle est figée à
     l'ouverture, aucun re-rendu ne la fait avancer. */
  useEffect(() => {
    const now = nowTime24h();
    setStartTime((v) => (touched.startTime ? v : now));
    setEndTime((v) => (touched.endTime ? v : now));
    // Dépendances vides volontaires : graine posée UNE fois au montage,
    // « touched » étant lu tel qu'à l'ouverture (il est alors vide).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (endDate <= startDate) setEndDate(addDays(startDate, 1));
  }, [startDate]);

  /* LIEU TRANSMIS PAR LE SÉLECTEUR D'ACCUEIL — quand le visiteur clique
     sur « Réserver à la gare » (section lieu de prise en charge), le
     formulaire se place sur ce lieu sans rechargement ; il revient aussi
     à l'étape 1 pour que la sélection soit VISIBLE, sinon le client
     croirait atterrir sur un formulaire déjà rempli à son insu.
     L'ancre `#reservation` fait le défilement ; l'événement ne fait que
     pré-remplir (voir lib/pickup-intent.ts). */
  useEffect(() => {
    const onPreset = (event: Event) => {
      if (!isPickupPresetEvent(event)) return;
      const index = event.detail?.index;
      if (typeof index !== "number" || index < 0 || index >= locations.length) return;
      setPickupIdx(index);
      setStep(0);
    };
    window.addEventListener(PICKUP_PRESET_EVENT, onPreset);
    return () => window.removeEventListener(PICKUP_PRESET_EVENT, onPreset);
  }, [locations.length]);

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

  /* Champs vérifiés à chaque étape : on n'avance pas sur une erreur. */
  const STEP_FIELDS: string[][] = [
    ["pickup", "dropoff"],
    ["startDate", "startTime", "endDate", "endTime"],
    [],
  ];

  const goTo = useCallback(
    (index: number) => {
      setStep(index);
      setMaxVisited((m) => Math.max(m, index));
      setNotice(null);
    },
    [],
  );

  const goNext = () => {
    const fields = STEP_FIELDS[step] ?? [];
    setTouched((prev) => {
      const next = { ...prev };
      for (const f of fields) next[f] = true;
      return next;
    });
    const firstError = fields.map((f) => errors[f]).find(Boolean);
    if (firstError) {
      setNotice(firstError);
      return;
    }
    setNotice(null);
    goTo(Math.min(step + 1, WIZARD_STEPS.length - 1));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (step < WIZARD_STEPS.length - 1) {
      goNext();
      return;
    }
    void runSearch();
  };

  const reset = () => setState({ kind: "idle" });
  const oneWay = Boolean(pickup) && pickup !== dropoff;

  const lastStep = WIZARD_STEPS.length - 1;
  const isLast = step === lastStep;

  return (
    <div>
      {/* MOBILE : réserve basse resserrée (16 → 14 px) et numéroteur en
          registre serré — les champs remontent, rien ne disparaît.
          À partir de 640 px, l'écrin d'origine est repris tel quel. */}
      <form onSubmit={handleSubmit} data-arc-console="" className="px-4 pt-3.5 pb-4 sm:p-6 lg:p-7">
        {/* Indicateur d'étapes — le SEUL numéroteur du formulaire.
            Grille à colonnes égales : aucun libellé ne peut déborder à 320 px. */}
        <Stepper
          steps={WIZARD_STEPS}
          current={step}
          maxVisited={maxVisited}
          onSelect={goTo}
          word={t.booking.wizard.step}
          compact
          className="mb-3.5 sm:mb-5"
        />
        <p className="sr-only" aria-live="polite">
          {`${t.booking.wizard.step} ${step + 1} ${t.booking.wizard.of} ${WIZARD_STEPS.length} — ${WIZARD_STEPS[step].label}`}
        </p>

        {/* ——— ÉTAPE 1 : Lieux ——— */}
        {step === 0 && (
          <div className="space-y-4 lg:grid lg:grid-cols-2 lg:gap-6 lg:space-y-0">
            <div className="space-y-1.5">
              <FieldLabel htmlFor="hero-pickup" className="mb-0 text-[11px] font-bold uppercase tracking-[0.14em] text-foreground">
                {t.booking.pickup}
              </FieldLabel>
              <div className="relative">
                <MapPin className="pointer-events-none absolute start-3.5 top-1/2 z-10 h-[18px] w-[18px] -translate-y-1/2 text-red" strokeWidth={2} aria-hidden="true" />
                <Select
                  id="hero-pickup"
                  value={pickup}
                  onChange={(e) => selectLocation(e.target.value, setPickupIdx)}
                  aria-label={t.booking.pickup}
                  aria-invalid={!!errors.pickup && touched.pickup}
                  selectClassName={cn(
                    "h-11 rounded-xl bg-surface py-2 ps-11 pe-10 text-[14px] font-medium lg:ps-12 lg:pe-11 shadow-[inset_0_1px_0_rgba(0,0,0,0.02)] focus:border-red/40 focus:ring-[3px] focus:ring-red/10 truncate",
                    errors.pickup && touched.pickup ? "border-danger" : "border-border",
                  )}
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

            <div className="space-y-1.5">
              <FieldLabel htmlFor="hero-dropoff" className="mb-0 text-[11px] font-bold uppercase tracking-[0.14em] text-foreground">
                {t.booking.dropoff}
              </FieldLabel>
              <div className="relative">
                <MapPin className="pointer-events-none absolute start-3.5 top-1/2 z-10 h-[18px] w-[18px] -translate-y-1/2 text-red" strokeWidth={2} aria-hidden="true" />
                <Select
                  id="hero-dropoff"
                  value={dropoff}
                  onChange={(e) => selectLocation(e.target.value, setDropoffIdx)}
                  aria-label={t.booking.dropoff}
                  aria-invalid={!!errors.dropoff && touched.dropoff}
                  selectClassName={cn(
                    "h-11 rounded-xl bg-surface py-2 ps-11 pe-10 text-[14px] font-medium lg:ps-12 lg:pe-11 shadow-[inset_0_1px_0_rgba(0,0,0,0.02)] focus:border-red/40 focus:ring-[3px] focus:ring-red/10 truncate",
                    errors.dropoff && touched.dropoff ? "border-danger" : "border-border",
                  )}
                >
                  {locations.map((l) => (
                    <option key={l} value={l}>{l}</option>
                  ))}
                </Select>
              </div>
              {errors.dropoff && touched.dropoff && (
                <p className="flex items-center gap-1.5 text-[12px] font-medium text-danger"><AlertCircle className="h-3.5 w-3.5" />{errors.dropoff}</p>
              )}
              {oneWay && (
                <p className="flex items-start gap-2.5 rounded-xl border border-border bg-surface-muted px-3.5 py-2.5 text-[12px] leading-5 text-foreground-soft">
                  <ShieldCheck className="mt-px h-3.5 w-3.5 shrink-0 text-red" strokeWidth={2} aria-hidden="true" />
                  {t.booking.oneWayNote}
                </p>
              )}
            </div>
          </div>
        )}

        {/* ——— ÉTAPE 2 : Dates & horaires ———
            Alignement net date & heure sur 2 colonnes sans textes "Lieu de..." ni "24h". */}
        {step === 1 && (
          <div className="space-y-4 xl:grid xl:grid-cols-2 xl:gap-6 xl:space-y-0">
            {/* Prise en charge */}
            <div className="rounded-xl border border-border/70 bg-surface-muted/20 p-3.5 transition-colors duration-200 focus-within:border-red/40 sm:p-4 lg:p-5">
              <div className="mb-2.5 flex items-center gap-2">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-red/10 text-[11px] font-bold text-red ring-1 ring-red/20">
                  1
                </span>
                <p className="text-[11.5px] font-bold uppercase tracking-[0.12em] text-foreground">
                  {isAr ? "الاستلام" : "Prise en charge"}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:gap-5">
                <div className="min-w-0 space-y-1.5">
                  <FieldLabel htmlFor="hero-start-date" className="mb-0 text-[11px] font-semibold text-foreground-soft">
                    {isAr ? t.booking.startDate : "Date de prise *"}
                  </FieldLabel>
                  <DateField
                    id="hero-start-date"
                    value={startDate}
                    min={todayInput()}
                    onChange={(v) => { setStartDate(v); setTouched((p) => ({ ...p, startDate: true })); }}
                    onBlur={() => setTouched((p) => ({ ...p, startDate: true }))}
                    aria-label={t.booking.startDate}
                    aria-invalid={!!errors.startDate && touched.startDate}
                    className={errors.startDate && touched.startDate ? "border-danger" : undefined}
                  />
                  {errors.startDate && touched.startDate && (
                    <p className="flex items-center gap-1.5 text-[12px] font-medium text-danger">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      {errors.startDate}
                    </p>
                  )}
                </div>
                <div className="min-w-0 space-y-1.5">
                  <FieldLabel htmlFor="hero-start-time" className="mb-0 text-[11px] font-semibold text-foreground-soft">
                    {isAr ? t.booking.startTime : "Heure de prise *"}
                  </FieldLabel>
                  <TimeField
                    id="hero-start-time"
                    value={startTime}
                    step={900}
                    onChange={(v) => { setStartTime(v); setTouched((p) => ({ ...p, startTime: true })); }}
                    onBlur={() => setTouched((p) => ({ ...p, startTime: true }))}
                    aria-label={t.booking.startTime}
                    aria-invalid={!!errors.startTime && touched.startTime}
                    className={errors.startTime && touched.startTime ? "border-danger" : undefined}
                  />
                  {errors.startTime && touched.startTime && (
                    <p className="flex items-center gap-1.5 text-[12px] font-medium text-danger">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      {errors.startTime}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Restitution */}
            <div className="rounded-xl border border-border/70 bg-surface-muted/20 p-3.5 transition-colors duration-200 focus-within:border-gold/50 sm:p-4 lg:p-5">
              <div className="mb-2.5 flex items-center gap-2">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gold-soft text-[11px] font-bold text-gold-deep ring-1 ring-gold/30">
                  2
                </span>
                <p className="text-[11.5px] font-bold uppercase tracking-[0.12em] text-foreground">
                  {isAr ? "الإرجاع" : "Restitution"}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:gap-5">
                <div className="min-w-0 space-y-1.5">
                  <FieldLabel htmlFor="hero-end-date" className="mb-0 text-[11px] font-semibold text-foreground-soft">
                    {isAr ? t.booking.endDate : "Date de retour *"}
                  </FieldLabel>
                  <DateField
                    id="hero-end-date"
                    value={endDate}
                    min={minEnd}
                    onChange={(v) => { setEndDate(v); setTouched((p) => ({ ...p, endDate: true })); }}
                    onBlur={() => setTouched((p) => ({ ...p, endDate: true }))}
                    aria-label={t.booking.endDate}
                    aria-invalid={!!errors.endDate && touched.endDate}
                    className={errors.endDate && touched.endDate ? "border-danger" : undefined}
                  />
                  {errors.endDate && touched.endDate && (
                    <p className="flex items-center gap-1.5 text-[12px] font-medium text-danger">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      {errors.endDate}
                    </p>
                  )}
                </div>
                <div className="min-w-0 space-y-1.5">
                  <FieldLabel htmlFor="hero-end-time" className="mb-0 text-[11px] font-semibold text-foreground-soft">
                    {isAr ? t.booking.endTime : "Heure de retour *"}
                  </FieldLabel>
                  <TimeField
                    id="hero-end-time"
                    value={endTime}
                    step={900}
                    onChange={(v) => { setEndTime(v); setTouched((p) => ({ ...p, endTime: true })); }}
                    onBlur={() => setTouched((p) => ({ ...p, endTime: true }))}
                    aria-label={t.booking.endTime}
                    aria-invalid={!!errors.endTime && touched.endTime}
                    className={errors.endTime && touched.endTime ? "border-danger" : undefined}
                  />
                  {errors.endTime && touched.endTime && (
                    <p className="flex items-center gap-1.5 text-[12px] font-medium text-danger">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      {errors.endTime}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ——— ÉTAPE 3 : Véhicule ——— */}
        {isLast && (
          <div className="space-y-3">
            <dl className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface-muted/60 text-[12.5px]">
              <div className="flex items-baseline justify-between gap-3 px-3.5 py-2.5">
                <dt className="text-[11px] font-bold uppercase tracking-[0.1em] text-foreground-faint">{t.booking.pickup}</dt>
                <dd className="text-end font-medium text-foreground">
                  <span className="tnum">{formatDay(startDate)}</span>
                  <span className="mx-1 text-foreground-faint" aria-hidden="true">·</span>
                  <span className="tnum">{startTime}</span>
                  <span className="block truncate text-[11.5px] font-normal text-foreground-soft">{pickup}</span>
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3 px-3.5 py-2.5">
                <dt className="text-[11px] font-bold uppercase tracking-[0.1em] text-foreground-faint">{t.booking.dropoff}</dt>
                <dd className="text-end font-medium text-foreground">
                  <span className="tnum">{formatDay(endDate)}</span>
                  <span className="mx-1 text-foreground-faint" aria-hidden="true">·</span>
                  <span className="tnum">{endTime}</span>
                  <span className="block truncate text-[11.5px] font-normal text-foreground-soft">{dropoff}</span>
                </dd>
              </div>
            </dl>
            {oneWay && (
              <p className="flex items-start gap-2.5 rounded-xl border border-border bg-surface-muted px-3.5 py-2.5 text-[12px] leading-5 text-foreground-soft">
                <ShieldCheck className="mt-px h-3.5 w-3.5 shrink-0 text-red" strokeWidth={2} aria-hidden="true" />
                {t.booking.oneWayNote}
              </p>
            )}
          </div>
        )}

        {/* ——— Navigation de l'assistant ——— */}
        <div className="mt-5 flex items-stretch gap-2.5">
          {step > 0 && (
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={() => goTo(step - 1)}
              className="h-11 shrink-0 rounded-full px-5 text-[14px] font-semibold sm:h-12"
            >
              <ArrowLeft className="rtl-flip h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
              {t.booking.wizard.back}
            </Button>
          )}
          <Button
            type="submit"
            variant="primary"
            size="lg"
            disabled={state.kind === "loading"}
            aria-busy={state.kind === "loading"}
            className="btn-satin h-11 flex-1 rounded-full px-6 text-[14px] font-bold tracking-[-0.01em] sm:h-12 sm:text-[15px]"
          >
            {state.kind === "loading" ? (
              <span className="h-4 w-4 shrink-0 animate-spin rounded-full border-[2px] border-white/70 border-t-transparent" aria-hidden="true" />
            ) : isLast ? (
              <Search className="h-[18px] w-[18px]" strokeWidth={2.2} aria-hidden="true" />
            ) : null}
            {state.kind === "loading"
              ? t.booking.searching
              : isLast
                ? "Voir les véhicules disponibles"
                : t.booking.wizard.next}
            {state.kind !== "loading" && (
              <ArrowRight className="rtl-flip h-[18px] w-[18px]" strokeWidth={2.2} aria-hidden="true" />
            )}
          </Button>
        </div>

        {notice && (
          <div role="alert" className="mt-4 flex items-start gap-2.5 rounded-xl border border-danger-border bg-danger-bg px-4 py-3 text-[13px] font-medium text-danger">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />{notice}
          </div>
        )}
      </form>

      {state.kind !== "idle" && (
        <div ref={resultsRef} className="border-t border-border bg-surface-muted/50 px-4 py-6 sm:px-6" aria-live="polite" aria-busy={state.kind === "loading"}>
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
      <div className="mb-5 flex items-center gap-2">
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

      <div className="flex flex-wrap items-end justify-between gap-x-5 gap-y-3 rounded-xl bg-white px-4 py-3 ring-1 ring-black/[0.06]">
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
        <button type="button" onClick={onEdit} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-black/10 bg-white px-3.5 text-[12.5px] font-semibold text-foreground transition-colors hover:border-black/20">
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
        <div className="mt-4 rounded-2xl border border-dashed border-black/10 bg-white px-6 py-10 text-center">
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
  const { vehicle, pricing } = result;
  return (
    <li>
      <VehicleCardWithPricing
        vehicle={vehicle}
        href={href}
        pricing={{
          dailyPriceHT: pricing.dailyPriceHT,
          totalTTC: pricing.totalTTC,
          days: days,
        }}
      />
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
          <div key={i} className="overflow-hidden rounded-[22px] border border-[#ececec] bg-[#ffffff]">
            <div className="skeleton aspect-[7/5] w-full" />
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
