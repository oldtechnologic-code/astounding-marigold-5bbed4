"use client";

import { useState, useMemo, useEffect } from "react";
import { SlidersHorizontal, X, SearchX } from "lucide-react";
import { useI18n } from "@/components/site/i18n-provider";
import type { PublicVehicle, VehicleCategory } from "@/lib/types";
import { VehicleCard } from "@/components/site/vehicle-card";
import { Reveal, stagger } from "@/components/site/reveal";
import { Select, Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useLiveVehicles } from "@/components/site/use-live-vehicles";

const TRANSMISSIONS = ["manuelle", "automatique"];
const FUELS = ["essence", "diesel", "hybride", "électrique"];
const SORTS = [
  { value: "default", labelKey: "defaultSort" as const },
  { value: "price_asc", labelKey: "priceAsc" as const },
  { value: "price_desc", labelKey: "priceDesc" as const },
  { value: "year_desc", labelKey: "newest" as const },
  { value: "year_asc", labelKey: "oldest" as const },
] as const;

const labelCls = "mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-foreground-faint";

/** Comparaison de libellé tolérante : accents, casse, marque du pluriel. */
function normalize(v: string): string {
  return v
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .replace(/s$/, "")
    .trim();
}

/**
 * Explorateur de flotte — barre d'outils ouverte (pas de carte géante) :
 * compteurs + tri en ligne, panneau de filtres à filets, puces actives.
 *
 * Les catégories sont adressables par URL (`?categorie=SUV`) : le pied de
 * page et les liens partagés ouvrent la flotte déjà filtrée.
 */
export function FleetExplorer({
  vehicles,
  categories,
}: {
  vehicles: PublicVehicle[];
  categories: VehicleCategory[];
}) {
  const { t } = useI18n();
  const liveVehicles = useLiveVehicles(vehicles);
  const [category, setCategory] = useState("");
  const [transmission, setTransmission] = useState("");
  const [fuel, setFuel] = useState("");
  const [seats, setSeats] = useState(0);
  const [maxPrice, setMaxPrice] = useState(0);
  const [sort, setSort] = useState("default");
  const [showFilters, setShowFilters] = useState(false);

  // Filtre initial depuis l'URL — lecture au montage uniquement, afin de
  // préserver le rendu statique de la page (aucun paramètre de recherche global).
  // La comparaison tolère accents, casse et pluriel (« Citadines » → « Citadine »).
  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get("categorie");
    if (!wanted) return;
    const match = categories.find((c) => normalize(c.name) === normalize(wanted));
    if (match) setCategory(match.name);
  }, [categories]);

  const filtered = useMemo(() => {
    let list = [...liveVehicles];
    if (category) list = list.filter((v) => v.category.name === category);
    if (transmission) list = list.filter((v) => v.transmission === transmission);
    if (fuel) list = list.filter((v) => v.fuelType === fuel);
    if (seats > 0) list = list.filter((v) => v.seats >= seats);
    if (maxPrice > 0) list = list.filter((v) => v.category.basePriceDay <= maxPrice);
    if (sort === "price_asc") list.sort((a, b) => a.category.basePriceDay - b.category.basePriceDay);
    else if (sort === "price_desc") list.sort((a, b) => b.category.basePriceDay - a.category.basePriceDay);
    else if (sort === "year_desc") list.sort((a, b) => b.year - a.year);
    else if (sort === "year_asc") list.sort((a, b) => a.year - b.year);
    return list;
  }, [liveVehicles, category, transmission, fuel, seats, maxPrice, sort]);

  const reset = () => {
    setCategory("");
    setTransmission("");
    setFuel("");
    setSeats(0);
    setMaxPrice(0);
    setSort("default");
  };

  const activeChips = [
    category ? { key: "cat", label: category, clear: () => setCategory("") } : null,
    transmission
      ? { key: "tr", label: transmission === "manuelle" ? t.fleet.manual : t.fleet.automatic, clear: () => setTransmission("") }
      : null,
    fuel ? { key: "fu", label: fuel.charAt(0).toUpperCase() + fuel.slice(1), clear: () => setFuel("") } : null,
    seats > 0 ? { key: "se", label: `${seats} ${t.vehicleDetail.seats}`, clear: () => setSeats(0) } : null,
    maxPrice > 0 ? { key: "pr", label: `≤ ${maxPrice} MAD`, clear: () => setMaxPrice(0) } : null,
  ].filter(Boolean) as { key: string; label: string; clear: () => void }[];

  const hasFilters = activeChips.length > 0;

  return (
    <div>
      {/* Barre d'outils : compteur + filtres + tri */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <p className="text-sm text-foreground-soft">
          <span className="font-display text-[17px] font-extrabold text-foreground tnum">{filtered.length}</span>{" "}
          {t.fleet.results}
        </p>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            className="inline-flex h-10 min-w-10 items-center justify-center gap-2 rounded-full border border-border-strong bg-white px-3.5 text-[13px] font-semibold text-foreground transition-colors duration-200 hover:border-foreground/30 lg:hidden"
            aria-expanded={showFilters}
            aria-controls="arc-fleet-filters"
          >
            <SlidersHorizontal className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            {t.fleet.filters}
            {hasFilters && (
              <span className="inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-red px-1 text-[10px] font-bold text-white tnum">
                {activeChips.length}
              </span>
            )}
          </button>
          <div className="hidden items-center gap-2 sm:flex">
            <label htmlFor="arc-sort" className="text-[13px] text-foreground-faint">
              {t.fleet.sort}
            </label>
            <Select
              id="arc-sort"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="w-auto"
              selectClassName="!h-10 !py-1 !pe-9 !ps-3.5 !text-[13px] !rounded-full"
            >
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>
                  {t.fleet[s.labelKey]}
                </option>
              ))}
            </Select>
          </div>
        </div>
      </div>

      {/* Panneau de filtres */}
      <div id="arc-fleet-filters" className={cn("pt-5", showFilters ? "block" : "hidden lg:block")}>
        <div className="grid grid-cols-1 gap-x-3 gap-y-4 rounded-2xl border border-border bg-surface p-4 min-[360px]:grid-cols-2 sm:grid-cols-3 sm:p-5 lg:grid-cols-[1.3fr_1fr_1fr_0.8fr_0.9fr] lg:items-end">
          <label className="col-span-1 block min-w-0 min-[360px]:col-span-2 sm:col-span-1">
            <span className={labelCls}>{t.fleet.category}</span>
            <Select value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">{t.fleet.all}</option>
              {categories.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </Select>
          </label>
          <label className="block min-w-0">
            <span className={labelCls}>{t.fleet.transmission}</span>
            <Select value={transmission} onChange={(e) => setTransmission(e.target.value)}>
              <option value="">{t.fleet.allTrans}</option>
              {TRANSMISSIONS.map((tr) => (
                <option key={tr} value={tr}>
                  {tr === "manuelle" ? t.fleet.manual : t.fleet.automatic}
                </option>
              ))}
            </Select>
          </label>
          <label className="block min-w-0">
            <span className={labelCls}>{t.fleet.fuel}</span>
            <Select value={fuel} onChange={(e) => setFuel(e.target.value)}>
              <option value="">{t.fleet.allFuel}</option>
              {FUELS.map((f) => (
                <option key={f} value={f}>
                  {f.charAt(0).toUpperCase() + f.slice(1)}
                </option>
              ))}
            </Select>
          </label>
          <label className="block min-w-0">
            <span className={labelCls}>{t.fleet.seats}</span>
            <Select value={seats} onChange={(e) => setSeats(Number(e.target.value))}>
              <option value={0}>{t.fleet.allSeats}</option>
              {[2, 4, 5, 7].map((s) => (
                <option key={s} value={s}>
                  {s} {t.vehicleDetail.seats}
                </option>
              ))}
            </Select>
          </label>
          <label className="col-span-1 block min-w-0 min-[360px]:col-span-2 sm:col-span-1">
            <span className={labelCls}>{t.fleet.maxPrice}</span>
            <Input
              type="number"
              inputMode="numeric"
              min={0}
              value={maxPrice || ""}
              placeholder="MAD"
              onChange={(e) => setMaxPrice(Number(e.target.value))}
            />
          </label>
          {hasFilters && (
            <button
              type="button"
              onClick={reset}
              className="col-span-2 min-h-10 justify-self-start text-[13px] font-semibold text-red transition-colors hover:text-red-deep lg:hidden"
            >
              {t.fleet.reset}
            </button>
          )}
        </div>

        {/* Puces de filtres actifs */}
        {hasFilters && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {activeChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={chip.clear}
                className="inline-flex items-center gap-1.5 rounded-full border border-border-strong bg-white py-1 pe-2 ps-3 text-[12px] font-medium text-foreground transition-colors duration-200 hover:border-red/40 hover:text-red-deep"
              >
                {chip.label}
                <span className="flex h-4.5 w-4.5 items-center justify-center rounded-full bg-ink/[0.06]">
                  <X className="h-3 w-3" strokeWidth={2.4} aria-hidden="true" />
                </span>
              </button>
            ))}
            <button
              type="button"
              onClick={reset}
              className="hidden text-[13px] font-semibold text-foreground-soft underline decoration-border-strong underline-offset-4 transition-colors hover:text-red-deep lg:inline-flex"
            >
              {t.fleet.reset}
            </button>
          </div>
        )}
      </div>

      {/* Tri mobile */}
      <div className="mt-4 flex items-center gap-2 sm:hidden">
        <label htmlFor="arc-sort-mobile" className="whitespace-nowrap text-[13px] text-foreground-faint">
          {t.fleet.sort}
        </label>
        <Select
          id="arc-sort-mobile"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          selectClassName="!py-2 !text-[13px]"
        >
          {SORTS.map((s) => (
            <option key={s.value} value={s.value}>
              {t.fleet[s.labelKey]}
            </option>
          ))}
        </Select>
      </div>

      {/* Résultats */}
      {filtered.length > 0 ? (
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-5">
          {/* Apparition en cascade : chaque carte se pose 55 ms après la
              précédente (plafonné à 6 crans, pour ne jamais faire
              attendre la fin de la grille). */}
          {filtered.map((v, i) => (
            <Reveal key={v.id} variant="card" delay={stagger(i, 55)} className="h-full">
              <VehicleCard vehicle={v} className="h-full" />
            </Reveal>
          ))}
        </div>
      ) : (
        <div className="mt-8 rounded-2xl border border-dashed border-border-strong bg-surface px-6 py-14 text-center sm:py-20">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-border bg-warm-white">
            <SearchX className="h-5 w-5 text-foreground-faint" aria-hidden="true" />
          </div>
          <p className="mt-5 font-display text-lg font-bold text-foreground">{t.fleet.noResult}</p>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-foreground-soft">{t.fleet.noResultDesc}</p>
          <button
            type="button"
            onClick={reset}
            className="mt-6 inline-flex h-11 items-center rounded-full border border-border-strong bg-white px-5 text-sm font-semibold text-foreground transition-colors duration-200 hover:border-red/40 hover:text-red-deep"
          >
            {t.fleet.reset}
          </button>
        </div>
      )}
    </div>
  );
}
