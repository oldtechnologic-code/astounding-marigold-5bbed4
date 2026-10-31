"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowUpDown, ChevronDown, SlidersHorizontal, X } from "lucide-react";
import { useI18n } from "@/components/site/i18n-provider";
import { FleetTile } from "@/components/site/fleet-tile";
import { Reveal, stagger } from "@/components/site/reveal";
import { useLiveVehicles } from "@/components/site/use-live-vehicles";
import { fill } from "@/lib/messages";
import { specLabels } from "@/lib/vehicle-labels";
import type { PublicVehicle, VehicleCategory } from "@/lib/types";
import "@/app/fleet-2026.css";

/* Valeurs BRUTES envoyées à la base — jamais retouchées ici : ce sont
   celles que compare la flotte (`v.transmission === "manuelle"`, etc.). */
const TRANSMISSIONS = ["manuelle", "automatique"];
const FUELS = ["essence", "diesel", "hybride", "électrique"];
const SEAT_STEPS = [4, 5, 7];
const SORTS = [
  { value: "default", labelKey: "defaultSort" as const },
  { value: "price_asc", labelKey: "priceAsc" as const },
  { value: "price_desc", labelKey: "priceDesc" as const },
  { value: "year_desc", labelKey: "newest" as const },
] as const;

/**
 * RYTHME DE LA GRILLE — plan de largeurs calculé sur le nombre réel de
 * véhicules.
 *
 * Six colonnes, un cycle de six tuiles : 4+2 / 3+3 / 2+4. Deux rangées
 * pleines par cycle, aucune tuile deux fois de suite au même format
 * (le 3+3 du cycle et le 4|4 de la jonction sont les seules répétitions,
 * jamais plus de deux).
 *
 * La DERNIÈRE rangée est calculée à part : quel que soit le nombre de
 * véhicules, elle est pleine — jamais de trou à droite, jamais une tuile
 * orpheline.
 */
const CYCLE = [4, 2, 3, 3, 2, 4];
const TAILS: Record<number, number[]> = {
  0: [],
  1: [6],
  2: [3, 3],
  3: [2, 4],
  4: [3, 3, 6],
  5: [2, 4, 2, 4, 6],
};

export function gridSpans(count: number): number[] {
  if (count <= 0) return [];
  const spans: number[] = [];
  const full = count - (count % CYCLE.length);
  for (let i = 0; i < full; i++) spans.push(CYCLE[i % CYCLE.length]);
  return [...spans, ...(TAILS[count % CYCLE.length] ?? [])];
}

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
 * EXPLORATEUR DE FLOTTE
 * ------------------------------------------------------------
 * Une seule ligne d'outils à hauteur de pouce : combien de véhicules,
 * par quel ordre, et — si besoin — les filtres secondaires. Les
 * catégories sont des boutons avec leur effectif réel, pas un menu
 * déroulant anonyme : on voit le parc avant de le filtrer.
 *
 * Le fonctionnement est inchangé : mêmes états, mêmes valeurs
 * (`""` = pas de filtre, `0` = pas de plafond), mêmes comparaisons,
 * même lecture de `?categorie=` à l'ouverture d'un lien partagé, et
 * même rafraîchissement live des véhicules publiés dans la base.
 */
export function FleetExplorer({
  vehicles,
  categories,
}: {
  vehicles: PublicVehicle[];
  categories: VehicleCategory[];
}) {
  const { t, locale } = useI18n();
  const labels = specLabels(locale);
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
  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get("categorie");
    if (!wanted) return;
    const match = categories.find((c) => normalize(c.name) === normalize(wanted));
    if (match) setCategory(match.name);
  }, [categories]);

  /** Effectifs réels par catégorie — aucun chiffre écrit à la main. */
  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const vehicle of liveVehicles) {
      map.set(vehicle.category.name, (map.get(vehicle.category.name) ?? 0) + 1);
    }
    return map;
  }, [liveVehicles]);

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
    return list;
  }, [liveVehicles, category, transmission, fuel, seats, maxPrice, sort]);

  const reset = () => {
    setCategory("");
    setTransmission("");
    setFuel("");
    setSeats(0);
    setMaxPrice(0);
  };

  const activeChips = [
    category ? { key: "cat", label: labels.category(category), clear: () => setCategory("") } : null,
    transmission
      ? {
          key: "tr",
          label: transmission === "manuelle" ? t.fleet.manual : t.fleet.automatic,
          clear: () => setTransmission(""),
        }
      : null,
    fuel
      ? {
          key: "fu",
          label: labels.fuel(fuel) === fuel ? fuel.charAt(0).toUpperCase() + fuel.slice(1) : labels.fuel(fuel),
          clear: () => setFuel(""),
        }
      : null,
    seats > 0 ? { key: "se", label: labels.seats(seats), clear: () => setSeats(0) } : null,
    maxPrice > 0 ? { key: "pr", label: `≤ ${maxPrice} MAD`, clear: () => setMaxPrice(0) } : null,
  ].filter(Boolean) as { key: string; label: string; clear: () => void }[];

  const hasFilters = activeChips.length > 0;
  const spans = useMemo(() => gridSpans(filtered.length), [filtered.length]);

  const countLabel = (filtered.length === 1 ? t.fleet.countOne : t.fleet.countMany).replace(
    "{n}",
    String(filtered.length),
  );

  return (
    <div className="fg">
      <div className="fg__inner">
        <header className="fg__head">
          <h1 className="fg__title">{t.fleet.title}</h1>
          <p className="fg__lead">{t.fleet.desc}</p>
        </header>

        {/* Ligne d'outils : compteur, tri, filtres secondaires. */}
        <div className="fg__tools">
          <p className="fg__count" role="status" aria-live="polite">
            {countLabel}
          </p>

          <label className="fg__control">
            <ArrowUpDown size={15} strokeWidth={1.9} aria-hidden="true" />
            <span className="fg__control-value">{t.fleet[SORTS.find((s) => s.value === sort)?.labelKey ?? "defaultSort"]}</span>
            <ChevronDown size={14} strokeWidth={1.9} aria-hidden="true" />
            <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label={t.fleet.sort}>
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>
                  {t.fleet[s.labelKey]}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            className="fg__control fg__control--toggle"
            onClick={() => setShowFilters((v) => !v)}
            aria-expanded={showFilters}
            aria-controls="fg-filters"
          >
            <SlidersHorizontal size={15} strokeWidth={1.9} aria-hidden="true" />
            <span>{t.fleet.filters}</span>
            {hasFilters ? <span className="fg__badge">{activeChips.length}</span> : null}
          </button>
        </div>

        {/* Catégories avec effectifs — la première marche du filtrage. */}
        <div className="fg__cats" role="group" aria-label={t.fleet.category}>
          <button
            type="button"
            className="fg__cat"
            aria-pressed={category === ""}
            onClick={() => setCategory("")}
          >
            {t.fleet.all}
            <span className="fg__cat-count">{liveVehicles.length}</span>
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              type="button"
              className="fg__cat"
              aria-pressed={category === c.name}
              onClick={() => setCategory(category === c.name ? "" : c.name)}
            >
              {labels.category(c.name)}
              <span className="fg__cat-count">{counts.get(c.name) ?? 0}</span>
            </button>
          ))}
        </div>

        {/* Filtres secondaires — repliés par défaut, même logique qu'avant. */}
        <div id="fg-filters" className="fg__more" hidden={!showFilters}>
          <label className="fg__field">
            <span className="fg__field-label">{t.fleet.transmission}</span>
            <select
              className="fg__select"
              value={transmission}
              onChange={(e) => setTransmission(e.target.value)}
            >
              <option value="">{t.fleet.allTrans}</option>
              {TRANSMISSIONS.map((tr) => (
                <option key={tr} value={tr}>
                  {tr === "manuelle" ? t.fleet.manual : t.fleet.automatic}
                </option>
              ))}
            </select>
          </label>

          <label className="fg__field">
            <span className="fg__field-label">{t.fleet.fuel}</span>
            <select className="fg__select" value={fuel} onChange={(e) => setFuel(e.target.value)}>
              <option value="">{t.fleet.allFuel}</option>
              {FUELS.map((f) => (
                <option key={f} value={f}>
                  {labels.fuel(f) === f ? f.charAt(0).toUpperCase() + f.slice(1) : labels.fuel(f)}
                </option>
              ))}
            </select>
          </label>

          <label className="fg__field">
            <span className="fg__field-label">{t.fleet.seats}</span>
            <select
              className="fg__select"
              value={String(seats)}
              onChange={(e) => setSeats(Number(e.target.value))}
            >
              <option value="0">{t.fleet.allSeats}</option>
              {SEAT_STEPS.map((s) => (
                <option key={s} value={String(s)}>
                  {labels.seats(s)}
                </option>
              ))}
            </select>
          </label>

          <label className="fg__field">
            <span className="fg__field-label">{t.fleet.maxPrice}</span>
            <input
              className="fg__input"
              type="number"
              inputMode="numeric"
              min={0}
              value={maxPrice || ""}
              placeholder="MAD"
              onChange={(e) => setMaxPrice(Number(e.target.value))}
            />
          </label>
        </div>

        {hasFilters ? (
          <div className="fg__active">
            {activeChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={chip.clear}
                className="fg__chip"
                aria-label={fill(t.a11y.removeFilter, { label: chip.label })}
              >
                {chip.label}
                <X size={12} strokeWidth={2.4} aria-hidden="true" />
              </button>
            ))}
            <button type="button" onClick={reset} className="fg__reset">
              {t.fleet.reset}
            </button>
          </div>
        ) : null}

        {filtered.length > 0 ? (
          <>
            <div className="fg__grid">
              {filtered.map((vehicle, index) => (
                <Reveal
                  key={vehicle.id}
                  variant="card"
                  delay={stagger(index)}
                  className={`fg-span-${spans[index] ?? 3}`}
                >
                  <FleetTile vehicle={vehicle} placement="fleet" priority={index < 2} />
                </Reveal>
              ))}
            </div>
            <p className="mt-6 max-w-xl text-xs leading-relaxed text-[hsl(var(--muted-ink))]">
              {t.fleet.photoNote}
            </p>
          </>
        ) : (
          <div className="fg__empty">
            <p className="fg__empty-title">{t.fleet.noResult}</p>
            <p className="fg__empty-desc">{t.fleet.noResultDesc}</p>
            <button type="button" onClick={reset} className="fg__empty-cta">
              {t.fleet.reset}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
