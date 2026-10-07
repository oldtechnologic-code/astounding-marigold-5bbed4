"use client";

import { useState, useMemo, useEffect } from "react";
import {
  Car,
  Check,
  Fuel,
  SearchX,
  Settings2,
  SlidersHorizontal,
  Users,
  Wallet,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useI18n } from "@/components/site/i18n-provider";
import type { PublicVehicle, VehicleCategory } from "@/lib/types";
import { VehicleCard, FUEL_LABEL } from "@/components/site/vehicle-card";
import { Reveal, stagger } from "@/components/site/reveal";
import { Select, Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useLiveVehicles } from "@/components/site/use-live-vehicles";

/* Valeurs BRUTES envoyées à la base — jamais retouchées ici : ce sont
   celles que compare la flotte (`v.transmission === "manuelle"`, etc.). */
const TRANSMISSIONS = ["manuelle", "automatique"];
const FUELS = ["essence", "diesel", "hybride", "électrique"];
const SORTS = [
  { value: "default", labelKey: "defaultSort" as const },
  { value: "price_asc", labelKey: "priceAsc" as const },
  { value: "price_desc", labelKey: "priceDesc" as const },
  { value: "year_desc", labelKey: "newest" as const },
  { value: "year_asc", labelKey: "oldest" as const },
] as const;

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

interface FacetOption {
  /** Valeur comparée telle quelle au filtre — "" = aucun filtre. */
  value: string;
  label: string;
}

/**
 * UNE FACETTE — un intitulé, des pastilles de choix.
 *
 * C'est exactement la primitive de choix du configurateur de la page
 * d'accueil (`.arc-option`, globals.css) : même surface ivoire, même filet,
 * même état sélectionné au bordeaux de la marque. Le filtre n'est plus un
 * `<select>` anonyme mais une décision qu'on voit et qu'on reprend d'un
 * doigt. Seul le CONTENU change : la valeur part dans le même état React
 * qu'avant, la logique de filtrage n'est pas touchée.
 */
function Facet({
  id,
  label,
  icon: Icon,
  options,
  value,
  onSelect,
}: {
  id: string;
  label: string;
  icon: LucideIcon;
  options: FacetOption[];
  value: string;
  onSelect: (value: string) => void;
}) {
  return (
    <div className="arc-facet" role="group" aria-labelledby={`arc-facet-${id}`}>
      <p className="arc-facet__label" id={`arc-facet-${id}`}>
        <Icon className="arc-facet__icon" size={13} strokeWidth={1.8} aria-hidden="true" />
        {label}
      </p>
      <div className="arc-facet__chips">
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <button
              key={option.value || "all"}
              type="button"
              className={cn("arc-option", selected && "is-selected")}
              aria-pressed={selected}
              onClick={() => onSelect(option.value)}
            >
              <span className="arc-option__label">{option.label}</span>
              <Check className="arc-option__check" size={13} strokeWidth={2.8} aria-hidden="true" />
            </button>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Explorateur de flotte — le même parcours que la page d'accueil, appliqué
 * à la flotte entière : on AFFINE par facettes, on VOIT ses critères, on
 * DÉCOUVRE les véhicules.
 *
 * RIEN N'A CHANGÉ DANS LE FONCTIONNEMENT : mêmes états, mêmes valeurs
 * (`""` = pas de filtre, `0` = pas de plafond), mêmes comparaisons, mêmes
 * tris, même lecture du paramètre d'URL `?categorie=`, mêmes cartes
 * véhicule (emblème de marque compris) et même rafraîchissement live.
 * Seule la SURFACE des contrôles change : des selects, on passe à des
 * cartes de choix — et la barre d'outils laisse la place à un panneau
 * ivoire, comme le configurateur de la page d'accueil.
 *
 * Les catégories restent adressables par URL (`?categorie=SUV`) : le pied de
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
    fuel ? { key: "fu", label: FUEL_LABEL[fuel] ?? fuel.charAt(0).toUpperCase() + fuel.slice(1), clear: () => setFuel("") } : null,
    seats > 0 ? { key: "se", label: `${seats} ${t.vehicleDetail.seats}`, clear: () => setSeats(0) } : null,
    maxPrice > 0 ? { key: "pr", label: `≤ ${maxPrice} MAD`, clear: () => setMaxPrice(0) } : null,
  ].filter(Boolean) as { key: string; label: string; clear: () => void }[];

  const hasFilters = activeChips.length > 0;

  /* Les facettes — construites avec les MÊMES valeurs que les anciens
     selects, dans le même ordre : rien n'est ajouté, rien n'est retiré. */
  const facets = useMemo(
    () => [
      {
        id: "category",
        label: t.fleet.category,
        icon: Car,
        value: category,
        onSelect: setCategory,
        options: [
          { value: "", label: t.fleet.all },
          ...categories.map((c) => ({ value: c.name, label: c.name })),
        ] satisfies FacetOption[],
      },
      {
        id: "transmission",
        label: t.fleet.transmission,
        icon: Settings2,
        value: transmission,
        onSelect: setTransmission,
        options: [
          { value: "", label: t.fleet.allTrans },
          ...TRANSMISSIONS.map((tr) => ({
            value: tr,
            label: tr === "manuelle" ? t.fleet.manual : t.fleet.automatic,
          })),
        ] satisfies FacetOption[],
      },
      {
        id: "fuel",
        label: t.fleet.fuel,
        icon: Fuel,
        value: fuel,
        onSelect: setFuel,
        options: [
          { value: "", label: t.fleet.allFuel },
          ...FUELS.map((f) => ({
            value: f,
            label: FUEL_LABEL[f] ?? f.charAt(0).toUpperCase() + f.slice(1),
          })),
        ] satisfies FacetOption[],
      },
      {
        id: "seats",
        label: t.fleet.seats,
        icon: Users,
        value: String(seats),
        onSelect: (value: string) => setSeats(Number(value)),
        options: [
          { value: "0", label: t.fleet.allSeats },
          ...[2, 4, 5, 7].map((s) => ({ value: String(s), label: `${s} ${t.vehicleDetail.seats}` })),
        ] satisfies FacetOption[],
      },
    ],
    [categories, category, fuel, seats, t, transmission],
  );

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
            className="inline-flex h-10 min-w-10 items-center justify-center gap-2 rounded-full border border-border-strong bg-white px-3.5 text-[13px] font-semibold text-foreground transition-colors duration-200 hover:border-red/40 hover:text-red-deep lg:hidden"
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
              selectClassName="!h-10 !py-1 !pe-9 !ps-3.5 !text-[13px] !rounded-full lg:!h-12 lg:!py-2 lg:!pe-10 lg:!ps-4 lg:!text-[14px]"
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

      {/* Panneau de facettes — sur mobile il s'ouvre à la demande (le
          bouton « Filtres » au-dessus), sur grand écran il est toujours
          là. Aucun champ n'a changé de valeur : seuls les contrôles. */}
      <div id="arc-fleet-filters" className={cn("arc-fleet__panel", showFilters ? "block" : "hidden lg:block")}>
        <div className="arc-fleet__facets">
          {facets.map((facet) => (
            <Facet
              key={facet.id}
              id={facet.id}
              label={facet.label}
              icon={facet.icon}
              options={facet.options}
              value={facet.value}
              onSelect={facet.onSelect}
            />
          ))}

          {/* Tarif maximal — un CHAMP, pas des paliers : la valeur reste
              libre, exactement comme avant. */}
          <div className="arc-facet arc-facet--price">
            <label className="arc-facet__label" htmlFor="arc-fleet-price">
              <Wallet className="arc-facet__icon" size={13} strokeWidth={1.8} aria-hidden="true" />
              {t.fleet.maxPrice}
            </label>
            <Input
              id="arc-fleet-price"
              type="number"
              inputMode="numeric"
              min={0}
              value={maxPrice || ""}
              placeholder="MAD"
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="!h-11 !rounded-lg !text-[13px] lg:!h-12 lg:!text-[14px]"
            />
          </div>
        </div>
      </div>

      {/* Critères actifs — HORS du panneau : sur téléphone, ils restent
          visibles même panneau refermé, et se retirent d'un appui. */}
      {hasFilters && (
        <div className="arc-fleet__active">
          {activeChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={chip.clear}
              className="arc-chip"
              aria-label={`${chip.label} — retirer`}
            >
              {chip.label}
              <span className="arc-chip__x" aria-hidden="true">
                <X className="h-3 w-3" strokeWidth={2.6} />
              </span>
            </button>
          ))}
          <button type="button" onClick={reset} className="arc-fleet__reset">
            {t.fleet.reset}
          </button>
        </div>
      )}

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

      {/* Résultats — le filet champagne sépare les critères de la flotte. */}
      {filtered.length > 0 ? (
        <>
          <div className="arc-fleet__sep" aria-hidden="true" />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-5">
            {/* Apparition en cascade : chaque carte se pose 55 ms après
                la précédente (plafonné à 6 crans, pour ne jamais faire
                attendre la fin de la grille). */}
            {filtered.map((v, i) => (
              <Reveal key={v.id} variant="card" delay={stagger(i)} className="h-full">
                <VehicleCard vehicle={v} className="h-full" />
              </Reveal>
            ))}
          </div>
        </>
      ) : (
        <div className="mt-6 rounded-2xl border border-dashed border-border-strong bg-surface px-6 py-10 text-center sm:py-14">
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
