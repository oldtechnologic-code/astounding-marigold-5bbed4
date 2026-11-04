"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  ArrowUpDown,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  ChevronDown,
  Clock,
  Info,
  Search,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import { cn, vehicleSlug } from "@/lib/utils";
import {
  addCalendarDays,
  isPickupInPast,
  moroccoDate,
  moroccoDateTimeToISO,
} from "@/lib/morocco-time";
import { RENTAL_PAST_ERROR } from "@/lib/validation";
import {
  BOOKING_LOCATION_IDS,
  DEFAULT_DROPOFF_INDEX,
  DEFAULT_PICKUP_INDEX,
  locationAt,
} from "@/lib/content";
import {
  PICKUP_PRESET_EVENT,
  isPickupPresetEvent,
  requestPickupPreset,
} from "@/lib/pickup-intent";
import { rememberBookingDates } from "@/lib/booking-dates";
import { useI18n } from "@/components/site/i18n-provider";
import { BackButton } from "@/components/site/back-button";
import { apiErrorMessage } from "@/lib/api-error";
import { BookingLocationSelect } from "@/components/site/booking-location-select";
import { FleetVehicleCard } from "@/components/site/fleet-vehicle-card";
import { formatCompactBarDate, formatDateShortMonth, formatPlural } from "@/lib/format";
import { specLabels } from "@/lib/vehicle-labels";
import type { Dictionary, Locale } from "@/lib/messages";
import type {
  AvailabilityResult,
  AvailabilitySearchResponse,
  AvailabilitySort,
} from "@/lib/types";

export { BackButton } from "@/components/site/back-button";

/* ============================================================
   CONTRAT DE DONNÉES PRÊT POUR SUPABASE (sans client Supabase)
   ------------------------------------------------------------
   Structure typée découplant le formulaire de recherche du transport :
   `pickupLocationId` / `dropoffLocationId` et `pickupAtIso` / `dropoffAtIso`
   correspondent directement aux paramètres d'une future RPC ou requête
   Supabase (`locations`, `vehicles`, chevauchement `reservations`), tout en
   interrogeant aujourd'hui la route existante `/api/public/search`.
   ============================================================ */
export interface BookingLocationRecord {
  id: string;
  index: number;
  label: string;
  shortLabel?: string;
  city?: string;
}

export interface BookingSearchCriteria {
  pickupLocationId: string;
  dropoffLocationId: string;
  pickupLocation: string;
  dropoffLocation: string;
  sameLocation: boolean;
  startDate: string;
  startTime: string;
  endDate: string;
  endTime: string;
  pickupAtIso: string;
  dropoffAtIso: string;
}

async function queryAvailableVehicles(
  criteria: BookingSearchCriteria,
  signal: AbortSignal,
  t: Dictionary,
  locale: Locale,
): Promise<
  | { ok: true; data: AvailabilitySearchResponse }
  | { ok: false; message: string }
> {
  const params = new URLSearchParams({
    startDate: criteria.startDate,
    endDate: criteria.endDate,
    startTime: criteria.startTime,
    pickup: criteria.pickupLocation,
    dropoff: criteria.dropoffLocation,
  });

  const res = await fetch(`/api/public/search?${params.toString()}`, {
    cache: "no-store",
    headers: { Accept: "application/json" },
    signal,
  });
  const payload = await res.json().catch(() => null);
  if (!res.ok) {
    return {
      ok: false,
      message: apiErrorMessage(t, locale, res.status, payload, t.booking.searchError),
    };
  }
  return { ok: true, data: payload as AvailabilitySearchResponse };
}

export type TripMode = "same" | "oneway";

const addDays = addCalendarDays;

function todayInput(): string {
  return moroccoDate();
}

const dateTimeToISO = moroccoDateTimeToISO;

function pastPickupError(startDate: string, startTime: string): string | null {
  return startDate && startTime && isPickupInPast(startDate, startTime)
    ? RENTAL_PAST_ERROR
    : null;
}

export function formatPickerDate(isoDate: string, locale: Locale): string {
  if (!isoDate) return "";
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return isoDate;
  return formatDateShortMonth(isoDate, locale);
}

export function TripModeSwitch({
  id,
  label,
  value,
  options,
  onChange,
}: {
  id: string;
  label: string;
  value: TripMode;
  options: readonly [
    { value: "same"; label: string },
    { value: "oneway"; label: string },
  ];
  onChange: (value: TripMode) => void;
}) {
  const { dir } = useI18n();
  const selected = options.findIndex((option) => option.value === value);

  return (
    <div className="booking-onboarding__chip-field">
      <p id={`${id}-label`} className="sr-only">
        {label}
      </p>
      <div
        id={id}
        className="booking-onboarding__chips booking-onboarding__chips--segments"
        role="radiogroup"
        aria-labelledby={`${id}-label`}
        onKeyDown={(event) => {
          const buttons = Array.from(
            event.currentTarget.querySelectorAll<HTMLButtonElement>(
              'button[role="radio"]',
            ),
          );
          const current = buttons.indexOf(document.activeElement as HTMLButtonElement);
          if (current < 0) return;
          let delta = 0;
          if (event.key === "ArrowRight") delta = dir === "rtl" ? -1 : 1;
          if (event.key === "ArrowLeft") delta = dir === "rtl" ? 1 : -1;
          if (event.key === "ArrowDown") delta = 1;
          if (event.key === "ArrowUp") delta = -1;
          if (!delta && event.key !== "Home" && event.key !== "End") return;
          event.preventDefault();
          const next =
            event.key === "Home"
              ? 0
              : event.key === "End"
                ? buttons.length - 1
                : (current + delta + buttons.length) % buttons.length;
          buttons[next]?.focus();
          buttons[next]?.click();
        }}
      >
        {options.map((option, index) => (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={option.value === value}
            tabIndex={index === (selected < 0 ? 0 : selected) ? 0 : -1}
            onClick={() => onChange(option.value)}
            className="booking-onboarding__chip"
          >
            <span className="booking-onboarding__chip-label">{option.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function NativeDateCell({
  id,
  label,
  ariaLabel,
  placeholder,
  value,
  min,
  locale,
  compact = false,
  className,
  invalid,
  describedBy,
  onChange,
  onBlur,
}: {
  id: string;
  label: string;
  ariaLabel: string;
  placeholder: string;
  value: string;
  min?: string;
  locale: Locale;
  compact?: boolean;
  className?: string;
  invalid?: boolean;
  describedBy?: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
}) {
  const displayValue = useMemo(
    () =>
      value
        ? compact
          ? formatCompactBarDate(value, locale)
          : formatPickerDate(value, locale)
        : "",
    [compact, value, locale],
  );

  return (
    <div
      className={cn("bk-datetime-cell", className)}
      data-empty={!value ? "true" : undefined}
      data-invalid={invalid ? "true" : undefined}
    >
      <Calendar className="bk-datetime-cell__icon" size={16} strokeWidth={2} aria-hidden="true" />
      <div className="bk-datetime-cell__texts">
        <span className="bk-datetime-cell__label">{label}</span>
        <span className="bk-datetime-cell__value tnum">
          {displayValue || placeholder}
        </span>
      </div>
      <input
        id={id}
        type="date"
        value={value}
        min={min}
        aria-label={ariaLabel}
        aria-invalid={invalid}
        aria-describedby={describedBy}
        onChange={(event) => onChange(event.target.value)}
        onBlur={onBlur}
        onClick={(event) => {
          try {
            event.currentTarget.showPicker?.();
          } catch {
            /* Certains navigateurs mobiles ouvrent déjà le sélecteur au focus. */
          }
        }}
        onKeyDown={(event) => {
          if (event.key === "Backspace" || event.key === "Delete") {
            if (value) {
              event.preventDefault();
              onChange("");
            }
          } else if (event.key === " " || event.key === "Enter") {
            try {
              event.currentTarget.showPicker?.();
            } catch {
              /* Ignoré si non pris en charge. */
            }
          }
        }}
        className="bk-datetime-cell__native"
      />
    </div>
  );
}

export function NativeTimeCell({
  id,
  label,
  ariaLabel,
  value,
  invalid,
  describedBy,
  onChange,
  onBlur,
}: {
  id: string;
  label: string;
  ariaLabel: string;
  value: string;
  invalid?: boolean;
  describedBy?: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
}) {
  return (
    <div
      className="bk-datetime-cell bk-datetime-cell--time"
      data-empty={!value ? "true" : undefined}
      data-invalid={invalid ? "true" : undefined}
    >
      <Clock className="bk-datetime-cell__icon" size={16} strokeWidth={2} aria-hidden="true" />
      <div className="bk-datetime-cell__texts">
        <span className="bk-datetime-cell__label">{label}</span>
        <span className="bk-datetime-cell__value tnum" dir="ltr">
          {value || "--:--"}
        </span>
      </div>
      <input
        id={id}
        type="time"
        step={900}
        value={value}
        aria-label={ariaLabel}
        aria-invalid={invalid}
        aria-describedby={describedBy}
        onChange={(event) => onChange(event.target.value)}
        onBlur={onBlur}
        onClick={(event) => {
          try {
            event.currentTarget.showPicker?.();
          } catch {
            /* Déjà pris en charge nativement au focus sur iOS. */
          }
        }}
        onKeyDown={(event) => {
          if (event.key === "Backspace" || event.key === "Delete") {
            if (value) {
              event.preventDefault();
              onChange("");
            }
          } else if (event.key === " " || event.key === "Enter") {
            try {
              event.currentTarget.showPicker?.();
            } catch {
              /* Ignoré si non pris en charge. */
            }
          }
        }}
        className="bk-datetime-cell__native"
      />
    </div>
  );
}

type FilterOption = { value: string; label: string; short?: string };

function FilterSelect({
  ariaLabel,
  value,
  onChange,
  options,
  leadingIcon,
  menuAlign = "start",
}: {
  ariaLabel: string;
  value: string;
  onChange: (value: string) => void;
  options: FilterOption[];
  leadingIcon?: ReactNode;
  menuAlign?: "start" | "end";
}) {
  const [open, setOpen] = useState(false);
  const selected = options.find((option) => option.value === value);
  const selectedIndex = options.indexOf(selected as FilterOption);
  const [active, setActive] = useState(selectedIndex < 0 ? 0 : selectedIndex);
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  const optionId = (index: number) => `${listId}-option-${index}`;

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    document.getElementById(optionId(active))?.scrollIntoView({ block: "nearest" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, active]);

  const openMenu = () => {
    const current = options.findIndex((option) => option.value === value);
    setActive(current < 0 ? 0 : current);
    setOpen(true);
  };

  const commit = (index: number) => {
    const option = options[index];
    if (option) onChange(option.value);
    setOpen(false);
  };

  const onButtonClick = (event: ReactMouseEvent<HTMLButtonElement>) => {
    if (event.detail === 0) return;
    if (open) setOpen(false);
    else openMenu();
  };

  const onButtonKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    const count = options.length;
    if (!open) {
      if (
        event.key === "ArrowDown" ||
        event.key === "ArrowUp" ||
        event.key === "Enter" ||
        event.key === " "
      ) {
        event.preventDefault();
        openMenu();
      }
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((current) => (current + 1) % count);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((current) => (current - 1 + count) % count);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      commit(active);
    } else if (event.key === "Escape" || event.key === "Tab") {
      setOpen(false);
    }
  };

  return (
    <div className="booking-filters-row__control" ref={rootRef}>
      <button
        type="button"
        className="booking-filters-row__select"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open ? optionId(active) : undefined}
        onClick={onButtonClick}
        onKeyDown={onButtonKeyDown}
      >
        {leadingIcon ? (
          <span className="booking-filters-row__icon" aria-hidden="true">
            {leadingIcon}
          </span>
        ) : null}
        <span className="booking-filters-row__value">
          {selected ? (selected.short ?? selected.label) : ""}
        </span>
        <ChevronDown
          className="booking-filters-row__chevron h-4 w-4"
          strokeWidth={2}
          aria-hidden="true"
        />
      </button>
      {open ? (
        <ul
          id={listId}
          role="listbox"
          aria-label={ariaLabel}
          className={cn(
            "booking-filters-row__menu",
            menuAlign === "end"
              ? "booking-filters-row__menu--end"
              : "booking-filters-row__menu--start",
          )}
        >
          {options.map((option, index) => (
            <li
              key={option.value}
              id={optionId(index)}
              role="option"
              aria-selected={option.value === value}
              className={cn("booking-filters-row__option", index === active && "is-active")}
              onMouseDown={(event) => event.preventDefault()}
              onMouseMove={() => setActive(index)}
              onClick={() => commit(index)}
            >
              {option.label}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export type SearchState =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "done"; data: AvailabilitySearchResponse };

export function useFleetSearchController() {
  const { t, locale } = useI18n();
  const copy = t.booking.onboarding;
  const locations = t.booking.pickupLocations;

  const locationRecords = useMemo<BookingLocationRecord[]>(
    () =>
      locations.map((label, index) => ({
        id: BOOKING_LOCATION_IDS[index] ?? `location-${index}`,
        index,
        label,
        shortLabel: t.booking.locationPicker.short[index],
        city: t.booking.locationPicker.cities[index],
      })),
    [locations, t.booking.locationPicker.cities, t.booking.locationPicker.short],
  );

  const locationOptions = useMemo(
    () =>
      locationRecords.map((record) => ({
        value: String(record.index),
        locationId: record.id,
        label: record.label,
        short: record.shortLabel,
        city: record.city,
      })),
    [locationRecords],
  );

  /* Par défaut « Retour au même lieu » ; dates vides au chargement pour que
     le bouton reste inactif tant que départ ou retour manque. */
  const [tripMode, setTripMode] = useState<TripMode>("same");
  const [pickupIdx, setPickupIdx] = useState(DEFAULT_PICKUP_INDEX);
  const [oneWayDropoffIdx, setOneWayDropoffIdx] = useState(DEFAULT_DROPOFF_INDEX);

  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [startTime, setStartTime] = useState("10:00");
  const [endTime, setEndTime] = useState("10:00");

  const [state, setState] = useState<SearchState>({ kind: "idle" });
  const [notice, setNotice] = useState<string | null>(null);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [swapFlip, setSwapFlip] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const tokenRef = useRef(0);

  const sameLocation = tripMode === "same";
  const effectiveDropoffIdx = sameLocation ? pickupIdx : oneWayDropoffIdx;
  const pickup = locationAt(locations, pickupIdx);
  const dropoff = locationAt(locations, effectiveDropoffIdx);
  const locationsDiffer = !sameLocation && Boolean(pickup) && Boolean(dropoff) && pickup !== dropoff;

  const minStart = useMemo(() => todayInput(), []);
  const minEnd = useMemo(
    () => addDays(startDate || minStart, 1),
    [startDate, minStart],
  );

  useEffect(() => {
    if (startDate && endDate) {
      rememberBookingDates(startDate, endDate);
    }
  }, [startDate, endDate]);

  useEffect(() => {
    const onPreset = (event: Event) => {
      if (!isPickupPresetEvent(event)) return;
      const index = event.detail?.index;
      if (typeof index !== "number" || index < 0 || index >= locations.length) return;
      setPickupIdx(index);
      if (!sameLocation && oneWayDropoffIdx === index) {
        const alt = locations.findIndex((_, i) => i !== index);
        if (alt >= 0) setOneWayDropoffIdx(alt);
      }
    };
    window.addEventListener(PICKUP_PRESET_EVENT, onPreset);
    const requested = new URLSearchParams(window.location.search).get("pickup");
    if (requested !== null && /^(0|[1-9]\d*)$/.test(requested)) {
      requestPickupPreset(Number(requested));
    }
    return () => window.removeEventListener(PICKUP_PRESET_EVENT, onPreset);
  }, [locations, oneWayDropoffIdx, sameLocation]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const setTripType = useCallback(
    (nextMode: TripMode) => {
      setTripMode(nextMode);
      if (nextMode === "oneway" && oneWayDropoffIdx === pickupIdx) {
        const candidates = [DEFAULT_DROPOFF_INDEX, DEFAULT_PICKUP_INDEX];
        const fallback =
          candidates.find((index) => index !== pickupIdx) ??
          locations.findIndex((_, index) => index !== pickupIdx);
        if (fallback >= 0) setOneWayDropoffIdx(fallback);
      }
      setNotice(null);
    },
    [locations, oneWayDropoffIdx, pickupIdx],
  );

  const swapLocations = useCallback(() => {
    if (sameLocation) return;
    const prevPickup = pickupIdx;
    setPickupIdx(oneWayDropoffIdx);
    setOneWayDropoffIdx(prevPickup);
    setTouched((prev) => ({ ...prev, pickup: true, dropoff: true }));
    setSwapFlip((flip) => !flip);
  }, [oneWayDropoffIdx, pickupIdx, sameLocation]);

  const handleStartDateChange = useCallback(
    (nextDate: string) => {
      setStartDate(nextDate);
      if (nextDate && endDate && endDate <= nextDate) {
        setEndDate(addDays(nextDate, 1));
      }
      setTouched((prev) => ({ ...prev, startDate: true }));
      setNotice(null);
    },
    [endDate],
  );

  const handleEndDateChange = useCallback((nextDate: string) => {
    setEndDate(nextDate);
    setTouched((prev) => ({ ...prev, endDate: true }));
    setNotice(null);
  }, []);

  const handleStartTimeChange = useCallback((nextTime: string) => {
    setStartTime(nextTime);
    setTouched((prev) => ({ ...prev, startTime: true }));
    setNotice(null);
  }, []);

  const handleEndTimeChange = useCallback((nextTime: string) => {
    setEndTime(nextTime);
    setTouched((prev) => ({ ...prev, endTime: true }));
    setNotice(null);
  }, []);

  const selectPickupIdx = useCallback((nextIdx: number) => {
    setPickupIdx(nextIdx);
    setTouched((prev) => ({ ...prev, pickup: true }));
  }, []);

  const selectOneWayDropoffIdx = useCallback((nextIdx: number) => {
    setOneWayDropoffIdx(nextIdx);
    setTouched((prev) => ({ ...prev, dropoff: true }));
  }, []);

  const markTouched = useCallback((field: string) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
  }, []);

  const errors = useMemo(() => {
    const e: Record<string, string> = {};
    if (!pickup) e.pickup = copy.errors.pickup;
    if (!dropoff) e.dropoff = copy.errors.dropoff;
    if (!startDate) e.startDate = copy.errors.startDate;
    if (!endDate) e.endDate = copy.errors.endDate;
    if (!startTime) e.startTime = copy.errors.startTime;
    if (!endTime) e.endTime = copy.errors.endTime;
    if (startDate && endDate && endDate <= startDate) {
      e.endDate = copy.errors.dateOrder;
    }
    const past = pastPickupError(startDate, startTime);
    if (past) e.startTime = past;
    return e;
  }, [pickup, dropoff, startDate, endDate, startTime, endTime, copy.errors]);

  /* Bouton inactif tant que départ ou retour (date ou heure) manque ou que l'ordre est invalide. */
  const missingDepartureOrReturn =
    !pickup ||
    !dropoff ||
    !startDate ||
    !endDate ||
    !startTime ||
    !endTime ||
    endDate <= startDate;

  const buildSearchCriteria = useCallback((): BookingSearchCriteria => {
    const pickupId = BOOKING_LOCATION_IDS[pickupIdx] ?? `location-${pickupIdx}`;
    const dropoffId =
      BOOKING_LOCATION_IDS[effectiveDropoffIdx] ?? `location-${effectiveDropoffIdx}`;
    return {
      pickupLocationId: pickupId,
      dropoffLocationId: dropoffId,
      pickupLocation: pickup,
      dropoffLocation: dropoff,
      sameLocation,
      startDate,
      startTime,
      endDate,
      endTime,
      pickupAtIso: dateTimeToISO(startDate, startTime),
      dropoffAtIso: dateTimeToISO(endDate, endTime),
    };
  }, [
    dropoff,
    effectiveDropoffIdx,
    endDate,
    endTime,
    pickup,
    pickupIdx,
    sameLocation,
    startDate,
    startTime,
  ]);

  const runSearch = useCallback(async () => {
    setTouched({
      pickup: true,
      dropoff: true,
      startDate: true,
      endDate: true,
      startTime: true,
      endTime: true,
    });
    if (Object.keys(errors).length > 0) {
      const firstKey = Object.keys(errors)[0];
      setNotice(errors[firstKey]);
      return;
    }
    if (endDate < minEnd) {
      setNotice(t.booking.errorDates);
      return;
    }
    const past = pastPickupError(startDate, startTime);
    if (past) {
      setNotice(past);
      return;
    }

    setNotice(null);
    const token = ++tokenRef.current;
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    setState({ kind: "loading" });
    const criteria = buildSearchCriteria();

    try {
      const outcome = await queryAvailableVehicles(criteria, ctrl.signal, t, locale);
      if (token !== tokenRef.current) return;
      if (!outcome.ok) {
        setState({ kind: "error", message: outcome.message });
        return;
      }
      setState({ kind: "done", data: outcome.data });
    } catch {
      if (ctrl.signal.aborted || token !== tokenRef.current) return;
      setState({ kind: "error", message: t.booking.searchError });
    }
  }, [buildSearchCriteria, endDate, errors, locale, minEnd, startDate, startTime, t]);

  const resetResults = useCallback(() => {
    setState({ kind: "idle" });
  }, []);

  const periodHref = useCallback(
    (vehicle: AvailabilityResult["vehicle"]) =>
      `/reservation/${vehicleSlug(vehicle)}?${new URLSearchParams({
        start: dateTimeToISO(startDate, startTime),
        end: dateTimeToISO(endDate, endTime),
        pickup,
        dropoff,
      }).toString()}`,
    [dropoff, endDate, endTime, pickup, startDate, startTime],
  );

  return {
    locationOptions,
    tripMode,
    sameLocation,
    pickupIdx,
    oneWayDropoffIdx,
    effectiveDropoffIdx,
    pickup,
    dropoff,
    locationsDiffer,
    startDate,
    endDate,
    startTime,
    endTime,
    minStart,
    minEnd,
    state,
    notice,
    touched,
    swapFlip,
    errors,
    missingDepartureOrReturn,
    setTripType,
    swapLocations,
    selectPickupIdx,
    selectOneWayDropoffIdx,
    handleStartDateChange,
    handleEndDateChange,
    handleStartTimeChange,
    handleEndTimeChange,
    markTouched,
    runSearch,
    resetResults,
    periodHref,
  };
}

export type FleetSearchController = ReturnType<typeof useFleetSearchController>;

export interface BookingSearchContextValue {
  controller: FleetSearchController;
  sheetOpen: boolean;
  desktopPopoverOpen: boolean;
  setDesktopPopoverOpen: (open: boolean) => void;
  openSheet: (trigger?: HTMLElement | null) => void;
  closeSheet: () => void;
  registerDefaultTrigger: (el: HTMLElement | null) => void;
  getRestoreFocusTarget: () => HTMLElement | null;
}

const BookingSearchContext = createContext<BookingSearchContextValue | null>(null);

export function useBookingSearchOptional(): BookingSearchContextValue | null {
  return useContext(BookingSearchContext);
}

export function useBookingSearch(): BookingSearchContextValue {
  const ctx = useContext(BookingSearchContext);
  if (!ctx) {
    throw new Error("useBookingSearch must be used inside BookingSearchProvider");
  }
  return ctx;
}

const HERO_DESKTOP_BREAKPOINT = "(min-width: 1024px)";

export function BookingSearchProvider({ children }: { children: ReactNode }) {
  const controller = useFleetSearchController();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [desktopPopoverOpen, setDesktopPopoverOpen] = useState(false);
  const lastTriggerRef = useRef<HTMLElement | null>(null);
  const defaultTriggerRef = useRef<HTMLElement | null>(null);

  const registerDefaultTrigger = useCallback((el: HTMLElement | null) => {
    defaultTriggerRef.current = el;
  }, []);

  const getRestoreFocusTarget = useCallback((): HTMLElement | null => {
    if (lastTriggerRef.current && document.contains(lastTriggerRef.current)) {
      return lastTriggerRef.current;
    }
    if (defaultTriggerRef.current && document.contains(defaultTriggerRef.current)) {
      return defaultTriggerRef.current;
    }
    return document.querySelector<HTMLElement>("[data-hero-booking-bar]");
  }, []);

  const openSheet = useCallback((trigger?: HTMLElement | null) => {
    if (trigger) {
      lastTriggerRef.current = trigger;
    }
    setDesktopPopoverOpen(false);
    setSheetOpen(true);
  }, []);

  const closeSheet = useCallback(() => {
    setSheetOpen(false);
    if (typeof window !== "undefined" && window.location.hash === "#reservation") {
      window.history.replaceState(
        null,
        "",
        `${window.location.pathname}${window.location.search}`,
      );
    }
  }, []);

  useEffect(() => {
    const mq = window.matchMedia(HERO_DESKTOP_BREAKPOINT);
    const onViewportChange = () => {
      if (mq.matches) {
        setSheetOpen(false);
      } else {
        setDesktopPopoverOpen(false);
      }
    };
    mq.addEventListener("change", onViewportChange);
    return () => mq.removeEventListener("change", onViewportChange);
  }, []);

  useEffect(() => {
    const isDesktop = () => window.matchMedia(HERO_DESKTOP_BREAKPOINT).matches;

    const handleHashIfMobile = () => {
      if (window.location.hash === "#reservation" && !isDesktop()) {
        setSheetOpen(true);
      }
    };
    handleHashIfMobile();

    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest<HTMLAnchorElement>("a[href]");
      if (!anchor) return;
      const rawHref = anchor.getAttribute("href") ?? "";
      if (!rawHref.includes("#reservation")) return;
      let parsed: URL;
      try {
        parsed = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }
      if (parsed.origin !== window.location.origin || parsed.hash !== "#reservation") return;
      if (parsed.pathname !== window.location.pathname) return;

      if (!isDesktop()) {
        event.preventDefault();
        if (anchor instanceof HTMLElement) {
          lastTriggerRef.current = anchor;
        }
        setSheetOpen(true);
      } else {
        const el = document.getElementById("reservation");
        if (el) {
          event.preventDefault();
          const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
          const firstField = el.querySelector<HTMLElement>("button, input");
          firstField?.focus({ preventScroll: true });
        }
      }
    };

    window.addEventListener("hashchange", handleHashIfMobile);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("hashchange", handleHashIfMobile);
      document.removeEventListener("click", onClick, true);
    };
  }, []);

  const value = useMemo<BookingSearchContextValue>(
    () => ({
      controller,
      sheetOpen,
      desktopPopoverOpen,
      setDesktopPopoverOpen,
      openSheet,
      closeSheet,
      registerDefaultTrigger,
      getRestoreFocusTarget,
    }),
    [
      closeSheet,
      controller,
      desktopPopoverOpen,
      getRestoreFocusTarget,
      openSheet,
      registerDefaultTrigger,
      sheetOpen,
    ],
  );

  return (
    <BookingSearchContext.Provider value={value}>
      {children}
    </BookingSearchContext.Provider>
  );
}

export function BookingResultsRegion({
  controller,
  onEditForm,
  className,
}: {
  controller: FleetSearchController;
  onEditForm: () => void;
  className?: string;
}) {
  const regionRef = useRef<HTMLDivElement | null>(null);
  const { state, locationsDiffer, startDate, endDate, pickup, dropoff, periodHref } =
    controller;

  useEffect(() => {
    if (state.kind !== "done") return;
    const node = regionRef.current;
    if (!node || node.offsetParent === null) return;
    const raf = requestAnimationFrame(() => {
      node.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
        block: "nearest",
      });
    });
    return () => cancelAnimationFrame(raf);
  }, [state]);

  if (state.kind === "idle") return null;

  return (
    <div
      ref={regionRef}
      className={cn("booking-results", className)}
      aria-live="polite"
      aria-busy={state.kind === "loading"}
    >
      {state.kind === "loading" ? <ResultsSkeleton /> : null}
      {state.kind === "error" ? (
        <ResultsError message={state.message} onEditDatesLocations={onEditForm} />
      ) : null}
      {state.kind === "done" ? (
        <ResultsList
          data={state.data}
          oneWay={locationsDiffer}
          stale={
            state.data.period.startDate !== startDate ||
            state.data.period.endDate !== endDate ||
            state.data.pickupLocation !== pickup ||
            state.data.dropoffLocation !== dropoff
          }
          onEdit={onEditForm}
          onEditDatesLocations={onEditForm}
          periodHref={periodHref}
        />
      ) : null}
    </div>
  );
}

function StandaloneFleetSearchForm({ idPrefix }: { idPrefix: string }) {
  const controller = useFleetSearchController();
  return <FleetSearchFormView controller={controller} idPrefix={idPrefix} />;
}

export function FleetSearchForm({ idPrefix = "hero" }: { idPrefix?: string } = {}) {
  const shared = useBookingSearchOptional();
  if (shared) {
    return <FleetSearchFormView controller={shared.controller} idPrefix={idPrefix} />;
  }
  return <StandaloneFleetSearchForm idPrefix={idPrefix} />;
}

function FleetSearchFormView({
  controller,
  idPrefix,
}: {
  controller: FleetSearchController;
  idPrefix: string;
}) {
  const { t, locale } = useI18n();
  const copy = t.booking.onboarding;

  const {
    locationOptions,
    sameLocation,
    pickupIdx,
    oneWayDropoffIdx,
    locationsDiffer,
    startDate,
    endDate,
    startTime,
    endTime,
    minStart,
    minEnd,
    state,
    notice,
    touched,
    swapFlip,
    errors,
    missingDepartureOrReturn,
    setTripType,
    swapLocations,
    selectPickupIdx,
    selectOneWayDropoffIdx,
    handleStartDateChange,
    handleEndDateChange,
    handleStartTimeChange,
    handleEndTimeChange,
    markTouched,
    runSearch,
    resetResults,
  } = controller;

  const rootRef = useRef<HTMLDivElement>(null);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (missingDepartureOrReturn) return;
    void runSearch();
  };

  const focusForm = useCallback(() => {
    resetResults();
    const container =
      rootRef.current?.closest<HTMLElement>("[data-booking-card], #reservation") ??
      rootRef.current;
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    container?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  }, [resetResults]);

  const fieldError = (field: string) =>
    touched[field] && errors[field] ? (
      <p id={`${idPrefix}-${field}-error`} role="alert" className="booking-onboarding__error">
        <AlertCircle size={15} aria-hidden="true" />
        <span>{errors[field]}</span>
      </p>
    ) : null;

  return (
    <div
      ref={rootRef}
      className="booking-onboarding"
      dir={locale === "ar" ? "rtl" : "ltr"}
      data-booking-active={state.kind !== "idle" ? "true" : undefined}
    >
      <form
        onSubmit={handleSubmit}
        data-arc-console=""
        className="booking-onboarding__form"
        aria-label={t.booking.title}
      >
        <TripModeSwitch
          id={`${idPrefix}-trip-type`}
          label={copy.tripSwitchLabel}
          value={sameLocation ? "same" : "oneway"}
          options={[
            { value: "same", label: copy.tripSwitchSame },
            { value: "oneway", label: copy.tripSwitchOneWay },
          ]}
          onChange={setTripType}
        />

        {/* Bloc lieux : rail pointillé vertical + deux repères + bouton d'échange centré */}
        <div className="bk-locations-block">
          <div className="bk-route" data-oneway={!sameLocation ? "true" : "false"}>
            <div
              className="bk-route__rail"
              aria-hidden={sameLocation ? "true" : undefined}
              inert={sameLocation || undefined}
            >
              <span
                className="bk-route__marker bk-route__marker--pickup"
                aria-hidden="true"
              />
              <span className="bk-route__line" aria-hidden="true" />
              <button
                type="button"
                className="bk-route__swap"
                aria-label={copy.swapLocations}
                tabIndex={sameLocation ? -1 : 0}
                onClick={swapLocations}
              >
                <ArrowUpDown
                  className="bk-route__swap-icon"
                  size={15}
                  strokeWidth={2}
                  aria-hidden="true"
                  style={{
                    transform: swapFlip ? "rotate(180deg)" : "rotate(0deg)",
                  }}
                />
              </button>
              <span
                className="bk-route__marker bk-route__marker--dropoff"
                aria-hidden="true"
              />
            </div>

            <div className="bk-route__fields">
              <div className="bk-route__slot bk-route__slot--pickup">
                <BookingLocationSelect
                  id={`${idPrefix}-pickup`}
                  label={t.booking.pickup}
                  value={String(pickupIdx)}
                  options={locationOptions}
                  takenValue={sameLocation ? undefined : String(oneWayDropoffIdx)}
                  hideLeadingIcon={!sameLocation}
                  onChange={(value) => selectPickupIdx(Number(value))}
                  invalid={Boolean(errors.pickup && touched.pickup)}
                  describedBy={
                    errors.pickup && touched.pickup ? `${idPrefix}-pickup-error` : undefined
                  }
                />
                {fieldError("pickup")}
              </div>

              <div
                className="bk-route__dropoff-collapse"
                data-open={!sameLocation ? "true" : "false"}
                aria-hidden={sameLocation ? "true" : undefined}
                inert={sameLocation || undefined}
              >
                <div className="bk-route__dropoff-inner">
                  <div className="bk-route__slot bk-route__slot--dropoff">
                    <BookingLocationSelect
                      id={`${idPrefix}-dropoff`}
                      label={t.booking.dropoff}
                      value={String(oneWayDropoffIdx)}
                      options={locationOptions}
                      takenValue={String(pickupIdx)}
                      hideLeadingIcon
                      onChange={(value) => selectOneWayDropoffIdx(Number(value))}
                      invalid={Boolean(!sameLocation && errors.dropoff && touched.dropoff)}
                      describedBy={
                        !sameLocation && errors.dropoff && touched.dropoff
                          ? `${idPrefix}-dropoff-error`
                          : undefined
                      }
                    />
                    {!sameLocation && fieldError("dropoff")}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Message d'information (pas d'alerte) affiché uniquement si les deux lieux diffèrent */}
          <div
            className="bk-info-collapse"
            data-open={locationsDiffer ? "true" : "false"}
            aria-hidden={!locationsDiffer ? "true" : undefined}
          >
            <div className="bk-info-collapse__inner">
              <p className="booking-onboarding__info">
                <Info size={15} strokeWidth={2} aria-hidden="true" />
                <span>{t.booking.oneWayNote}</span>
              </p>
            </div>
          </div>
        </div>

        {/* Dates et heures de départ et de retour */}
        <div className="booking-onboarding__date-groups">
          {(
            [
              {
                key: "start",
                legend: t.booking.depart,
                date: startDate,
                time: startTime,
                onDateChange: handleStartDateChange,
                onTimeChange: handleStartTimeChange,
                min: minStart,
                dateLabel: t.booking.startDate,
                timeLabel: t.booking.startTime,
              },
              {
                key: "end",
                legend: t.booking.retour,
                date: endDate,
                time: endTime,
                onDateChange: handleEndDateChange,
                onTimeChange: handleEndTimeChange,
                min: minEnd,
                dateLabel: t.booking.endDate,
                timeLabel: t.booking.endTime,
              },
            ] as const
          ).map((group) => (
            <fieldset key={group.key} className="booking-onboarding__date-group">
              <legend className="booking-onboarding__legend">{group.legend}</legend>
              <div className="booking-onboarding__date-row">
                <div className="booking-onboarding__date-col">
                  <NativeDateCell
                    id={`${idPrefix}-${group.key}-date`}
                    label={copy.date}
                    ariaLabel={group.dateLabel}
                    placeholder={copy.datePlaceholder}
                    value={group.date}
                    min={group.min}
                    locale={locale}
                    invalid={Boolean(
                      errors[`${group.key}Date`] && touched[`${group.key}Date`],
                    )}
                    describedBy={
                      errors[`${group.key}Date`] && touched[`${group.key}Date`]
                        ? `${idPrefix}-${group.key}Date-error`
                        : undefined
                    }
                    onChange={group.onDateChange}
                    onBlur={() => markTouched(`${group.key}Date`)}
                  />
                  {fieldError(`${group.key}Date`)}
                </div>
                <div className="booking-onboarding__date-col">
                  <NativeTimeCell
                    id={`${idPrefix}-${group.key}-time`}
                    label={copy.time}
                    ariaLabel={group.timeLabel}
                    value={group.time}
                    invalid={Boolean(
                      errors[`${group.key}Time`] && touched[`${group.key}Time`],
                    )}
                    describedBy={
                      errors[`${group.key}Time`] && touched[`${group.key}Time`]
                        ? `${idPrefix}-${group.key}Time-error`
                        : undefined
                    }
                    onChange={group.onTimeChange}
                    onBlur={() => markTouched(`${group.key}Time`)}
                  />
                  {fieldError(`${group.key}Time`)}
                </div>
              </div>
            </fieldset>
          ))}
        </div>

        {/* Action principale : bouton rouge uni pleine largeur + mention dessous */}
        <div className="booking-onboarding__actions" data-booking-cta="">
          <button
            type="submit"
            disabled={state.kind === "loading" || missingDepartureOrReturn}
            aria-busy={state.kind === "loading"}
            className="btn-primary booking-onboarding__submit"
          >
            {state.kind === "loading" ? (
              <span
                className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent"
                aria-hidden="true"
              />
            ) : (
              <Search size={18} strokeWidth={2.2} aria-hidden="true" />
            )}
            <span>
              {state.kind === "loading" ? t.booking.searching : copy.search}
            </span>
          </button>

          <p className="booking-onboarding__reassurance">
            <ShieldCheck size={14} strokeWidth={2} aria-hidden="true" />
            <span>{copy.freeCancellation}</span>
          </p>
        </div>

        {notice ? (
          <p role="alert" className="booking-onboarding__error booking-onboarding__notice">
            <AlertCircle size={17} aria-hidden="true" />
            <span>{notice}</span>
          </p>
        ) : null}
      </form>

      <BookingResultsRegion controller={controller} onEditForm={focusForm} />
    </div>
  );
}

function ResultsList({
  data,
  oneWay,
  stale,
  onEdit,
  onEditDatesLocations,
  periodHref,
}: {
  data: AvailabilitySearchResponse;
  oneWay: boolean;
  stale: boolean;
  onEdit: () => void;
  onEditDatesLocations: () => void;
  periodHref: (vehicle: AvailabilityResult["vehicle"]) => string;
}) {
  const { t, locale } = useI18n();
  const labels = specLabels(locale);
  const [category, setCategory] = useState("");
  const [sort, setSort] = useState<AvailabilitySort>("price_asc");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const categories = useMemo(() => {
    const seen = new Map<string, string>();
    for (const r of data.results) {
      if (!seen.has(r.vehicle.category.name)) {
        seen.set(r.vehicle.category.name, r.vehicle.category.name);
      }
    }
    return [...seen.keys()];
  }, [data.results]);

  const shown = useMemo(() => {
    let list = data.results;
    if (category) list = list.filter((r) => r.vehicle.category.name === category);
    if (sort === "price_desc") {
      list = [...list].sort((a, b) => b.pricing.total - a.pricing.total);
    } else if (sort === "year_desc") {
      list = [...list].sort(
        (a, b) => b.vehicle.year - a.vehicle.year || a.pricing.total - b.pricing.total,
      );
    } else {
      list = [...list].sort((a, b) => a.pricing.total - b.pricing.total);
    }
    return list;
  }, [data.results, category, sort]);

  const days = data.period.days;
  const daysLabel = formatPlural(days, locale, t.booking.durationDays);
  const countLabel = formatPlural(shown.length, locale, t.booking.vehicleCount);
  const arrow = locale === "ar" ? "←" : "→";
  const periodLabel = `${formatDateShortMonth(data.period.startDate, locale)} ${arrow} ${formatDateShortMonth(data.period.endDate, locale)}`;
  const routeLabel = oneWay
    ? `${data.pickupLocation} ${arrow} ${data.dropoffLocation}`
    : data.pickupLocation;

  return (
    <div>
      <div className="booking-results__head">
        <h3 className="booking-results__title">{t.booking.resultsTitle}</h3>
        <span className="booking-results__count tnum">{countLabel}</span>
      </div>

      {stale ? (
        <p className="booking-results__stale">
          <Search className="mt-px h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
          <span>{t.booking.staleNotice}</span>
        </p>
      ) : null}

      <div className="booking-summary-card">
        <div className="booking-summary-card__row">
          <div className="booking-summary-card__meta">
            <CheckCircle2
              size={16}
              className="booking-summary-card__ok"
              strokeWidth={2.2}
              aria-hidden="true"
            />
            <span className="booking-summary-card__dates tnum">{periodLabel}</span>
            <span className="booking-summary-card__days tnum">{daysLabel}</span>
          </div>
          <button
            type="button"
            onClick={onEdit}
            title={t.booking.editSearch}
            className="btn-link booking-summary-card__edit"
          >
            <CalendarCheck size={15} strokeWidth={2} aria-hidden="true" />
            <span>{t.booking.editShort}</span>
          </button>
        </div>
        <p
          className="booking-summary-card__route"
          aria-label={routeLabel}
          title={routeLabel}
        >
          {routeLabel}
        </p>
      </div>

      {data.results.length > 1 ? (
        <div className="booking-filters-row">
          <FilterSelect
            ariaLabel={t.fleet.category}
            value={category}
            onChange={setCategory}
            options={[
              {
                value: "",
                label: t.fleet.allCategories,
                short: t.fleet.filterShort.categories,
              },
              ...categories.map((name) => ({ value: name, label: labels.category(name) })),
            ]}
            leadingIcon={<SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={2} />}
            menuAlign="start"
          />
          <FilterSelect
            ariaLabel={t.fleet.sort}
            value={sort}
            onChange={(next) => setSort(next as AvailabilitySort)}
            options={[
              {
                value: "price_asc",
                label: t.fleet.sortPriceAsc,
                short: t.fleet.filterShort.priceAsc,
              },
              {
                value: "price_desc",
                label: t.fleet.sortPriceDesc,
                short: t.fleet.filterShort.priceDesc,
              },
              {
                value: "year_desc",
                label: t.fleet.sortNewest,
                short: t.fleet.filterShort.newest,
              },
            ]}
            leadingIcon={<ArrowUpDown className="h-3.5 w-3.5" strokeWidth={2} />}
            menuAlign="end"
          />
        </div>
      ) : null}

      {shown.length > 0 ? (
        <ul className="booking-results__grid">
          {shown.map((r, index) => (
            <AvailabilityResultCard
              key={r.vehicle.id}
              result={r}
              days={days}
              href={periodHref(r.vehicle)}
              priority={index === 0}
              selected={selectedId === r.vehicle.id}
              onSelect={() => setSelectedId(r.vehicle.id)}
            />
          ))}
        </ul>
      ) : (
        <div className="booking-results__empty">
          <p className="booking-results__empty-title">{t.booking.resultsEmptyTitle}</p>
          <p className="booking-results__empty-desc">{t.booking.resultsEmptyDesc}</p>
          <div className="booking-results__empty-links">
            <Link href="/vehicules" className="booking-results__empty-link">
              <span>{t.nav.fleet}</span>
              <ArrowRight className="rtl-flip ms-1.5 h-4 w-4" />
            </Link>
            <Link href="/contact" className="booking-results__empty-link booking-results__empty-link--muted">
              {t.contact.send}
            </Link>
          </div>
        </div>
      )}

      <div className="booking-results__footer" data-booking-cta="">
        <BackButton
          variant="bottom"
          theme="dark"
          fullWidth
          label={t.booking.onboarding.editDatesLocations}
          ariaLabel={t.booking.onboarding.editDatesLocations}
          onClick={onEditDatesLocations}
        />
      </div>
    </div>
  );
}

function AvailabilityResultCard({
  result,
  days,
  href,
  priority = false,
  selected = false,
  onSelect,
}: {
  result: AvailabilityResult;
  days: number;
  href: string;
  priority?: boolean;
  selected?: boolean;
  onSelect?: () => void;
}) {
  const { vehicle, pricing } = result;
  return (
    <li onClickCapture={onSelect} onFocusCapture={onSelect}>
      <FleetVehicleCard
        vehicle={vehicle}
        variant="results"
        selected={selected}
        reserveHref={href}
        priority={priority}
        pricing={{
          dailyRate: pricing.dailyRate,
          total: pricing.total,
          days,
        }}
      />
    </li>
  );
}

function ResultsSkeleton() {
  const { t } = useI18n();
  return (
    <div role="status" className="booking-results__skeleton">
      <p className="booking-results__skeleton-status">
        <span
          className="h-3.5 w-3.5 animate-spin rounded-full border-[1.5px] border-current border-t-transparent"
          aria-hidden="true"
        />
        <span>{t.booking.searching}</span>
      </p>
      <div className="booking-results__grid">
        {[0, 1, 2].map((i) => (
          <div key={i} className="fleet-card fleet-card--results" aria-hidden="true">
            <div className="fleet-card__media">
              <div className="skeleton absolute inset-0" />
              <div className="skeleton absolute end-2.5 top-2.5 h-7 w-20 rounded-full" />
            </div>
            <div className="fleet-card__body">
              <div className="fleet-card__results-lead">
                <div className="flex items-center gap-2">
                  <div className="skeleton size-[22px] shrink-0 rounded-full" />
                  <div className="skeleton h-5 w-36 rounded-md" />
                </div>
                <div className="skeleton h-3.5 w-3/4 rounded-md" />
              </div>
              <div className="fleet-card__foot">
                <div className="fleet-card__pricing">
                  <div className="skeleton h-6 w-24 rounded-md" />
                  <div className="skeleton h-3.5 w-36 rounded-md" />
                </div>
                <div className="skeleton h-11 w-full rounded-full" />
              </div>
            </div>
          </div>
        ))}
      </div>
      <span className="sr-only">{t.booking.searching}</span>
    </div>
  );
}

function ResultsError({
  message,
  onEditDatesLocations,
}: {
  message: string;
  onEditDatesLocations: () => void;
}) {
  const { t } = useI18n();
  return (
    <div role="alert" className="booking-results__error-box">
      <p className="booking-results__error-msg">
        <AlertCircle className="h-4 w-4 shrink-0" />
        <span>{message}</span>
      </p>
      <div className="booking-results__empty-links">
        <Link href="/vehicules" className="booking-results__empty-link">
          <span>{t.nav.fleet}</span>
          <ArrowRight className="rtl-flip h-4 w-4" />
        </Link>
        <Link href="/contact" className="booking-results__empty-link booking-results__empty-link--muted">
          {t.contact.send}
        </Link>
      </div>
      <div className="booking-results__footer" data-booking-cta="">
        <BackButton
          variant="bottom"
          theme="dark"
          fullWidth
          label={t.booking.onboarding.editDatesLocations}
          ariaLabel={t.booking.onboarding.editDatesLocations}
          onClick={onEditDatesLocations}
        />
      </div>
    </div>
  );
}
