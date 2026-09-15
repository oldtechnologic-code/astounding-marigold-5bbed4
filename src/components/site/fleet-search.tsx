"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck,
  Search,
  SlidersHorizontal,
  Users,
  Settings2,
  Fuel,
  ShieldCheck,
} from "lucide-react";
import { vehicleSlug } from "@/lib/utils";
import { formatMAD } from "@/lib/format";
import { useI18n } from "@/components/site/i18n-provider";
import { Button } from "@/components/ui/button";
import { Input, Select, FieldLabel } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { VehicleImage, statusLabelFrom, statusTone } from "@/components/site/vehicle-card";
import {
  PICKUP_HOUR,
  type AvailabilityResult,
  type AvailabilitySearchResponse,
  type AvailabilitySort,
} from "@/lib/types";

/**
 * MOTEUR DE RÉSERVATION DE L'ACCUEIL — recherche d'abord, véhicule ensuite.
 * ---------------------------------------------------------------------------
 * Le client ne choisit plus une voiture avant d'avoir dit quand et où : le
 * formulaire ne porte que la période (dates seules) et les deux lieux. Le
 * bouton lance une RECHERCHE de disponibilité (GET /api/public/search) et les
 * résultats deviennent le point de départ du tunnel — le véhicule se choisit
 * là, en connaissance de cause (prix calculé pour SA période).
 *
 * Structure de données
 *   requête   { startDate, endDate, pickup, dropoff }          (dates ISO calendário)
 *   réponse   AvailabilitySearchResponse {
 *               period  { startDate, endDate, days }            durée = jours calendaires
 *               pickupLocation / dropoffLocation                écho, pour l'en-tête de résultats
 *               fleetCount / busyCount                          « 9 sur 12 véhicules sont libres »
 *               results AvailabilityResult[]                    { vehicle(sans plaque), pricing }
 *             }
 *   état      SearchState = idle | loading | error | done      un seul état discriminant,
 *                                                             jamais de booléens croisés
 *
 * Filtrage
 *   1. Serveur : statut louable → aucune réservation active sur [start, end[
 *      → pricing de la période → tri total TTC croissant. (source : repo.searchFleetAvailability)
 *   2. Client : catégorie + tri, appliqués AU SEULEMENT à la réponse reçue.
 *      Aucun re-calcul de prix, aucune disponibilité inventée côté navigateur :
 *      le serveur reste la seule autorité sur « ce véhicule est libre ».
 *   3. Les lieux ne filtrent rien (le modèle n'attache pas un véhicule à une
 *      agence) ; une restitution hors du lieu de prise en charge est signalée.
 *
 * Obsolescence : les critères sont comparés à l'écho de la réponse ; dès
 * qu'ils bougent, un bandeau demande de relancer la recherche — aucun
 * résultat périmé n'est présenté comme valide.
 *
 * Échec réseau : message + issues de secours (flotte, contact). Jamais de
 * prix ni de disponibilité calculés dans le navigateur.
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

/** `2026-10-05` → `05/10/2026`, sans passage par `new Date()` : aucune
    dérive de fuseau sur une date calendaire (le site n'a pas de champ heure). */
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

/**
 * Heure conventionnelle posée sur les dates (le formulaire n'a plus de champ
 * heure) : le tunnel de réservation reçoit le même instant, donc le même
 * nombre de jours, que la recherche. `T10:00` sans décalage = heure locale.
 */
function periodISO(dateStr: string, hour: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, m - 1, d, hour).toISOString();
}

type SearchState =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "done"; data: AvailabilitySearchResponse };

export function FleetSearchForm() {
  const { t } = useI18n();
  const locations = t.booking.pickupLocations;

  const [startDate, setStartDate] = useState(todayInput);
  const [endDate, setEndDate] = useState(() => addDays(todayInput(), 2));
  const [pickup, setPickup] = useState(locations[0]);
  const [dropoff, setDropoff] = useState(locations[0]);
  const [state, setState] = useState<SearchState>({ kind: "idle" });
  const [notice, setNotice] = useState<string | null>(null);

  const resultsRef = useRef<HTMLDivElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  // Une réponse plus récente doit écraser la précédente (double clic, retours
  // de saisie rapides) : on garde une monnaie de requête.
  const tokenRef = useRef(0);

  const minEnd = useMemo(() => addDays(startDate, 1), [startDate]);

  // Le retour ne peut jamais précéder le départ : on le pousse plutôt que de
  // laisser un état invalide partir au serveur.
  useEffect(() => {
    if (endDate <= startDate) setEndDate(addDays(startDate, 1));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startDate]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const runSearch = useCallback(async () => {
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
  }, [dropoff, endDate, minEnd, pickup, startDate, t.booking.errorDates, t.booking.searchError]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runSearch();
  };

  const reset = () => setState({ kind: "idle" });

  const labelCls = "mb-1.5 block text-[10.5px] font-semibold uppercase tracking-[0.12em] text-foreground-faint";
  // Champs lisibles dès 320px ; en barre xl le rembourrage se resserre pour que
  // jj/mm/aaaa tienne dans sa cellule de grille.
  const fieldCls = "min-w-0 text-[13.5px] xl:px-2.5";

  // Aller simple : l'avertissement porte sur la sélection en cours, pas sur la
  // dernière réponse — le client doit le voir avant de lancer la recherche.
  const oneWay = Boolean(pickup) && pickup !== dropoff;

  return (
    <div>
      <form onSubmit={handleSubmit} className="p-4 sm:p-5">
        {/* Console < 768px (carte 2 colonnes) → barre de recherche 768px+
            (2 lignes) → barre une ligne 1280px+. Le véhicule a disparu de
            cette grille : il se choisit dans les résultats. */}
        <div className="grid grid-cols-2 gap-3 sm:gap-3.5 md:grid-cols-12 md:gap-3 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.35fr)_minmax(0,1.35fr)_auto]">
          <div className="min-w-0 md:order-1 md:col-span-3 xl:col-span-1">
            <FieldLabel htmlFor="hero-start-date" className={labelCls}>
              {t.booking.depart}
            </FieldLabel>
            <Input
              id="hero-start-date"
              type="date"
              className={fieldCls}
              value={startDate}
              min={todayInput()}
              onChange={(e) => setStartDate(e.target.value)}
              aria-label={t.booking.startDate}
            />
          </div>
          <div className="min-w-0 md:order-2 md:col-span-3 xl:col-span-1">
            <FieldLabel htmlFor="hero-end-date" className={labelCls}>
              {t.booking.retour}
            </FieldLabel>
            <Input
              id="hero-end-date"
              type="date"
              className={fieldCls}
              value={endDate}
              min={minEnd}
              onChange={(e) => setEndDate(e.target.value)}
              aria-label={t.booking.endDate}
            />
          </div>

          <div className="col-span-2 min-w-0 sm:col-span-1 md:order-3 md:col-span-3 xl:col-span-1">
            <FieldLabel htmlFor="hero-pickup" className={labelCls}>
              {t.booking.pickup}
            </FieldLabel>
            <Select
              id="hero-pickup"
              value={pickup}
              onChange={(e) => setPickup(e.target.value)}
              aria-label={t.booking.pickup}
              selectClassName="truncate"
            >
              {locations.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </Select>
          </div>
          <div className="col-span-2 min-w-0 sm:col-span-1 md:order-4 md:col-span-3 xl:col-span-1">
            <FieldLabel htmlFor="hero-dropoff" className={labelCls}>
              {t.booking.dropoff}
            </FieldLabel>
            <Select
              id="hero-dropoff"
              value={dropoff}
              onChange={(e) => setDropoff(e.target.value)}
              aria-label={t.booking.dropoff}
              selectClassName="truncate"
            >
              {locations.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </Select>
          </div>

          <div className="col-span-2 flex md:order-5 md:col-span-12 xl:col-span-1 xl:items-end">
            <Button
              type="submit"
              variant="primary"
              size="lg"
              disabled={state.kind === "loading"}
              aria-busy={state.kind === "loading"}
              className="mt-4 w-full md:mt-3 xl:mt-0 xl:h-[42px] xl:w-auto xl:px-5"
            >
              {state.kind === "loading" ? (
                <span className="h-3.5 w-3.5 shrink-0 animate-spin rounded-full border-[1.5px] border-white/70 border-t-transparent" aria-hidden="true" />
              ) : (
                <Search className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
              )}
              {state.kind === "loading" ? t.booking.searching : t.booking.searchBtn}
              {state.kind !== "loading" && (
                <ArrowRight className="rtl-flip h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
              )}
            </Button>
          </div>
        </div>

        {notice && (
          <p role="alert" className="mt-3 text-[12.5px] font-medium text-danger">
            {notice}
          </p>
        )}
        {oneWay && (
          <p className="mt-3 flex items-start gap-2 text-[12px] leading-5 text-foreground-soft">
            <ShieldCheck className="mt-px h-3.5 w-3.5 shrink-0 text-ok" aria-hidden="true" />
            {t.booking.oneWayNote}
          </p>
        )}
      </form>

      {state.kind !== "idle" && (
        <div
          ref={resultsRef}
          className="border-t border-border bg-warm-white/60 px-4 py-5 sm:px-5"
          aria-live="polite"
          aria-busy={state.kind === "loading"}
        >
          {state.kind === "loading" && <ResultsSkeleton />}
          {state.kind === "error" && <ResultsError message={state.message} />}
          {state.kind === "done" && (
            <ResultsList
              data={state.data}
              oneWay={oneWay}
              stale={
                state.data.period.startDate !== startDate ||
                state.data.period.endDate !== endDate ||
                state.data.pickupLocation !== pickup ||
                state.data.dropoffLocation !== dropoff
              }
              onEdit={reset}
              periodHref={(vehicle) =>
                `/reservation/${vehicleSlug(vehicle)}?${new URLSearchParams({
                  start: periodISO(startDate, PICKUP_HOUR),
                  end: periodISO(endDate, PICKUP_HOUR),
                  pickup,
                  dropoff,
                }).toString()}`
              }
            />
          )}
        </div>
      )}
    </div>
  );
}

// ============================================================
// RÉSULTATS — liste des véhicules libres, choix du véhicule ici
// ============================================================
function ResultsList({
  data,
  oneWay,
  stale,
  onEdit,
  periodHref,
}: {
  data: AvailabilitySearchResponse;
  oneWay: boolean;
  /** Les critères affichés ne correspondent plus à la réponse : à relancer. */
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

  // Filtrage purement local : la liste vient du serveur, on ne fait que la
  // parcourir (jamais recalculer un prix ou un statut).
  const shown = useMemo(() => {
    let list = data.results;
    if (category) list = list.filter((r) => r.vehicle.category.name === category);
    if (sort === "price_desc") list = [...list].sort((a, b) => b.pricing.totalTTC - a.pricing.totalTTC);
    else if (sort === "year_desc")
      list = [...list].sort((a, b) => b.vehicle.year - a.vehicle.year || a.pricing.totalTTC - b.pricing.totalTTC);
    else list = [...list].sort((a, b) => a.pricing.totalTTC - b.pricing.totalTTC);
    return list;
  }, [data.results, category, sort]);

  const days = data.period.days;
  const daysLabel = `${days} ${days > 1 ? t.booking.days : t.booking.day}`;

  return (
    <div>
      {stale && (
        <p className="mb-4 flex items-start gap-2 rounded-xl border border-amber-border bg-amber-bg px-3.5 py-2.5 text-[12px] font-medium leading-5 text-amber">
          <Search className="mt-px h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
          {t.booking.staleNotice}
        </p>
      )}
      {/* En-tête : ce qui a été trouvé, pour quelle période, et retour à la recherche */}
      <div className="flex flex-wrap items-end justify-between gap-x-5 gap-y-3">
        <div className="min-w-0">
          <h3 className="font-display text-[15px] font-bold tracking-[-0.015em] text-foreground sm:text-[16.5px]">
            {t.booking.resultsTitle}
            <span className="ms-2 inline-flex items-baseline gap-1 font-sans text-[12.5px] font-medium text-foreground-soft tnum">
              <strong className="font-display text-[16px] font-extrabold text-foreground">{shown.length}</strong>
              {data.fleetCount > shown.length && (
                <span className="text-foreground-faint">/ {data.fleetCount}</span>
              )}
              {t.fleet.results}
            </span>
          </h3>
          <p className="mt-1 text-[12px] font-medium text-foreground-soft">
            <span className="tnum">{formatDay(data.period.startDate)}</span>
            <span className="mx-1" aria-hidden="true">→</span>
            <span className="tnum">{formatDay(data.period.endDate)}</span>
            <span className="mx-1.5 text-border-strong" aria-hidden="true">/</span>
            <span className="tnum">{daysLabel}</span>
            <span className="mx-1.5 text-border-strong" aria-hidden="true">/</span>
            <span className="truncate">{data.pickupLocation}</span>
            {oneWay && <span className="whitespace-nowrap"> → {data.dropoffLocation}</span>}
          </p>
        </div>
        <button
          type="button"
          onClick={onEdit}
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-border-strong bg-white px-3.5 text-[12.5px] font-semibold text-foreground transition-colors hover:border-foreground/30"
        >
          <CalendarCheck className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
          {t.booking.editSearch}
        </button>
      </div>

      {/* Filtres locaux : catégorie + tri, seulement si le résultat s'y prête */}
      {data.results.length > 1 && (
        <div className="mt-4 flex flex-wrap items-center gap-2.5 border-y border-border py-3">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-foreground-faint">
            <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
            {t.fleet.filters}
          </span>
          <Select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label={t.fleet.category}
            className="inline-block min-w-0"
            selectClassName="h-9 min-w-0 py-0 text-[12.5px]"
          >
            <option value="">{t.fleet.all}</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
          <Select
            value={sort}
            onChange={(e) => setSort(e.target.value as AvailabilitySort)}
            aria-label={t.fleet.sort}
            className="inline-block min-w-0"
            selectClassName="h-9 min-w-0 py-0 text-[12.5px]"
          >
            <option value="price_asc">{t.fleet.priceAsc}</option>
            <option value="price_desc">{t.fleet.priceDesc}</option>
            <option value="year_desc">{t.fleet.newest}</option>
          </Select>
          {category && (
            <button
              type="button"
              onClick={() => setCategory("")}
              className="inline-flex h-9 items-center gap-1 rounded-full border border-border bg-white px-3 text-[12px] font-medium text-foreground-soft hover:text-foreground"
            >
              {category}
              <span aria-hidden="true">×</span>
              <span className="sr-only">{t.fleet.reset}</span>
            </button>
          )}
        </div>
      )}

      {shown.length > 0 ? (
        <ul className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((r) => (
            <AvailabilityResultCard key={r.vehicle.id} result={r} days={days} href={periodHref(r.vehicle)} />
          ))}
        </ul>
      ) : (
        <div className="mt-4 rounded-2xl border border-dashed border-border-strong bg-surface px-6 py-10 text-center">
          <p className="font-display text-[15px] font-bold text-foreground">{t.booking.resultsEmptyTitle}</p>
          <p className="mx-auto mt-2 max-w-md text-[13px] leading-6 text-foreground-soft">{t.booking.resultsEmptyDesc}</p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-4">
            <Link href="/vehicules" className="inline-flex text-[13.5px] font-semibold text-red hover:text-red-deep">
              {t.nav.fleet}
              <ArrowRight className="rtl-flip ms-1.5 h-4 w-4" />
            </Link>
            <Link href="/contact" className="inline-flex text-[13.5px] font-semibold text-foreground-soft hover:text-foreground">
              {t.contact.send}
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

/** Une ligne de résultat : le véhicule, son prix POUR CETTE PÉRIODE, l'action. */
function AvailabilityResultCard({
  result,
  days,
  href,
}: {
  result: AvailabilityResult;
  days: number;
  href: string;
}) {
  const { t } = useI18n();
  const { vehicle, pricing } = result;

  return (
    <li>
      <Link
        href={href}
        className="group panel panel-interactive flex h-full flex-col overflow-hidden focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-red/30"
        aria-label={`${vehicle.brand} ${vehicle.model} — ${formatMAD(pricing.totalTTC)}`}
      >
        <div className="relative">
          <VehicleImage
            vehicle={vehicle}
            className="aspect-[16/9] w-full"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          />
          <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-2.5">
            <Badge tone={statusTone(vehicle.status)} dot className="border-border/70 bg-white/90 backdrop-blur-sm">
              {statusLabelFrom(vehicle.status, t)}
            </Badge>
            <span className="rounded-full border border-border/70 bg-white/90 px-2 py-1 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-foreground-soft backdrop-blur-sm tnum">
              {days} {days > 1 ? t.booking.days : t.booking.day}
            </span>
          </div>
        </div>

        <div className="flex flex-1 flex-col p-4">
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-foreground-faint">
            {vehicle.category.name}
            <span className="mx-1.5 text-border-strong" aria-hidden="true">/</span>
            <span className="tabular-nums">{vehicle.year}</span>
          </p>
          <h4 className="mt-1 font-display text-[15.5px] font-bold leading-snug tracking-[-0.02em] text-foreground">
            {vehicle.brand} {vehicle.model}
          </h4>

          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-foreground-soft">
            <span className="inline-flex items-center gap-1">
              <Settings2 className="h-3 w-3 text-foreground-faint" strokeWidth={1.8} aria-hidden="true" />
              {TRANS_LABEL[vehicle.transmission] || vehicle.transmission}
            </span>
            <span className="inline-flex items-center gap-1">
              <Users className="h-3 w-3 text-foreground-faint" strokeWidth={1.8} aria-hidden="true" />
              {vehicle.seats}
            </span>
            <span className="inline-flex items-center gap-1">
              <Fuel className="h-3 w-3 text-foreground-faint" strokeWidth={1.8} aria-hidden="true" />
              {FUEL_LABEL[vehicle.fuelType] || vehicle.fuelType}
            </span>
          </div>

          <div className="mt-auto flex items-end justify-between gap-3 border-t border-border pt-3.5">
            <div className="min-w-0">
              <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-foreground-faint">
                {t.booking.priceForPeriod} <span className="normal-case tracking-normal">({t.booking.exclOptions})</span>
              </p>
              <p className="mt-1 font-display text-[18px] font-extrabold leading-none tracking-[-0.03em] text-foreground tnum">
                {formatMAD(pricing.totalTTC)}
              </p>
              <p className="mt-1 text-[11px] font-medium text-foreground-faint tnum">
                {formatMAD(pricing.dailyPriceHT)} {t.common.jul}
              </p>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-red px-3.5 py-2 text-[12.5px] font-semibold text-white transition-colors duration-200 group-hover:bg-red-deep">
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
      <p className="text-[13.5px] font-semibold text-danger">{message}</p>
      <div className="mt-4 flex flex-wrap items-center justify-center gap-4">
        <Link href="/vehicules" className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-foreground hover:text-red-deep">
          {t.nav.fleet}
          <ArrowRight className="rtl-flip h-4 w-4" />
        </Link>
        <Link href="/contact" className="inline-flex text-[13.5px] font-semibold text-foreground-soft hover:text-foreground">
          {t.contact.send}
        </Link>
      </div>
    </div>
  );
}
