"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Building2,
  Check,
  ChevronDown,
  MapPin,
  Navigation,
  Plane,
  Search,
  TrainFront,
  X,
  type LucideIcon,
} from "lucide-react";
import { POPULAR_LOCATION_INDICES, bookingLocationGroups } from "@/lib/content";
import { useI18n } from "@/components/site/i18n-provider";

/**
 * SÉLECTEUR DE LIEU — panneau plein écran mobile + menu de recherche desktop.
 *
 * - Mobile (< 768 px) : panneau plein écran (portail dans `document.body`)
 *   avec champ de recherche instantanée, raccourcis « Lieux populaires »
 *   (Aéroport Rabat-Salé, Gare Rabat-Ville, Centre-ville, Agdal, Casablanca)
 *   et liste complète groupée par ville.
 * - Desktop (>= 768 px) : menu sombre vitré sous le champ avec recherche,
 *   lieux populaires et liste complète navigable au clavier.
 * - Valeur échangée : index stable de `booking.pickupLocations` sous forme
 *   de chaîne (`"0"`..`"6"`), prêt à être mappé vers un identifiant Supabase.
 */

export type BookingLocationOption = {
  value: string;
  /** Identifiant stable prêt pour une table `locations` Supabase. */
  locationId?: string;
  /** Libellé complet (valeur envoyée à la recherche / réservation). */
  label: string;
  /** Nom court affiché dans la liste groupée. */
  short?: string;
  /** Ville du lieu (titre de groupe). */
  city?: string;
};

type Row =
  | { kind: "group"; label: string }
  | { kind: "option"; index: number };

const CLOSE_MS = 200;

const POPULAR_ICONS: readonly LucideIcon[] = [
  Plane,
  TrainFront,
  Building2,
  MapPin,
  Navigation,
];

function normalizeSearch(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function BookingLocationSelect({
  id,
  label,
  value,
  options,
  onChange,
  invalid,
  describedBy,
  takenValue,
  hideLeadingIcon = false,
}: {
  id: string;
  label: string;
  options: BookingLocationOption[];
  value: string;
  onChange: (value: string) => void;
  invalid?: boolean;
  describedBy?: string;
  takenValue?: string;
  /** Masque l'icône interne lorsque le rail d'itinéraire porte déjà les repères. */
  hideLeadingIcon?: boolean;
}) {
  const { t, locale } = useI18n();
  const pickerCopy = t.booking.locationPicker;
  const dir = locale === "ar" ? "rtl" : "ltr";

  const [mounted, setMounted] = useState(false);
  const [shown, setShown] = useState(false);
  const [isSheet, setIsSheet] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const rootRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const closeTimer = useRef<number | undefined>(undefined);

  const selected = options.findIndex((option) => option.value === value);

  const popularShortcuts = useMemo(() => {
    const byValue = new Map(
      options.map((option, index) => [option.value, { option, index }] as const),
    );
    return POPULAR_LOCATION_INDICES.map((locIdx, rank) => {
      const found = byValue.get(String(locIdx));
      if (!found) return null;
      return {
        value: found.option.value,
        optionIndex: found.index,
        label: pickerCopy.popularLabels[rank] ?? found.option.short ?? found.option.label,
        icon: POPULAR_ICONS[rank] ?? MapPin,
      };
    }).filter((item): item is NonNullable<typeof item> => item !== null);
  }, [options, pickerCopy.popularLabels]);

  const normalizedQuery = useMemo(() => normalizeSearch(query), [query]);

  const { rows, order } = useMemo(() => {
    const matchesQuery = (option: BookingLocationOption): boolean => {
      if (!normalizedQuery) return true;
      const haystack = normalizeSearch(
        [option.label, option.short ?? "", option.city ?? ""].join(" "),
      );
      return haystack.includes(normalizedQuery);
    };

    const built: Row[] = [];
    const placed = new Set<number>();
    const byValue = new Map(
      options.map((option, index) => [option.value, index] as const),
    );

    options.forEach((option, index) => {
      if (!option.city && matchesQuery(option)) {
        built.push({ kind: "option", index });
        placed.add(index);
      }
    });

    for (const indices of bookingLocationGroups) {
      const inside = indices
        .map((locationIndex) => byValue.get(String(locationIndex)))
        .filter(
          (index): index is number =>
            index !== undefined &&
            Boolean(options[index]?.city) &&
            matchesQuery(options[index]),
        );
      if (inside.length === 0) continue;
      built.push({ kind: "group", label: options[inside[0]].city as string });
      for (const index of inside) {
        built.push({ kind: "option", index });
        placed.add(index);
      }
    }

    options.forEach((option, index) => {
      if (!placed.has(index) && matchesQuery(option)) {
        built.push({ kind: "option", index });
      }
    });

    const flatOrder = built
      .filter((row): row is { kind: "option"; index: number } => row.kind === "option")
      .map((row) => row.index);

    return { rows: built, order: flatOrder };
  }, [options, normalizedQuery]);

  /* Synchronise l'option active quand le filtre change. */
  useEffect(() => {
    if (!mounted) return;
    if (order.length > 0 && !order.includes(active)) {
      setActive(order[0]);
    }
  }, [mounted, order, active]);

  /* Mobile (< 768 px) : panneau plein écran ; Desktop (>= 768 px) : menu déroulant. */
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const sync = () => setIsSheet(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    const raf = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(raf);
  }, [mounted]);

  const openList = useCallback(() => {
    window.clearTimeout(closeTimer.current);
    setQuery("");
    setActive(selected >= 0 ? selected : 0);
    setMounted(true);
  }, [selected]);

  const close = useCallback(
    (focusBack = true) => {
      setShown(false);
      window.clearTimeout(closeTimer.current);
      const finish = () => {
        setMounted(false);
        setQuery("");
        if (focusBack) triggerRef.current?.focus({ preventScroll: true });
      };
      if (!isSheet) {
        finish();
        return;
      }
      closeTimer.current = window.setTimeout(finish, CLOSE_MS);
    },
    [isSheet],
  );

  /* Desktop : fermeture au clic extérieur. */
  useEffect(() => {
    if (!mounted || isSheet) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) close(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [mounted, isSheet, close]);

  /* Verrouillage du défilement de fond pendant l'ouverture du panneau mobile. */
  useEffect(() => {
    if (!(mounted && isSheet)) return;
    const { body, documentElement } = document;
    const previousOverflow = body.style.overflow;
    const previousPadding = body.style.paddingInlineEnd;
    const gap = window.innerWidth - documentElement.clientWidth;
    body.style.overflow = "hidden";
    if (gap > 0) body.style.paddingInlineEnd = `${gap}px`;
    return () => {
      body.style.overflow = previousOverflow;
      body.style.paddingInlineEnd = previousPadding;
    };
  }, [mounted, isSheet]);

  /* Focus initial : champ de recherche sur desktop, bouton fermer sur mobile
     (évite l'ouverture forcée du clavier virtuel devant les lieux populaires). */
  useEffect(() => {
    if (!mounted) return;
    const target = isSheet ? closeRef.current : searchRef.current;
    target?.focus({ preventScroll: true });
  }, [mounted, isSheet]);

  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  const chooseValue = useCallback(
    (nextValue: string) => {
      onChange(nextValue);
      close(true);
    },
    [onChange, close],
  );

  const chooseIndex = (index: number) => {
    const option = options[index];
    if (!option) return;
    chooseValue(option.value);
  };

  const stepActive = (delta: number) => {
    const length = order.length;
    if (length === 0) return;
    const position = order.indexOf(active);
    const next = position === -1 ? 0 : (position + delta + length) % length;
    setActive(order[next]);
  };

  const handleNavigationKey = (event: React.KeyboardEvent) => {
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        stepActive(1);
        break;
      case "ArrowUp":
        event.preventDefault();
        stepActive(-1);
        break;
      case "Home":
        if (event.target !== searchRef.current && order.length > 0) {
          event.preventDefault();
          setActive(order[0]);
        }
        break;
      case "End":
        if (event.target !== searchRef.current && order.length > 0) {
          event.preventDefault();
          setActive(order[order.length - 1]);
        }
        break;
      case "Enter":
        if (order.length > 0) {
          event.preventDefault();
          chooseIndex(order.includes(active) ? active : order[0]);
        }
        break;
      case "Escape":
        event.preventDefault();
        event.stopPropagation();
        if (query) {
          setQuery("");
        } else {
          close(true);
        }
        break;
      default:
        break;
    }
  };

  useEffect(() => {
    if (!mounted) return;
    const node = listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`);
    node?.scrollIntoView({ block: "nearest" });
  }, [mounted, active]);

  const listId = `${id}-listbox`;
  const titleId = `${id}-sheet-title`;
  const searchId = `${id}-search`;

  const searchAndPopular = (
    <div className="booking-location__controls">
      <div className="booking-location__search-wrap">
        <Search className="booking-location__search-icon" size={16} strokeWidth={2} aria-hidden="true" />
        <input
          ref={searchRef}
          id={searchId}
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={handleNavigationKey}
          placeholder={pickerCopy.searchPlaceholder}
          aria-label={pickerCopy.searchPlaceholder}
          aria-controls={listId}
          aria-activedescendant={order.length > 0 ? `${id}-option-${active}` : undefined}
          autoComplete="off"
          spellCheck={false}
          className="booking-location__search-input"
        />
        {query ? (
          <button
            type="button"
            className="booking-location__search-clear"
            aria-label={pickerCopy.clearSearch}
            onClick={() => {
              setQuery("");
              searchRef.current?.focus({ preventScroll: true });
            }}
          >
            <X size={15} strokeWidth={2.2} aria-hidden="true" />
          </button>
        ) : null}
      </div>

      {!normalizedQuery && popularShortcuts.length > 0 ? (
        <div className="booking-location__popular">
          <p className="booking-location__popular-title">{pickerCopy.popularHeading}</p>
          <div className="booking-location__popular-chips">
            {popularShortcuts.map((shortcut) => {
              const Icon = shortcut.icon;
              const isSelected = shortcut.value === value;
              return (
                <button
                  key={shortcut.value}
                  type="button"
                  data-selected={isSelected ? "true" : undefined}
                  className="booking-location__popular-chip"
                  onClick={() => chooseValue(shortcut.value)}
                >
                  <Icon size={14} strokeWidth={2} aria-hidden="true" />
                  <span>{shortcut.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );

  const listElement = (
    <ul
      ref={listRef}
      id={listId}
      className="booking-location__menu-list"
      role="listbox"
      tabIndex={-1}
      aria-labelledby={`${id}-label`}
      aria-activedescendant={order.length > 0 ? `${id}-option-${active}` : undefined}
      onKeyDown={handleNavigationKey}
    >
      {rows.length === 0 ? (
        <li role="presentation" className="booking-location__empty">
          {pickerCopy.noResults}
        </li>
      ) : (
        rows.map((row, rowIndex) =>
          row.kind === "group" ? (
            <li key={`g-${row.label}-${rowIndex}`} role="presentation" className="booking-location__group">
              {row.label}
            </li>
          ) : (
            (() => {
              const option = options[row.index];
              if (!option) return null;
              const isSelected = option.value === value;
              const isTaken =
                takenValue !== undefined && option.value === takenValue && !isSelected;
              return (
                <li
                  key={option.value}
                  id={`${id}-option-${row.index}`}
                  role="option"
                  data-index={row.index}
                  aria-selected={isSelected}
                  data-active={row.index === active ? "true" : undefined}
                  data-taken={isTaken ? "true" : undefined}
                  className="booking-location__option"
                  onPointerMove={() => setActive(row.index)}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => chooseIndex(row.index)}
                >
                  <MapPin className="booking-location__option-pin" size={16} strokeWidth={1.9} aria-hidden="true" />
                  <span className="booking-location__option-body">
                    <span className="booking-location__option-text">{option.label}</span>
                  </span>
                  <span className="booking-location__mark" aria-hidden="true">
                    {isSelected ? <Check size={16} strokeWidth={2.5} /> : null}
                  </span>
                </li>
              );
            })()
          ),
        )
      )}
    </ul>
  );

  const layer = mounted ? (
    isSheet ? (
      createPortal(
        <div
          className={`booking-location-layer${shown ? " is-open" : ""}`}
          dir={dir}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.preventDefault();
              if (query) {
                setQuery("");
              } else {
                close(true);
              }
              return;
            }
            if (event.key === "Tab" && dialogRef.current) {
              const focusables = Array.from(
                dialogRef.current.querySelectorAll<HTMLElement>(
                  'button:not(:disabled), input:not(:disabled), [tabindex]:not([tabindex="-1"])',
                ),
              );
              if (focusables.length === 0) return;
              const first = focusables[0];
              const last = focusables[focusables.length - 1];
              const activeEl = document.activeElement as HTMLElement | null;
              if (event.shiftKey && activeEl === first) {
                event.preventDefault();
                last.focus({ preventScroll: true });
              } else if (!event.shiftKey && activeEl === last) {
                event.preventDefault();
                first.focus({ preventScroll: true });
              }
            }
          }}
        >
          <div
            className="booking-location-layer__backdrop"
            aria-hidden="true"
            onClick={() => close(true)}
          />
          <div
            ref={dialogRef}
            className="booking-location-sheet"
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
          >
            <div className="booking-location-sheet__head">
              <h2 id={titleId} className="booking-location-sheet__title">
                {label}
              </h2>
              <button
                ref={closeRef}
                type="button"
                className="booking-location-sheet__close"
                aria-label={t.common.close}
                onClick={() => close(true)}
              >
                <X size={20} strokeWidth={2} aria-hidden="true" />
              </button>
            </div>
            {searchAndPopular}
            {listElement}
          </div>
        </div>,
        document.body,
      )
    ) : (
      <div className="booking-location__popover">
        {searchAndPopular}
        {listElement}
      </div>
    )
  ) : null;

  return (
    <div
      ref={rootRef}
      className="booking-location"
      data-open={mounted ? "true" : undefined}
      data-hide-pin={hideLeadingIcon ? "true" : undefined}
    >
      <div className="booking-location__field">
        <button
          ref={triggerRef}
          id={id}
          type="button"
          className="booking-location__trigger"
          aria-haspopup={isSheet ? "dialog" : "listbox"}
          aria-expanded={mounted}
          aria-controls={mounted ? listId : undefined}
          aria-labelledby={`${id}-label ${id}-value`}
          aria-invalid={invalid}
          aria-describedby={describedBy}
          onClick={() => (mounted ? close(true) : openList())}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              event.preventDefault();
              if (!mounted) {
                openList();
              } else {
                stepActive(event.key === "ArrowDown" ? 1 : -1);
              }
            } else if (event.key === "Escape" && mounted) {
              event.preventDefault();
              close(true);
            }
          }}
        >
          {!hideLeadingIcon ? (
            <MapPin className="booking-location__pin" size={18} strokeWidth={2} aria-hidden="true" />
          ) : null}
          <span className="booking-location__texts">
            <span id={`${id}-label`} className="booking-location__label">
              {label}
            </span>
            <span id={`${id}-value`} className="booking-location__value" key={value}>
              {options[selected]?.label}
            </span>
          </span>
          <ChevronDown
            className="booking-location__chevron"
            size={16}
            strokeWidth={2}
            aria-hidden="true"
          />
        </button>
      </div>
      {layer}
    </div>
  );
}
