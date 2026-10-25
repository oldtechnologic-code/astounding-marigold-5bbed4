"use client";

import {
  Suspense,
  useCallback,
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
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  CalendarCheck,
  ChevronDown,
  Search,
  SlidersHorizontal,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { cn, vehicleSlug } from "@/lib/utils";
import {
  addCalendarDays,
  calendarDaysBetween,
  defaultPickupSlot,
  isPickupInPast,
  moroccoDate,
  moroccoDateTimeToISO,
} from "@/lib/morocco-time";
import { RENTAL_PAST_ERROR } from "@/lib/validation";
import { DEFAULT_DROPOFF_INDEX, DEFAULT_PICKUP_INDEX, locationAt } from "@/lib/content";
import {
  PICKUP_PRESET_EVENT,
  isPickupPresetEvent,
  requestPickupPreset,
} from "@/lib/pickup-intent";
import { rememberBookingDates } from "@/lib/booking-dates";
import { useI18n } from "@/components/site/i18n-provider";
import { fill } from "@/lib/messages";
import { apiErrorMessage } from "@/lib/api-error";
import { BookingLocationSelect } from "@/components/site/booking-location-select";
import { FieldLabel } from "@/components/ui/input";
import { DateField, TimeField } from "@/components/ui/date-time-field";
import { FleetVehicleCard } from "@/components/site/fleet-vehicle-card";
import { formatDateShortMonth, formatPlural } from "@/lib/format";
import { specLabels } from "@/lib/vehicle-labels";
import type { AvailabilityResult, AvailabilitySearchResponse, AvailabilitySort } from "@/lib/types";

const VEHICLE_FILTERS = ["all", "economy", "suv", "automatic"] as const;
type VehicleFilter = (typeof VEHICLE_FILTERS)[number];
type TripMode = "same" | "oneway";

function parseStepParam(raw: string | null, totalSteps: number): number | null {
  if (!raw || !/^[1-9]\d*$/.test(raw)) return null;
  const parsed = Number(raw) - 1;
  return parsed >= 0 && parsed < totalSteps ? parsed : null;
}

function BookingStepUrlSync({
  totalSteps,
  onUrlStep,
}: {
  totalSteps: number;
  onUrlStep: (stepIndex: number, hasParam: boolean) => void;
}) {
  const searchParams = useSearchParams();
  const rawStep = searchParams.get("step");

  useEffect(() => {
    const parsed = parseStepParam(rawStep, totalSteps);
    onUrlStep(parsed ?? 0, parsed !== null);
  }, [rawStep, totalSteps, onUrlStep]);

  useEffect(() => {
    const onPopState = () => {
      const sp = new URLSearchParams(window.location.search);
      const parsed = parseStepParam(sp.get("step"), totalSteps);
      onUrlStep(parsed ?? 0, parsed !== null);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [totalSteps, onUrlStep]);

  return null;
}

export function BackButton({
  variant,
  onClick,
  label,
  ariaLabel,
  fullWidth = false,
  disabled = false,
}: {
  variant: "top" | "bottom";
  onClick: () => void;
  label?: string;
  ariaLabel: string;
  fullWidth?: boolean;
  disabled?: boolean;
}) {
  const { t } = useI18n();
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      className={cn(
        "booking-back-btn",
        variant === "top" ? "booking-back-btn--top" : "booking-back-btn--bottom",
        fullWidth && "booking-back-btn--full",
      )}
    >
      <ArrowLeft
        className="booking-back-btn__icon rtl:rotate-180"
        size={20}
        strokeWidth={2}
        aria-hidden="true"
      />
      <span>{label ?? t.booking.wizard.back}</span>
    </button>
  );
}

function ChipGroup({ id, label, value, options, onChange, invalid, describedBy, disabled = false, variant = "chips", hideLabel = false }: {
  id: string;
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
  invalid?: boolean;
  describedBy?: string;
  disabled?: boolean;
  /** `segments` : sélecteur segmenté pleine largeur en pilule (commutateur de trajet). */
  variant?: "chips" | "segments";
  /** Libellé conservé comme nom accessible du radiogroup, sans être affiché. */
  hideLabel?: boolean;
}) {
  const { dir } = useI18n();
  const selected = options.findIndex((option) => option.value === value);
  return (
    <div className="booking-onboarding__chip-field">
      <p id={`${id}-label`} className={cn("booking-onboarding__label", hideLabel && "sr-only")}>{label}</p>
      <div
        id={id}
        className={cn("booking-onboarding__chips", variant === "segments" && "booking-onboarding__chips--segments")}
        role="radiogroup"
        aria-labelledby={`${id}-label`}
        aria-invalid={invalid}
        aria-describedby={describedBy}
        onKeyDown={(event) => {
          const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('button[role="radio"]'));
          const current = buttons.indexOf(document.activeElement as HTMLButtonElement);
          if (current < 0) return;
          let delta = 0;
          if (event.key === "ArrowRight") delta = dir === "rtl" ? -1 : 1;
          if (event.key === "ArrowLeft") delta = dir === "rtl" ? 1 : -1;
          if (event.key === "ArrowDown") delta = 1;
          if (event.key === "ArrowUp") delta = -1;
          if (!delta && event.key !== "Home" && event.key !== "End") return;
          event.preventDefault();
          const next = event.key === "Home" ? 0 : event.key === "End" ? buttons.length - 1 : (current + delta + buttons.length) % buttons.length;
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
            disabled={disabled}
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

function formatDay(dateStr: string): string {
  const [y, m, d] = dateStr.split("-");
  return d && m && y ? `${d}/${m}/${y}` : dateStr;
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
      if (event.key === "ArrowDown" || event.key === "ArrowUp" || event.key === "Enter" || event.key === " ") {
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
        {leadingIcon && (
          <span className="booking-filters-row__icon" aria-hidden="true">
            {leadingIcon}
          </span>
        )}
        <span className="booking-filters-row__value">
          {selected ? (selected.short ?? selected.label) : ""}
        </span>
        <ChevronDown className="booking-filters-row__chevron h-4 w-4" strokeWidth={2} aria-hidden="true" />
      </button>
      {open && (
        <ul
          id={listId}
          role="listbox"
          aria-label={ariaLabel}
          className={cn(
            "booking-filters-row__menu",
            menuAlign === "end" ? "booking-filters-row__menu--end" : "booking-filters-row__menu--start",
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
      )}
    </div>
  );
}

const addDays = addCalendarDays;

function todayInput(): string {
  return moroccoDate();
}

const dateTimeToISO = moroccoDateTimeToISO;

function pastPickupError(startDate: string, startTime: string): string | null {
  return startDate && startTime && isPickupInPast(startDate, startTime) ? RENTAL_PAST_ERROR : null;
}

type SearchState =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "done"; data: AvailabilitySearchResponse };

export function FleetSearchForm() {
  const { t, locale } = useI18n();
  const router = useRouter();
  const pathname = usePathname();
  const copy = t.booking.onboarding;
  const locations = t.booking.pickupLocations;

  const locationOptions = locations.map((label, index) => ({
    value: String(index),
    label,
    short: t.booking.locationPicker.short[index],
    city: t.booking.locationPicker.cities[index],
  }));

  const [startDate, setStartDate] = useState(todayInput);
  const [endDate, setEndDate] = useState(() => addDays(todayInput(), 2));
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("09:00");
  const [pickupIdx, setPickupIdx] = useState(DEFAULT_PICKUP_INDEX);
  const [oneWayDropoffIdx, setOneWayDropoffIdx] = useState(DEFAULT_DROPOFF_INDEX);
  const [tripMode, setTripMode] = useState<TripMode>(
    Number(DEFAULT_PICKUP_INDEX) === Number(DEFAULT_DROPOFF_INDEX) ? "same" : "oneway",
  );
  const [state, setState] = useState<SearchState>({ kind: "idle" });
  const [notice, setNotice] = useState<string | null>(null);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const edited = useRef({ startDate: false, startTime: false, endDate: false, endTime: false });
  const seeded = useRef(false);
  const [emptyDrafts, setEmptyDrafts] = useState<Record<string, boolean>>({});

  const WIZARD_STEPS = useMemo(
    () => [
      { label: t.booking.wizard.locations, fullLabel: `${t.booking.pickup} · ${t.booking.dropoff}` },
      { label: t.booking.wizard.schedule, fullLabel: `${t.booking.startDate} · ${t.booking.startTime}` },
      { label: t.booking.wizard.vehicle, fullLabel: t.booking.resultsTitle },
    ],
    [t],
  );
  const [step, setStep] = useState(0);
  const [vehicleFilter, setVehicleFilter] = useState<VehicleFilter>("all");
  const rootRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const previousStep = useRef(step);
  const historyStackRef = useRef<number[]>([0]);
  const urlSyncedOnceRef = useRef(false);

  const scrollCardAndFocusHeading = useCallback(() => {
    const container = rootRef.current?.closest<HTMLElement>("#reservation") ?? rootRef.current;
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    container?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    requestAnimationFrame(() => {
      headingRef.current?.focus({ preventScroll: true });
    });
  }, []);

  useEffect(() => {
    if (previousStep.current !== step) {
      setEmptyDrafts({});
      scrollCardAndFocusHeading();
    }
    previousStep.current = step;
  }, [step, scrollCardAndFocusHeading]);

  const handleUrlStep = useCallback((urlStepIndex: number, hasParam: boolean) => {
    if (!urlSyncedOnceRef.current) {
      urlSyncedOnceRef.current = true;
      historyStackRef.current = [urlStepIndex];
      if (hasParam && urlStepIndex !== 0) {
        setStep(urlStepIndex);
      }
      return;
    }
    const stack = historyStackRef.current;
    if (stack[stack.length - 1] !== urlStepIndex) {
      if (stack.length >= 2 && stack[stack.length - 2] === urlStepIndex) {
        stack.pop();
      } else {
        stack.push(urlStepIndex);
      }
    }
    setNotice(null);
    setStep((prev) => (prev === urlStepIndex ? prev : urlStepIndex));
  }, []);

  const sameLocation = tripMode === "same";
  const effectiveDropoffIdx = sameLocation ? pickupIdx : oneWayDropoffIdx;
  const pickup = locationAt(locations, pickupIdx);
  const dropoff = locationAt(locations, effectiveDropoffIdx);

  const setTripType = (value: string) => {
    const nextMode: TripMode = value === "same" ? "same" : "oneway";
    setTripMode(nextMode);
    if (nextMode === "oneway" && oneWayDropoffIdx === pickupIdx) {
      const candidates = [DEFAULT_DROPOFF_INDEX, DEFAULT_PICKUP_INDEX];
      const fallback =
        candidates.find((index) => index !== pickupIdx) ??
        locations.findIndex((_, index) => index !== pickupIdx);
      if (fallback >= 0) setOneWayDropoffIdx(fallback);
    }
    setTouched((prev) => ({ ...prev, dropoff: true }));
  };

  const [swapFlip, setSwapFlip] = useState(false);
  const swapLocations = () => {
    if (sameLocation) return;
    const prevPickup = pickupIdx;
    setPickupIdx(oneWayDropoffIdx);
    setOneWayDropoffIdx(prevPickup);
    setTouched((prev) => ({ ...prev, pickup: true, dropoff: true }));
    setSwapFlip((flip) => !flip);
  };

  const resultsRef = useRef<HTMLDivElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const tokenRef = useRef(0);

  const minEnd = useMemo(() => addDays(startDate, 1), [startDate]);

  const errors = useMemo(() => {
    const e: Record<string, string> = {};
    if (!pickup) e.pickup = copy.errors.pickup;
    if (!dropoff) e.dropoff = copy.errors.dropoff;
    if (!startDate) e.startDate = copy.errors.startDate;
    if (!endDate) e.endDate = copy.errors.endDate;
    if (!startTime) e.startTime = copy.errors.startTime;
    if (!endTime) e.endTime = copy.errors.endTime;
    if (startDate && endDate && endDate < startDate) {
      e.endDate = copy.errors.dateOrder;
    }
    if (startDate && endDate && startDate === endDate && startTime && endTime && endTime <= startTime) {
      e.endTime = copy.errors.timeOrder;
    }
    const past = pastPickupError(startDate, startTime);
    if (past) e.startTime = past;
    return e;
  }, [pickup, dropoff, startDate, endDate, startTime, endTime, copy.errors]);

  useEffect(() => {
    if (seeded.current && step !== 1) return;
    seeded.current = true;
    if (edited.current.startDate || edited.current.startTime) return;
    const slot = defaultPickupSlot();
    const shiftDays = calendarDaysBetween(startDate, slot.date);
    setStartDate(slot.date);
    setStartTime(slot.time);
    if (!edited.current.endDate && shiftDays !== 0) setEndDate(addDays(endDate, shiftDays));
    if (!edited.current.endTime) setEndTime(slot.time);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  useEffect(() => {
    if (endDate <= startDate) setEndDate(addDays(startDate, 1));
  }, [startDate, endDate]);

  useEffect(() => {
    rememberBookingDates(startDate, endDate);
  }, [startDate, endDate]);

  const pushStepUrl = useCallback(
    (index: number) => {
      if (typeof window === "undefined") return;
      const params = new URLSearchParams(window.location.search);
      params.set("step", String(index + 1));
      const hash = window.location.hash || "";
      window.history.pushState(window.history.state, "", `${pathname}?${params.toString()}${hash}`);
    },
    [pathname],
  );

  const goTo = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(index, WIZARD_STEPS.length - 1));
      setNotice(null);
      if (clamped === step) {
        scrollCardAndFocusHeading();
        return;
      }
      const stack = historyStackRef.current;
      if (clamped < step && stack.length >= 2 && stack[stack.length - 2] === clamped) {
        stack.pop();
        setStep(clamped);
        router.back();
        return;
      }
      stack.push(clamped);
      setStep(clamped);
      pushStepUrl(clamped);
    },
    [WIZARD_STEPS.length, pushStepUrl, router, scrollCardAndFocusHeading, step],
  );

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
      setStep(0);
    };
    window.addEventListener(PICKUP_PRESET_EVENT, onPreset);
    const requested = new URLSearchParams(window.location.search).get("pickup");
    if (requested !== null && /^(0|[1-9]\d*)$/.test(requested)) {
      requestPickupPreset(Number(requested));
    }
    return () => window.removeEventListener(PICKUP_PRESET_EVENT, onPreset);
  }, [locations, oneWayDropoffIdx, sameLocation]);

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
    const params = new URLSearchParams({ startDate, endDate, startTime, pickup, dropoff });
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
          message: apiErrorMessage(t, locale, res.status, data, t.booking.searchError),
        });
        return;
      }
      setState({ kind: "done", data: data as AvailabilitySearchResponse });
      requestAnimationFrame(() => {
        resultsRef.current?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "nearest" });
      });
    } catch {
      if (ctrl.signal.aborted || token !== tokenRef.current) return;
      setState({ kind: "error", message: t.booking.searchError });
    }
  }, [dropoff, endDate, minEnd, pickup, startDate, startTime, errors, t, locale]);

  const STEP_FIELDS: string[][] = [
    ["pickup", "dropoff"],
    ["startDate", "startTime", "endDate", "endTime"],
    [],
  ];

  const goNext = () => {
    const fields = STEP_FIELDS[step] ?? [];
    setTouched((prev) => {
      const next = { ...prev };
      for (const f of fields) next[f] = true;
      return next;
    });
    const firstError = fields.map((f) => errors[f]).find(Boolean) ?? (step === 1 ? pastPickupError(startDate, startTime) : null);
    if (firstError) {
      setNotice(firstError);
      return;
    }
    setNotice(null);
    goTo(Math.min(step + 1, WIZARD_STEPS.length - 1));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (Object.values(emptyDrafts).some(Boolean)) return;
    if (step < WIZARD_STEPS.length - 1) {
      goNext();
      return;
    }
    void runSearch();
  };

  const reset = () => setState({ kind: "idle" });
  const editDatesAndLocations = () => {
    setState({ kind: "idle" });
    goTo(0);
  };
  const oneWay = !sameLocation && Boolean(pickup) && pickup !== dropoff;

  const lastStep = WIZARD_STEPS.length - 1;
  const isLast = step === lastStep;

  const requiredFields = isLast ? STEP_FIELDS.flat() : STEP_FIELDS[step];
  const values: Record<string, string> = { pickup, dropoff, startDate, startTime, endDate, endTime };
  const missingRequired = requiredFields.some((field) => !values[field]) || Object.values(emptyDrafts).some(Boolean);
  const fieldError = (field: string) => touched[field] && errors[field] ? (
    <p id={`hero-${field}-error`} className="booking-onboarding__error">{errors[field]}</p>
  ) : null;
  const oneWayNote = (
    <p className="booking-onboarding__note">
      <ShieldCheck size={18} aria-hidden="true" />{t.booking.oneWayNote}
    </p>
  );

  const backAriaLabel = step > 0
    ? fill(copy.backToStep, { step, title: copy.titles[step - 1] })
    : t.booking.wizard.back;

  return (
    <div
      ref={rootRef}
      className="booking-onboarding"
      dir={locale === "ar" ? "rtl" : "ltr"}
      data-booking-active={step > 0 || state.kind !== "idle" ? "true" : undefined}
    >
      <Suspense fallback={null}>
        <BookingStepUrlSync totalSteps={WIZARD_STEPS.length} onUrlStep={handleUrlStep} />
      </Suspense>

      <div className="booking-onboarding__progress">
        <p className="booking-onboarding__progress-label">
          {t.booking.wizard.step} {step + 1} {t.booking.wizard.of} {WIZARD_STEPS.length}
        </p>
        <div
          className="booking-onboarding__progress-bar"
          role="progressbar"
          aria-valuemin={1}
          aria-valuemax={WIZARD_STEPS.length}
          aria-valuenow={step + 1}
          aria-valuetext={`${t.booking.wizard.step} ${step + 1} ${t.booking.wizard.of} ${WIZARD_STEPS.length}`}
        >
          <span style={{ inlineSize: `${((step + 1) / WIZARD_STEPS.length) * 100}%` }} />
        </div>
      </div>

      <div className="booking-onboarding__ticket">
      <form
        onSubmit={handleSubmit}
        data-arc-console=""
        className="booking-onboarding__form"
        aria-label={t.booking.title}
      >
        <div key={step} className="booking-onboarding__step">
          {step > 0 && (
            <BackButton
              variant="top"
              onClick={() => goTo(step - 1)}
              ariaLabel={backAriaLabel}
            />
          )}
          <header className="booking-onboarding__heading">
            <h1 ref={headingRef} tabIndex={-1}>{copy.titles[step]}</h1>
            <p>{copy.subtitles[step]}</p>
          </header>

          {step === 0 && (
            <>
              <ChipGroup
                id="hero-trip-type"
                variant="segments"
                hideLabel
                label={copy.tripSwitchLabel}
                value={sameLocation ? "same" : "oneway"}
                options={[
                  { value: "same", label: copy.tripSwitchSame },
                  { value: "oneway", label: copy.tripSwitchOneWay },
                ]}
                onChange={setTripType}
              />
              <div className="booking-onboarding__locations" data-oneway={!sameLocation ? "true" : "false"}>
                <div className="booking-onboarding__field-slot booking-onboarding__field-slot--pickup">
                  <BookingLocationSelect
                    id="hero-pickup"
                    label={t.booking.pickup}
                    value={String(pickupIdx)}
                    options={locationOptions}
                    takenValue={sameLocation ? undefined : String(oneWayDropoffIdx)}
                    onChange={(value) => {
                      const nextIdx = Number(value);
                      if (!sameLocation && nextIdx === oneWayDropoffIdx) {
                        setOneWayDropoffIdx(pickupIdx);
                      }
                      setPickupIdx(nextIdx);
                      setTouched((prev) => ({ ...prev, pickup: true }));
                    }}
                    invalid={!!errors.pickup && touched.pickup}
                    describedBy={errors.pickup && touched.pickup ? "hero-pickup-error" : undefined}
                  />
                  {fieldError("pickup")}

                  <div
                    className="booking-onboarding__swap"
                    data-open={!sameLocation ? "true" : "false"}
                    aria-hidden={sameLocation ? "true" : undefined}
                    inert={sameLocation || undefined}
                  >
                    <button
                      type="button"
                      className="booking-onboarding__swap-btn"
                      aria-label={copy.swapLocations}
                      tabIndex={sameLocation ? -1 : 0}
                      onClick={swapLocations}
                    >
                      <ArrowUpDown
                        className="booking-onboarding__swap-icon"
                        size={20}
                        strokeWidth={2}
                        aria-hidden="true"
                        style={{ "--swap-rot": swapFlip ? "180deg" : "0deg" } as React.CSSProperties}
                      />
                    </button>
                  </div>
                </div>

                <div
                  className="booking-onboarding__dropoff-collapse"
                  data-open={!sameLocation ? "true" : "false"}
                  aria-hidden={sameLocation ? "true" : undefined}
                  inert={sameLocation || undefined}
                >
                  <div className="booking-onboarding__dropoff-inner">
                    <div className="booking-onboarding__field-slot">
                      <BookingLocationSelect
                        id="hero-dropoff"
                        label={t.booking.dropoff}
                        value={String(oneWayDropoffIdx)}
                        options={locationOptions.filter((option) => option.value !== String(pickupIdx))}
                        takenValue={String(pickupIdx)}
                        onChange={(value) => {
                          setOneWayDropoffIdx(Number(value));
                          setTouched((prev) => ({ ...prev, dropoff: true }));
                        }}
                        invalid={!sameLocation && !!errors.dropoff && touched.dropoff}
                        describedBy={!sameLocation && errors.dropoff && touched.dropoff ? "hero-dropoff-error" : undefined}
                      />
                      {!sameLocation && fieldError("dropoff")}
                      {oneWayNote}
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {step === 1 && (
            <div className="booking-onboarding__schedule">
              <ChipGroup
                id="hero-duration"
                label={copy.duration}
                value={String([1, 2, 3, 7].find((days) => startDate && addDays(startDate, days) === endDate) ?? "")}
                options={[1, 2, 3, 7].map((days, index) => ({ value: String(days), label: copy.durations[index] }))}
                onChange={(value) => {
                  if (!startDate) return;
                  setEndDate(addDays(startDate, Number(value)));
                  setTouched((prev) => ({ ...prev, endDate: true }));
                }}
                disabled={!startDate}
              />
              <div className="booking-onboarding__date-groups">
                {([
                  { key: "start", label: t.booking.depart, date: startDate, time: startTime, setDate: setStartDate, setTime: setStartTime, min: todayInput(), dateLabel: t.booking.startDate, timeLabel: t.booking.startTime },
                  { key: "end", label: t.booking.retour, date: endDate, time: endTime, setDate: setEndDate, setTime: setEndTime, min: minEnd, dateLabel: t.booking.endDate, timeLabel: t.booking.endTime },
                ] as const).map((group) => (
                  <fieldset key={group.key} className="booking-onboarding__date-group">
                    <legend>{group.label}</legend>
                    <div className="booking-onboarding__date-row">
                      <div>
                        <div className="booking-onboarding__date-box">
                          <FieldLabel htmlFor={`hero-${group.key}-date`}>{copy.date}</FieldLabel>
                          <DateField
                            id={`hero-${group.key}-date`}
                            value={group.date}
                            onDraftEmptyChange={(empty) => setEmptyDrafts((prev) => ({ ...prev, [`${group.key}Date`]: empty }))}
                            min={group.min}
                            onChange={(v) => { edited.current[`${group.key}Date`] = true; group.setDate(v); setTouched((p) => ({ ...p, [`${group.key}Date`]: true })); }}
                            onBlur={() => setTouched((p) => ({ ...p, [`${group.key}Date`]: true }))}
                            aria-label={group.dateLabel}
                            aria-invalid={!!errors[`${group.key}Date`] && touched[`${group.key}Date`]}
                            aria-describedby={errors[`${group.key}Date`] && touched[`${group.key}Date`] ? `hero-${group.key}Date-error` : undefined}
                          />
                        </div>
                        {fieldError(`${group.key}Date`)}
                      </div>
                      <div>
                        <div className="booking-onboarding__date-box">
                          <FieldLabel htmlFor={`hero-${group.key}-time`}>{copy.time}</FieldLabel>
                          <TimeField
                            id={`hero-${group.key}-time`}
                            value={group.time}
                            onDraftEmptyChange={(empty) => setEmptyDrafts((prev) => ({ ...prev, [`${group.key}Time`]: empty }))}
                            step={900}
                            onChange={(v) => { edited.current[`${group.key}Time`] = true; group.setTime(v); setTouched((p) => ({ ...p, [`${group.key}Time`]: true })); }}
                            onBlur={() => setTouched((p) => ({ ...p, [`${group.key}Time`]: true }))}
                            aria-label={group.timeLabel}
                            aria-invalid={!!errors[`${group.key}Time`] && touched[`${group.key}Time`]}
                            aria-describedby={errors[`${group.key}Time`] && touched[`${group.key}Time`] ? `hero-${group.key}Time-error` : undefined}
                          />
                        </div>
                        {fieldError(`${group.key}Time`)}
                      </div>
                    </div>
                  </fieldset>
                ))}
              </div>
            </div>
          )}

          {isLast && (
            <div className="booking-onboarding__vehicle">
              <dl className="booking-onboarding__summary">
                {[
                  { label: t.booking.pickup, place: pickup, date: startDate, time: startTime },
                  { label: t.booking.dropoff, place: dropoff, date: endDate, time: endTime },
                ].map((row, index) => (
                  <div key={index} className="booking-onboarding__stop">
                    <dt><span className="booking-onboarding__dot" aria-hidden="true" /><span className="sr-only">{row.label}</span></dt>
                    <dd><strong>{row.place}</strong><span><bdi>{formatDay(row.date)} · {row.time}</bdi></span></dd>
                  </div>
                ))}
              </dl>
              {oneWay && oneWayNote}
              <ChipGroup
                id="hero-vehicle-filter"
                label={t.fleet.filters}
                value={vehicleFilter}
                options={VEHICLE_FILTERS.map((value, index) => ({ value, label: copy.filters[index] }))}
                onChange={(value) => setVehicleFilter(value as VehicleFilter)}
              />
            </div>
          )}
        </div>

        <div
          className={cn(
            "booking-onboarding__actions",
            step > 0 && "booking-onboarding__actions--split",
          )}
          data-booking-cta
        >
          {step > 0 && (
            <BackButton
              variant="bottom"
              onClick={() => goTo(step - 1)}
              ariaLabel={backAriaLabel}
              disabled={state.kind === "loading"}
            />
          )}
          <button
            type="submit"
            disabled={state.kind === "loading" || missingRequired}
            aria-busy={state.kind === "loading"}
            className={cn("btn-primary booking-onboarding__next", isLast && "booking-onboarding__search")}
          >
            {state.kind === "loading" ? (
              <span className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />
            ) : isLast ? <Search size={18} aria-hidden="true" /> : null}
            {state.kind === "loading" ? t.booking.searching : isLast ? copy.search : t.booking.wizard.next}
            {!isLast && state.kind !== "loading" && <ArrowRight className="rtl-flip" size={18} aria-hidden="true" />}
          </button>
        </div>
        {notice && <p role="alert" className="booking-onboarding__error booking-onboarding__notice"><AlertCircle size={18} aria-hidden="true" />{notice}</p>}
      </form>

      {isLast && state.kind !== "idle" && (
        <div ref={resultsRef} className="booking-results" aria-live="polite" aria-busy={state.kind === "loading"}>
          {state.kind === "loading" && <ResultsSkeleton />}
          {state.kind === "error" && (
            <ResultsError message={state.message} onEditDatesLocations={editDatesAndLocations} />
          )}
          {state.kind === "done" && (
            <ResultsList
              data={state.data}
              vehicleFilter={vehicleFilter}
              oneWay={oneWay}
              stale={state.data.period.startDate !== startDate || state.data.period.endDate !== endDate || state.data.pickupLocation !== pickup || state.data.dropoffLocation !== dropoff}
              onEdit={reset}
              onEditDatesLocations={editDatesAndLocations}
              periodHref={(vehicle) => `/reservation/${vehicleSlug(vehicle)}?${new URLSearchParams({ start: dateTimeToISO(startDate, startTime), end: dateTimeToISO(endDate, endTime), pickup, dropoff }).toString()}`}
            />
          )}
        </div>
      )}
      </div>
    </div>
  );
}

function ResultsList({
  data,
  vehicleFilter,
  oneWay,
  stale,
  onEdit,
  onEditDatesLocations,
  periodHref,
}: {
  data: AvailabilitySearchResponse;
  vehicleFilter: VehicleFilter;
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
    for (const r of data.results) if (!seen.has(r.vehicle.category.name)) seen.set(r.vehicle.category.name, r.vehicle.category.name);
    return [...seen.keys()];
  }, [data.results]);

  const shown = useMemo(() => {
    let list = data.results.filter(({ vehicle }) => {
      const categoryName = vehicle.category.name.trim().toLocaleLowerCase("fr");
      if (vehicleFilter === "economy") return /citadine|économique|economique|economy/.test(categoryName);
      if (vehicleFilter === "suv") return /suv/.test(categoryName);
      if (vehicleFilter === "automatic") return vehicle.transmission.trim().toLowerCase() === "automatique";
      return true;
    });
    if (category) list = list.filter((r) => r.vehicle.category.name === category);
    if (sort === "price_desc") list = [...list].sort((a, b) => b.pricing.total - a.pricing.total);
    else if (sort === "year_desc") list = [...list].sort((a, b) => b.vehicle.year - a.vehicle.year || a.pricing.total - b.pricing.total);
    else list = [...list].sort((a, b) => a.pricing.total - b.pricing.total);
    return list;
  }, [data.results, category, sort, vehicleFilter]);

  const days = data.period.days;
  const daysLabel = formatPlural(days, locale, t.booking.durationDays);
  const countLabel = formatPlural(shown.length, locale, t.booking.vehicleCount);
  const arrow = locale === "ar" ? "←" : "→";
  const periodLabel = `${formatDateShortMonth(data.period.startDate, locale)} ${arrow} ${formatDateShortMonth(data.period.endDate, locale)}`;
  const routeLabel = oneWay ? `${data.pickupLocation} ${arrow} ${data.dropoffLocation}` : data.pickupLocation;

  return (
    <div>
      <div className="booking-results__head">
        <h3 className="booking-results__title">{t.booking.resultsTitle}</h3>
        <span className="booking-results__count tnum">{countLabel}</span>
      </div>

      {stale && (
        <p className="mb-3 flex items-start gap-2 rounded-xl border border-amber-border bg-amber-bg px-3.5 py-2.5 text-[12px] font-medium leading-5 text-amber">
          <Search className="mt-px h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
          {t.booking.staleNotice}
        </p>
      )}

      <div className="booking-summary-card">
        <div className="booking-summary-card__row">
          <div className="booking-summary-card__meta">
            <CheckCircle2 size={16} className="shrink-0 text-ok" strokeWidth={2.2} aria-hidden="true" />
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
        <p className="booking-summary-card__route" aria-label={routeLabel} title={routeLabel}>
          {routeLabel}
        </p>
      </div>

      {data.results.length > 1 && (
        <div className="booking-filters-row">
          <FilterSelect
            ariaLabel={t.fleet.category}
            value={category}
            onChange={setCategory}
            options={[
              { value: "", label: t.fleet.allCategories, short: t.fleet.filterShort.categories },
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
              { value: "price_asc", label: t.fleet.sortPriceAsc, short: t.fleet.filterShort.priceAsc },
              { value: "price_desc", label: t.fleet.sortPriceDesc, short: t.fleet.filterShort.priceDesc },
              { value: "year_desc", label: t.fleet.sortNewest, short: t.fleet.filterShort.newest },
            ]}
            leadingIcon={<ArrowUpDown className="h-3.5 w-3.5" strokeWidth={2} />}
            menuAlign="end"
          />
        </div>
      )}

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
        <div className="mt-4 rounded-2xl border border-dashed border-ink/10 bg-surface px-6 py-10 text-center">
          <p className="font-heading text-[17px] font-medium text-foreground">{t.booking.resultsEmptyTitle}</p>
          <p className="mx-auto mt-2 max-w-md text-[13px] leading-6 text-foreground-soft">{t.booking.resultsEmptyDesc}</p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-4">
            <Link href="/vehicules" className="inline-flex min-h-11 items-center text-[13.5px] font-medium text-ink hover:text-ink">{t.nav.fleet}<ArrowRight className="rtl-flip ms-1.5 h-4 w-4" /></Link>
            <Link href="/contact" className="inline-flex min-h-11 items-center text-[13.5px] font-medium text-foreground-soft hover:text-foreground">{t.contact.send}</Link>
          </div>
        </div>
      )}

      <div className="booking-results__footer" data-booking-cta>
        <BackButton
          variant="bottom"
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
    <div role="status" className="text-center sm:text-start">
      <p className="inline-flex items-center gap-2 text-[12.5px] font-medium text-foreground-soft">
        <span className="h-3.5 w-3.5 animate-spin rounded-full border-[1.5px] border-ink/60 border-t-transparent" aria-hidden="true" />
        {t.booking.searching}
      </p>
      <div className="booking-results__grid">
        {[0, 1, 2].map((i) => (
          <div key={i} className="overflow-hidden rounded-[20px] border border-ink/10 bg-surface">
            <div className="relative aspect-[4/3] w-full">
              <div className="skeleton absolute inset-0" />
              <div className="skeleton absolute end-2.5 top-2.5 h-7 w-20 rounded-full" />
            </div>
            <div className="flex flex-col gap-3 p-3.5">
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center gap-2">
                  <div className="skeleton size-[22px] shrink-0 rounded-full" />
                  <div className="skeleton h-5 w-36 rounded-md" />
                </div>
                <div className="skeleton h-3.5 w-3/4 rounded-md" />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="skeleton h-6 w-24 rounded-md" />
                  <div className="skeleton h-3.5 w-36 rounded-md" />
                </div>
                <div className="skeleton h-11 w-full rounded-full min-[430px]:w-28" />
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
    <div role="alert" className="rounded-2xl border border-danger-border bg-danger-bg px-5 py-6 text-center">
      <p className="flex items-center justify-center gap-2 text-[13.5px] font-medium text-danger"><AlertCircle className="h-4 w-4" />{message}</p>
      <div className="mt-4 flex flex-wrap items-center justify-center gap-4">
        <Link href="/vehicules" className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-foreground hover:text-ink">{t.nav.fleet}<ArrowRight className="rtl-flip h-4 w-4" /></Link>
        <Link href="/contact" className="inline-flex text-[13.5px] font-medium text-foreground-soft hover:text-foreground">{t.contact.send}</Link>
      </div>
      <div className="booking-results__footer" data-booking-cta>
        <BackButton
          variant="bottom"
          fullWidth
          label={t.booking.onboarding.editDatesLocations}
          ariaLabel={t.booking.onboarding.editDatesLocations}
          onClick={onEditDatesLocations}
        />
      </div>
    </div>
  );
}
