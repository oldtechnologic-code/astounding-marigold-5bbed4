"use client";

import { BookingCustomerFields, RedAsterisks } from "./booking-customer-fields";
import {
  reservationCustomerSchema,
  secondDriverSchema,
  CUSTOMER_FIELDS,
  SECOND_DRIVER_FIELDS,
  type CustomerField,
  type CustomerValues,
  type SecondDriverField,
  type SecondDriverValues,
} from "@/lib/reservation-customer";
import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  MapPin,
  Loader2,
  TriangleAlert,
  Clock,
  CheckCircle2,
  AlertCircle,
  Car,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatMAD } from "@/lib/format";
import {
  addCalendarDays,
  defaultPickupSlot,
  isoToMoroccoDateTime,
  moroccoDate,
  moroccoDateTimeToISO,
} from "@/lib/morocco-time";
import { locationAt, DEFAULT_PICKUP_INDEX, DEFAULT_DROPOFF_INDEX } from "@/lib/content";
import { useI18n } from "@/components/site/i18n-provider";
import type { PublicVehicle, PricingResult } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Select, FieldLabel } from "@/components/ui/input";
import { DateField, TimeField } from "@/components/ui/date-time-field";
import { Stepper } from "@/components/ui/stepper";
import { Badge } from "@/components/ui/badge";
import { VehicleImage, specLabels } from "@/components/site/vehicle-card";
import { apiErrorMessage } from "@/lib/api-error";
import { isVehicleBookable } from "@/lib/vehicle-status";
import { vehicleSlug } from "@/lib/utils";
import { fill } from "@/lib/messages";

const buildISO = moroccoDateTimeToISO;
const addDays = addCalendarDays;

function formatDateDisplay(dateStr: string): string {
  if (!dateStr) return "—";
  const [y, m, d] = dateStr.split("-");
  return `${d}/${m}/${y}`;
}

// Compact vehicle card — 96×64 thumb, category·year, price, Changer link
function CompactVehicleCard({ vehicle }: { vehicle: PublicVehicle }) {
  const { t, locale } = useI18n();
  const labels = specLabels(locale);
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-3 shadow-soft sm:p-3.5">
      <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-[12px] bg-surface-muted">
        <VehicleImage vehicle={vehicle} className="absolute inset-0 h-full w-full" sizes="96px" imgClassName="object-cover" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate font-heading text-[16px] font-medium leading-tight tracking-heading text-foreground">
          {vehicle.brand} {vehicle.model}
        </p>
        <p className="mt-0.5 truncate text-xs text-foreground-faint">
          {labels.category(vehicle.category.name)} · {vehicle.year}
        </p>
        <p className="mt-1 text-[13px] font-medium tabular-nums text-foreground">
          {formatMAD(vehicle.category.basePriceDay, locale)} <span className="font-normal text-foreground-faint">/ jour HT</span>
        </p>
      </div>
      <Link
        href="/vehicules"
        className="shrink-0 rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/30"
      >
        {t.bookingForm.changeVehicle || "Changer de véhicule"}
      </Link>
    </div>
  );
}

function getTierMessage(price: PricingResult | null, vehicle: PublicVehicle, locale: string, t: any): string | null {
  if (!price) return null;
  const cat = vehicle.category;
  const days = price.days;
  let need: number | null = null;
  let target: number | null = null;
  if (days < 3 && cat.price3to6Days) {
    need = 3 - days;
    target = cat.price3to6Days;
  } else if (days >= 3 && days < 7 && cat.price7plusDays) {
    need = 7 - days;
    target = cat.price7plusDays;
  }
  if (need == null || target == null) return null;
  const priceStr = formatMAD(target, locale as any);
  // Handle plural via translation keys
  if (t.bookingForm?.tierUpgrade && t.bookingForm?.tierUpgradePlural) {
    const template = need === 1 ? t.bookingForm.tierUpgrade : t.bookingForm.tierUpgradePlural;
    return fill(template, { n: need, price: priceStr });
  }
  // Fallback FR
  const unit = need === 1 ? "jour" : "jours";
  return `Plus que ${need} ${unit} pour passer à ${priceStr} / jour`;
}

export function BookingForm({
  vehicle,
  preset,
}: {
  vehicle: PublicVehicle;
  preset?: { start?: string; end?: string; pickup?: string; dropoff?: string };
}) {
  const { t, locale } = useI18n();
  const labels = specLabels(locale);
  const router = useRouter();
  const locations = t.booking.pickupLocations;

  const [startDate, setStartDate] = useState(() => moroccoDate());
  const [endDate, setEndDate] = useState(() => addDays(moroccoDate(), 2));
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("09:00");
  const [pickup, setPickup] = useState(preset?.pickup || locationAt(locations, DEFAULT_PICKUP_INDEX));
  const [dropoff, setDropoff] = useState(preset?.dropoff || locationAt(locations, DEFAULT_DROPOFF_INDEX));

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [cin, setCin] = useState("");
  const [passport, setPassport] = useState("");
  const [license, setLicense] = useState("");
  const [licenseCountry, setLicenseCountry] = useState(t.bookingForm.defaultLicenseCountry);
  const [nationality, setNationality] = useState("MA");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [message, setMessage] = useState("");
  const [secondDriverEnabled, setSecondDriverEnabled] = useState(false);
  const [secondDriverValues, setSecondDriverValues] = useState<SecondDriverValues>({
    firstName: "",
    lastName: "",
    idNumber: "",
    licenseNumber: "",
    phone: "",
  });

  const [checking, setChecking] = useState(false);
  const [price, setPrice] = useState<PricingResult | null>(null);
  const statusBookable = isVehicleBookable(vehicle.status);
  const [available, setAvailable] = useState<boolean | null>(statusBookable ? null : false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [touched, setTouched] = useState<Record<string, boolean>>(() =>
    Object.fromEntries([
      ...CUSTOMER_FIELDS.map(field => [field, false] as const),
      ...SECOND_DRIVER_FIELDS.map(field => [`secondDriver.${field}`, false] as const),
    ]),
  );

  const [apiFieldErrors, setApiFieldErrors] = useState<Record<string, string>>({});
  const customerValues = useMemo<CustomerValues>(() => ({ firstName, lastName, nationality, city, phone, email, address, cin, passportNumber: passport, licenseNumber: license, licenseCountry, message }), [firstName, lastName, nationality, city, phone, email, address, cin, passport, license, licenseCountry, message]);
  const customerErrorMessage = useCallback((field: string, code: string) => {
    const customerLabels: Record<string, string> = { firstName: t.booking.firstName, lastName: t.booking.lastName, nationality: t.booking.nationality, city: t.booking.city, phone: t.booking.phone, email: t.bookingForm.email, address: t.booking.address, cin: t.booking.cin, passportNumber: t.booking.passport, licenseNumber: t.booking.license, licenseCountry: t.booking.licenseCountry, message: t.bookingForm.message };
    return (t.bookingForm.customerErrors[code] || t.bookingForm.customerErrors.invalid).replace("{field}", (customerLabels[field] || field).replace(/\s*\*/g, ""));
  }, [t]);
  const secondDriverErrorMessage = useCallback((field: SecondDriverField, code: string) => {
    const fieldLabels: Record<SecondDriverField, string> = {
      firstName: t.booking.firstName,
      lastName: t.booking.lastName,
      idNumber: t.bookingForm.secondDriverIdNumber,
      licenseNumber: t.booking.license,
      phone: t.booking.phone,
    };
    const translation = t.bookingForm.secondDriverErrors[code] || t.bookingForm.customerErrors[code];
    return translation
      ? translation.replace("{field}", fieldLabels[field].replace(/\s*\*/g, ""))
      : code || t.bookingForm.customerErrors.invalid.replace("{field}", fieldLabels[field].replace(/\s*\*/g, ""));
  }, [t]);
  const changeCustomer = (field: CustomerField, value: string) => {
    const setters = { firstName: setFirstName, lastName: setLastName, nationality: setNationality, city: setCity, phone: setPhone, email: setEmail, address: setAddress, cin: setCin, passportNumber: setPassport, licenseNumber: setLicense, licenseCountry: setLicenseCountry, message: setMessage };
    setters[field](value);
    setApiFieldErrors(previous => {
      const next = { ...previous }; delete next[field];
      if (field === "nationality") { delete next.cin; delete next.passportNumber; }
      return next;
    });
  };

  const changeSecondDriver = (field: SecondDriverField, value: string) => {
    setSecondDriverValues(previous => ({ ...previous, [field]: value }));
    const key = `secondDriver.${field}`;
    setApiFieldErrors(previous => {
      const next = { ...previous };
      delete next[key];
      return next;
    });
  };
  const toggleSecondDriver = (enabled: boolean) => {
    setSecondDriverEnabled(enabled);
    if (!enabled) {
      setTouched(previous => ({
        ...previous,
        ...Object.fromEntries(SECOND_DRIVER_FIELDS.map(field => [`secondDriver.${field}`, false])),
      }));
      setApiFieldErrors(previous => {
        const next = { ...previous };
        for (const field of SECOND_DRIVER_FIELDS) delete next[`secondDriver.${field}`];
        return next;
      });
    }
  };

  const WIZARD_STEPS = useMemo(
    () => [
      { label: t.booking.wizard.locations, fullLabel: `${t.booking.pickup} · ${t.booking.dropoff}` },
      { label: t.booking.wizard.schedule, fullLabel: `${t.booking.startDate} · ${t.booking.startTime}` },
      { label: t.booking.wizard.yourInfo, fullLabel: t.booking.confirm },
    ],
    [t],
  );
  const [step, setStep] = useState(0);
  const [stepDir, setStepDir] = useState<"forward" | "back">("forward");
  const [maxVisited, setMaxVisited] = useState(0);
  const stepTitleRef = useRef<HTMLHeadingElement>(null);
  const stepSectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const start = preset?.start ? isoToMoroccoDateTime(preset.start) : null;
    if (start) {
      setStartDate(start.date);
      setStartTime(start.time);
    }
    const end = preset?.end ? isoToMoroccoDateTime(preset.end) : null;
    if (end) {
      setEndDate(end.date);
      setEndTime(end.time);
    }
  }, [preset?.start, preset?.end]);

  useEffect(() => {
    if (preset?.start || preset?.end) return;
    const slot = defaultPickupSlot();
    setStartDate((v) => (touched.startDate ? v : slot.date));
    setStartTime((v) => (touched.startTime ? v : slot.time));
    setEndDate((v) => (touched.endDate ? v : addDays(slot.date, 2)));
    setEndTime((v) => (touched.endTime ? v : slot.time));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startISO = useMemo(() => buildISO(startDate, startTime), [startDate, startTime]);
  const endISO = useMemo(() => buildISO(endDate, endTime), [endDate, endTime]);

  const datesValid = useMemo(() => endDate > startDate || (endDate === startDate && endTime > startTime), [startDate, endDate, startTime, endTime]);

  const fieldErrors = useMemo(() => {
    const e: Record<string, string> = {};
    const msg = t.booking.onboarding.errors;
    const own = t.bookingForm.errors;
    if (!pickup) e.pickup = msg.pickup;
    if (!dropoff) e.dropoff = msg.dropoff;
    if (!startDate) e.startDate = msg.startDate;
    if (!endDate) e.endDate = msg.endDate;
    if (!startTime) e.startTime = msg.startTime;
    if (!endTime) e.endTime = msg.endTime;
    if (startDate && endDate) {
      if (endDate < startDate) e.endDate = msg.dateOrder;
      else if (endDate === startDate && startTime && endTime && endTime <= startTime) e.endTime = own.timeOrder;
    }
    const parsed = reservationCustomerSchema.safeParse(customerValues);
    if (!parsed.success) for (const issue of parsed.error.issues) {
      const field = String(issue.path[0]);
      if (!e[field]) e[field] = customerErrorMessage(field, issue.message);
    }
    if (secondDriverEnabled) {
      const parsedSecondDriver = secondDriverSchema.safeParse(secondDriverValues);
      if (!parsedSecondDriver.success) for (const issue of parsedSecondDriver.error.issues) {
        const field = String(issue.path[0]) as SecondDriverField;
        if (SECOND_DRIVER_FIELDS.includes(field)) {
          const key = `secondDriver.${field}`;
          if (!e[key]) e[key] = secondDriverErrorMessage(field, issue.message);
        }
      }
    }
    for (const [field, code] of Object.entries(apiFieldErrors)) {
      if (field.startsWith("secondDriver.")) {
        if (!secondDriverEnabled) continue;
        const secondField = field.slice("secondDriver.".length) as SecondDriverField;
        if (SECOND_DRIVER_FIELDS.includes(secondField)) e[field] = secondDriverErrorMessage(secondField, code);
      } else {
        e[field] = customerErrorMessage(field, code);
      }
    }
    return e;
  }, [pickup, dropoff, startDate, endDate, startTime, endTime, customerValues, customerErrorMessage, secondDriverEnabled, secondDriverValues, secondDriverErrorMessage, apiFieldErrors, t]);

  useEffect(() => {
    if (!vehicle) return;
    if (!isVehicleBookable(vehicle.status)) {
      setChecking(false);
      setPrice(null);
      setAvailable(false);
      return;
    }
    let cancelled = false;
    setChecking(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/public/availability?vehicleId=${vehicle.id}&startDate=${encodeURIComponent(startISO)}&endDate=${encodeURIComponent(endISO)}`);
        if (res.ok) {
          const data = await res.json();
          if (!cancelled) {
            setPrice(data.pricing);
            setAvailable(data.available);
          }
        } else if (!cancelled) {
          setAvailable(null);
          setPrice(null);
        }
      } catch {
        if (!cancelled) { setAvailable(null); setPrice(null); }
      } finally {
        if (!cancelled) setChecking(false);
      }
    }, 300);
    return () => { cancelled = true; clearTimeout(timer); }
  }, [vehicle, startISO, endISO]);

  const infoFields = [
    ...CUSTOMER_FIELDS.filter(field => field !== "message"),
    ...(secondDriverEnabled ? SECOND_DRIVER_FIELDS.map(field => `secondDriver.${field}`) : []),
    "message",
  ];
  const STEP_FIELDS: string[][] = [
    ["pickup", "dropoff"],
    ["startDate", "startTime", "endDate", "endTime"],
    infoFields,
  ];

  const goTo = useCallback(
    (index: number) => {
      setStepDir(index < step ? "back" : "forward");
      setStep(index);
      setMaxVisited((m) => Math.max(m, index));
      setError(null);
      // Scroll to step start with offset for sticky header + stepper
      requestAnimationFrame(() => {
        const el = document.getElementById(`step-${index}`);
        if (el) {
          el.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
          // Focus title for accessibility
          const title = el.querySelector("h3");
          if (title) (title as HTMLElement).focus({ preventScroll: true });
        }
      });
    },
    [step],
  );

  const stepClass = (extra: string) =>
    cn("arc-step-enter scroll-mt-[calc(var(--header-h)+5.5rem)]", stepDir === "back" && "arc-step-enter--back", extra);
  const focusAndScrollField = (field: string) => {
    const wrapper = document.getElementById(`field-${field}`);
    wrapper?.querySelector<HTMLElement>("input,select,textarea")?.focus({ preventScroll: true });
    wrapper?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
  };

  const goNext = () => {
    const fields = STEP_FIELDS[step] ?? [];
    setTouched((prev) => {
      const next = { ...prev };
      for (const f of fields) next[f] = true;
      return next;
    });
    const firstInvalid = fields.find(field => fieldErrors[field]);
    if (firstInvalid) {
      if (step === 2) {
        setError(null);
        setTimeout(() => focusAndScrollField(firstInvalid), 0);
      } else {
        setError(fieldErrors[firstInvalid]);
        document.getElementById(`field-${firstInvalid}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      return;
    }
    if (step === 1 && !datesValid) {
      setError(t.booking.errorDates);
      return;
    }
    goTo(Math.min(step + 1, WIZARD_STEPS.length - 1));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (step < WIZARD_STEPS.length - 1) {
      goNext();
      return;
    }
    setError(null);
    setTouched(Object.fromEntries(STEP_FIELDS.flat().map(field => [field, true])));

    if (Object.keys(fieldErrors).length > 0) {
      const firstKey = STEP_FIELDS.flat().find(field => fieldErrors[field]) || Object.keys(fieldErrors)[0];
      const owner = STEP_FIELDS.findIndex((fields) => fields.includes(firstKey));
      if (owner >= 0 && owner !== step) setStep(owner);
      setTimeout(() => focusAndScrollField(firstKey), 0);
      return;
    }
    if (!datesValid) {
      setError(t.booking.errorDates);
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/public/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          vehicleId: vehicle.id,
          startDate: startISO,
          endDate: endISO,
          pickupLocation: pickup,
          dropoffLocation: dropoff,
          firstName,
          lastName,
          phone,
          email,
          cin: cin || undefined,
          passportNumber: passport || undefined,
          licenseNumber: license || undefined,
          licenseCountry,
          nationality,
          address,
          city,
          options: [], // extras supprimés — toujours vide, rétrocompatibilité
          message,
          secondDriver: secondDriverEnabled ? {
            firstName: secondDriverValues.firstName.trim(),
            lastName: secondDriverValues.lastName.trim(),
            idNumber: secondDriverValues.idNumber.trim(),
            licenseNumber: secondDriverValues.licenseNumber.trim(),
            phone: secondDriverValues.phone.trim(),
          } : null,
        }),
      });
      const data = await res.json();
      if (res.ok && data.reservation) {
        router.push(`/reservation/confirme/${data.reservation.reference}`);
      } else if ((res.status === 400 || res.status === 422) && (data.fieldErrors || data.details)) {
        const mapped: Record<string, string> = {};
        const addMappedError = (field: string, issues: unknown) => {
          const validCustomerField = CUSTOMER_FIELDS.includes(field as CustomerField);
          const secondDriverField = field.startsWith("secondDriver.")
            ? field.slice("secondDriver.".length)
            : "";
          const validSecondDriverField = SECOND_DRIVER_FIELDS.includes(secondDriverField as SecondDriverField);
          if (!validCustomerField && !validSecondDriverField) return;
          const issue = Array.isArray(issues)
            ? issues.find(value => typeof value === "string")
            : typeof issues === "string" ? issues : undefined;
          if (typeof issue === "string") mapped[field] = issue;
        };
        const hasFieldErrors = data.fieldErrors && typeof data.fieldErrors === "object" && Object.keys(data.fieldErrors).length > 0;
        const returnedErrors = hasFieldErrors ? data.fieldErrors : data.details ?? data.fieldErrors;
        if (returnedErrors && typeof returnedErrors === "object") {
          for (const [field, issues] of Object.entries(returnedErrors)) {
            if (field === "secondDriver" && issues && typeof issues === "object" && !Array.isArray(issues)) {
              for (const [name, nestedIssues] of Object.entries(issues)) addMappedError(`secondDriver.${name}`, nestedIssues);
            } else {
              addMappedError(field, issues);
            }
          }
        }
        if (Object.keys(mapped).length) {
          setApiFieldErrors(mapped);
          setTouched(previous => ({ ...previous, ...Object.fromEntries(Object.keys(mapped).map(field => [field, true])) }));
          setStep(2);
          const first = STEP_FIELDS[2].find(field => mapped[field]);
          if (first) setTimeout(() => focusAndScrollField(first), 0);
        } else setError(apiErrorMessage(t, locale, res.status, data, t.errors.generic));
      } else if (res.status === 409) {
        setError(apiErrorMessage(t, locale, res.status, data, t.booking.unavailableMsg));
      } else {
        setError(apiErrorMessage(t, locale, res.status, data, t.errors.generic));
      }
    } catch {
      setError(t.errors.network);
    } finally {
      setSubmitting(false);
    }
  };

  const secondDriverSummaryName = [secondDriverValues.firstName.trim(), secondDriverValues.lastName.trim()].filter(Boolean).join(" ") || "—";
  const today = moroccoDate();
  const lastStep = WIZARD_STEPS.length - 1;
  const tierMessage = getTierMessage(price, vehicle, locale, t);
  const savings = price && vehicle.category.basePriceDay > price.dailyPriceHT ? (vehicle.category.basePriceDay - price.dailyPriceHT) * price.days : 0;

  return (
    <form noValidate onSubmit={handleSubmit} data-arc-console="" className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-8 xl:grid-cols-[minmax(0,1fr)_24rem] xl:gap-10">
      <div className="min-w-0 space-y-4">
        {/* Carte véhicule compacte — remplace la grande carte du haut */}
        <CompactVehicleCard vehicle={vehicle} />

        {/* Indicateur d'étapes sticky sous header flottant */}
        <div className="sticky top-[calc(var(--header-h)+0.5rem)] z-20 -mx-4 border-y border-border/60 bg-white/90 px-4 py-3 backdrop-blur-md sm:mx-0 sm:rounded-xl sm:border sm:px-4">
          <Stepper
            steps={WIZARD_STEPS}
            current={step}
            maxVisited={maxVisited}
            onSelect={goTo}
            word={t.booking.wizard.step}
            className="gap-x-1"
          />
          <p className="sr-only" aria-live="polite">
            {`${t.booking.wizard.step} ${step + 1} ${t.booking.wizard.of} ${WIZARD_STEPS.length} — ${WIZARD_STEPS[step].label}`}
          </p>
        </div>

        {/* Mini-résumé sticky discret — barre fine */}
        {price && (
          <div className="sticky top-[calc(var(--header-h)+4.75rem)] z-10 flex items-center justify-between rounded-xl border border-border bg-surface-muted/60 px-4 py-2.5 text-[13px] font-medium sm:px-4 lg:hidden">
            <span className="inline-flex items-center gap-2">
              <Clock className="h-4 w-4 text-foreground-faint" />
              {price.days} {price.days > 1 ? t.booking.days : t.booking.day} · {formatMAD(price.totalTTC, locale)} TTC
            </span>
            {checking ? <span className="h-3 w-3 animate-spin rounded-full border-[1.5px] border-ink/50 border-t-transparent" /> : null}
          </div>
        )}

        {/* ——— ÉTAPE 1 : Lieux ——— */}
        {step === 0 && (
          <section id="step-0" ref={step === 0 ? stepSectionRef as any : undefined} aria-labelledby="step-lieux" className={stepClass("arc-step-panel rounded-2xl border border-border bg-surface p-4 sm:p-5 lg:p-6")}>
            <h3 id="step-lieux" tabIndex={-1} className="mb-4 font-heading text-[17px] font-medium tracking-heading text-foreground outline-none lg:text-[18px]">
              {t.bookingForm.stepLocations}
            </h3>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-5">
              <div id="field-pickup" className="space-y-1.5">
                <FieldLabel className="mb-0 text-xs font-medium uppercase tracking-[0.14em] text-foreground">
                  <RedAsterisks text={t.bookingForm.pickupRequired} />
                </FieldLabel>
                <div className="relative group">
                  <MapPin className="pointer-events-none absolute start-3.5 top-1/2 z-10 h-[18px] w-[18px] -translate-y-1/2 text-ink" strokeWidth={2.2} aria-hidden="true" />
                  <Select
                    value={pickup}
                    onChange={(e) => { setPickup(e.target.value); setTouched((p) => ({ ...p, pickup: true })); }}
                    onBlur={() => setTouched((p) => ({ ...p, pickup: true }))}
                    aria-label={t.booking.pickup}
                    aria-invalid={!!fieldErrors.pickup && touched.pickup}
                    selectClassName={cn("h-11 rounded-xl bg-surface py-2 ps-11 pe-10 text-[16px] lg:ps-12 lg:pe-11 font-medium shadow-[inset_0_1px_0_rgba(0,0,0,0.02)] focus:border-ink/50 focus:ring-[3px] focus:ring-ink/10", fieldErrors.pickup && touched.pickup ? "border-danger" : "border-border")}
                  >
                    {locations.map((l) => (<option key={l} value={l}>{l}</option>))}
                  </Select>
                </div>
                {fieldErrors.pickup && touched.pickup && <p className="flex items-center gap-1.5 text-[12px] font-medium text-danger"><AlertCircle className="h-3.5 w-3.5" />{fieldErrors.pickup}</p>}
              </div>

              <div id="field-dropoff" className="space-y-1.5">
                <FieldLabel className="mb-0 text-xs font-medium uppercase tracking-[0.14em] text-foreground">
                  <RedAsterisks text={t.bookingForm.dropoffRequired} />
                </FieldLabel>
                <div className="relative group">
                  <MapPin className="pointer-events-none absolute start-3.5 top-1/2 z-10 h-[18px] w-[18px] -translate-y-1/2 text-ink" strokeWidth={2.2} aria-hidden="true" />
                  <Select
                    value={dropoff}
                    onChange={(e) => { setDropoff(e.target.value); setTouched((p) => ({ ...p, dropoff: true })); }}
                    onBlur={() => setTouched((p) => ({ ...p, dropoff: true }))}
                    aria-label={t.booking.dropoff}
                    aria-invalid={!!fieldErrors.dropoff && touched.dropoff}
                    selectClassName={cn("h-11 rounded-xl bg-surface py-2 ps-11 pe-10 text-[16px] lg:ps-12 lg:pe-11 font-medium shadow-[inset_0_1px_0_rgba(0,0,0,0.02)] focus:border-ink/50 focus:ring-[3px] focus:ring-ink/10", fieldErrors.dropoff && touched.dropoff ? "border-danger" : "border-border")}
                  >
                    {locations.map((l) => (<option key={l} value={l}>{l}</option>))}
                  </Select>
                </div>
                {fieldErrors.dropoff && touched.dropoff && <p className="flex items-center gap-1.5 text-[12px] font-medium text-danger"><AlertCircle className="h-3.5 w-3.5" />{fieldErrors.dropoff}</p>}
              </div>
            </div>
          </section>
        )}

        {/* ——— ÉTAPE 2 : Dates & horaires ——— */}
        {step === 1 && (
          <section id="step-1" aria-labelledby="step-dates" className={stepClass("arc-step-panel rounded-2xl border border-border bg-surface p-4 sm:p-5 lg:p-6")}>
            <div className="mb-4 flex items-center justify-between">
              <h3 id="step-dates" tabIndex={-1} className="font-heading text-[17px] font-medium tracking-heading text-foreground outline-none lg:text-[18px]">
                {t.bookingForm.stepDates}
              </h3>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/30 bg-gold-soft/60 px-2.5 py-0.5 text-xs font-medium text-ink">
                <span className="h-1.5 w-1.5 rounded-full bg-gold" />
                {t.bookingForm.liveAvailability}
              </span>
            </div>

            {/* Nouveau bandeau basé sur VRAIS paliers fiche (remplace 10% off) */}
            {tierMessage && (
              <p className="mb-3 flex items-center gap-1.5 rounded-xl border border-gold/30 bg-gold-soft/60 px-3.5 py-2.5 text-[12.5px] font-medium text-ink">
                {tierMessage}
              </p>
            )}
            {price && savings > 0 && (
              <p className="mb-3 rounded-xl border border-ok-border bg-ok-bg px-3.5 py-2 text-[12.5px] font-medium text-ok">
                {fill(t.bookingForm.tierSavings || "Économie de {price} par rapport au tarif de base", { price: formatMAD(savings, locale) })} · {price.days} {price.days > 1 ? t.booking.days : t.booking.day} · {formatMAD(price.totalTTC, locale)} TTC
              </p>
            )}
            {price && !tierMessage && savings === 0 && (
              <p className="mb-3 text-[12.5px] font-medium text-foreground-soft">
                {price.days} {price.days > 1 ? t.booking.days : t.booking.day} · {formatMAD(price.totalTTC, locale)} TTC
                <span className="text-foreground-faint"> · {formatMAD(price.dailyPriceHT, locale)}/j HT</span>
              </p>
            )}

            <div className="space-y-4 xl:grid xl:grid-cols-2 xl:gap-5 xl:space-y-0">
              <div className="rounded-xl border border-border/70 bg-surface-muted/20 p-3.5 transition-colors duration-200 focus-within:border-ink/40 sm:p-4 lg:p-5">
                <div className="mb-2.5 flex items-center gap-2">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-ink/10 text-xs font-medium text-ink ring-1 ring-ink/20">1</span>
                  <p className="text-xs font-medium uppercase tracking-[0.12em] text-foreground">{t.booking.depart}</p>
                </div>
                <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:gap-5">
                  <div id="field-startDate" className="min-w-0 space-y-1.5">
                    <FieldLabel className="mb-0 text-xs font-medium text-foreground-soft">{t.bookingForm.startDateShort}</FieldLabel>
                    <DateField value={startDate} min={today} onChange={(v) => { setStartDate(v); setTouched((p) => ({ ...p, startDate: true })); }} onBlur={() => setTouched((p) => ({ ...p, startDate: true }))} aria-label={t.booking.startDate} aria-invalid={!!fieldErrors.startDate && touched.startDate} className={fieldErrors.startDate && touched.startDate ? "border-danger" : undefined} />
                    {fieldErrors.startDate && touched.startDate && <p className="flex items-center gap-1.5 text-[12px] font-medium text-danger"><AlertCircle className="h-3.5 w-3.5 shrink-0" />{fieldErrors.startDate}</p>}
                  </div>
                  <div id="field-startTime" className="min-w-0 space-y-1.5">
                    <FieldLabel className="mb-0 text-xs font-medium text-foreground-soft">{t.bookingForm.startTimeShort}</FieldLabel>
                    <TimeField value={startTime} step={900} onChange={(v) => { setStartTime(v); setTouched((p) => ({ ...p, startTime: true })); }} onBlur={() => setTouched((p) => ({ ...p, startTime: true }))} aria-label={t.booking.startTime} aria-invalid={!!fieldErrors.startTime && touched.startTime} className={fieldErrors.startTime && touched.startTime ? "border-danger" : undefined} />
                    {fieldErrors.startTime && touched.startTime && <p className="flex items-center gap-1.5 text-[12px] font-medium text-danger"><AlertCircle className="h-3.5 w-3.5 shrink-0" />{fieldErrors.startTime}</p>}
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-border/70 bg-surface-muted/20 p-3.5 transition-colors duration-200 focus-within:border-gold/50 sm:p-4 lg:p-5">
                <div className="mb-2.5 flex items-center gap-2">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gold-soft text-xs font-medium text-ink ring-1 ring-gold/30">2</span>
                  <p className="text-xs font-medium uppercase tracking-[0.12em] text-foreground">{t.booking.retour}</p>
                </div>
                <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:gap-5">
                  <div id="field-endDate" className="min-w-0 space-y-1.5">
                    <FieldLabel className="mb-0 text-xs font-medium text-foreground-soft">{t.bookingForm.endDateShort}</FieldLabel>
                    <DateField value={endDate} min={startDate} onChange={(v) => { setEndDate(v); setTouched((p) => ({ ...p, endDate: true })); }} onBlur={() => setTouched((p) => ({ ...p, endDate: true }))} aria-label={t.booking.endDate} aria-invalid={!!fieldErrors.endDate && touched.endDate} className={fieldErrors.endDate && touched.endDate ? "border-danger" : undefined} />
                    {fieldErrors.endDate && touched.endDate && <p className="flex items-center gap-1.5 text-[12px] font-medium text-danger"><AlertCircle className="h-3.5 w-3.5 shrink-0" />{fieldErrors.endDate}</p>}
                  </div>
                  <div id="field-endTime" className="min-w-0 space-y-1.5">
                    <FieldLabel className="mb-0 text-xs font-medium text-foreground-soft">{t.bookingForm.endTimeShort}</FieldLabel>
                    <TimeField value={endTime} step={900} onChange={(v) => { setEndTime(v); setTouched((p) => ({ ...p, endTime: true })); }} onBlur={() => setTouched((p) => ({ ...p, endTime: true }))} aria-label={t.booking.endTime} aria-invalid={!!fieldErrors.endTime && touched.endTime} className={fieldErrors.endTime && touched.endTime ? "border-danger" : undefined} />
                    {fieldErrors.endTime && touched.endTime && <p className="flex items-center gap-1.5 text-[12px] font-medium text-danger"><AlertCircle className="h-3.5 w-3.5 shrink-0" />{fieldErrors.endTime}</p>}
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ——— ÉTAPE 3 : Vos informations + confirmation ——— */}
        {step === 2 && (
          <div className="space-y-6">
            <section id="step-2" aria-labelledby="step-infos" className={stepClass("arc-step-panel rounded-2xl border border-border bg-surface p-4 sm:p-5 lg:p-6")}>
              <div className="mb-5 flex items-center justify-between">
                <h3 id="step-infos" tabIndex={-1} className="font-heading text-[17px] font-medium tracking-heading text-foreground outline-none lg:text-[18px]">
                  {t.booking.yourInfo}
                </h3>
                <span className="text-xs font-medium text-foreground-faint"><RedAsterisks text={t.bookingForm.requiredFields} /></span>
              </div>

              <BookingCustomerFields
                values={customerValues}
                errors={fieldErrors}
                touched={touched}
                onChange={changeCustomer}
                onBlur={field => setTouched(previous => ({ ...previous, [field]: true }))}
                secondDriverValues={secondDriverValues}
                secondDriverEnabled={secondDriverEnabled}
                onSecondDriverToggle={toggleSecondDriver}
                onSecondDriverChange={changeSecondDriver}
                onSecondDriverBlur={field => setTouched(previous => ({ ...previous, [`secondDriver.${field}`]: true }))}
              />
            </section>

            <section aria-labelledby="step-confirm" className={stepClass("arc-step-panel rounded-2xl border-2 border-border bg-surface p-4 sm:p-5 lg:p-6 scroll-mt-[calc(var(--header-h)+5.5rem)]")}>
              <h3 id="step-confirm" tabIndex={-1} className="font-heading text-[18px] font-medium tracking-heading text-foreground outline-none">
                {t.bookingForm.finalConfirmation}
              </h3>
              <p className="mt-1.5 text-[13px] leading-5 text-foreground-soft">{t.bookingForm.finalCheck}</p>

              <div className="mt-4 grid grid-cols-1 gap-3 rounded-xl bg-surface-muted/60 p-3.5 ring-1 ring-border">
                <div className="flex items-start justify-between gap-3 text-[13px]">
                  <span className="flex items-center gap-1.5 text-foreground-faint"><MapPin className="h-3.5 w-3.5" />{t.bookingForm.pickupShort}</span>
                  <span className="text-end font-medium text-foreground"><span className="tnum">{formatDateDisplay(startDate)} · {startTime}</span><br /><span className="text-[12px] text-foreground-soft">{pickup}</span></span>
                </div>
                <div className="flex items-start justify-between gap-3 border-t border-border pt-3 text-[13px]">
                  <span className="flex items-center gap-1.5 text-foreground-faint"><MapPin className="h-3.5 w-3.5" />{t.bookingForm.returnShort}</span>
                  <span className="text-end font-medium text-foreground"><span className="tnum">{formatDateDisplay(endDate)} · {endTime}</span><br /><span className="text-[12px] text-foreground-soft">{dropoff}</span></span>
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-border pt-3 text-[13px]">
                  <span className="flex items-center gap-1.5 text-foreground-faint"><Car className="h-3.5 w-3.5" />{t.booking.vehicle}</span>
                  <span className="text-end font-medium text-foreground">{vehicle.brand} {vehicle.model} · {labels.category(vehicle.category.name)}</span>
                </div>
                {secondDriverEnabled && (
                  <div className="flex items-center justify-between gap-3 border-t border-border pt-3 text-[13px]">
                    <span className="flex items-center gap-1.5 text-foreground-faint"><Car className="h-3.5 w-3.5" />{t.bookingForm.secondDriverSummaryLabel}</span>
                    <span className="text-end font-medium text-foreground">{secondDriverSummaryName}</span>
                  </div>
                )}
                <div className="flex items-center justify-between gap-3 border-t border-border pt-3 text-[13px]">
                  <span className="flex items-center gap-1.5 text-foreground-faint"><Clock className="h-3.5 w-3.5" />{t.booking.duration}</span>
                  <span className="font-medium text-foreground tnum">{price ? `${price.days} ${price.days > 1 ? t.booking.days : t.booking.day}` : "—"}</span>
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-border pt-3 text-[13px]">
                  <span className="text-foreground-faint">{t.bookingForm.dailyRateHT}</span>
                  <span className="font-medium text-foreground tnum">{price ? formatMAD(price.dailyPriceHT, locale) : "—"}</span>
                </div>
                <div className="flex items-center justify-between gap-3 text-[13px]">
                  <span className="text-foreground-faint">{t.booking.tva} 20%</span>
                  <span className="font-medium text-foreground-soft tnum">{price ? formatMAD(price.tvaAmount, locale) : "—"}</span>
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-border pt-3">
                  <span className="text-[13px] font-medium uppercase tracking-[0.06em] text-foreground">{t.bookingForm.totalPayOnPickup || t.booking.totalTTC}</span>
                  <span className="font-sans text-[20px] font-medium tracking-[-0.02em] text-ink tnum">{price ? formatMAD(price.totalTTC, locale) : "—"}</span>
                </div>
                <div className="rounded-lg bg-white px-3 py-2">
                  <p className="text-xs leading-5 text-foreground-soft">
                    {fill(t.bookingForm.depositDetailed || "Caution {price}, à régler à la prise en charge et remboursée au retour du véhicule", { price: price ? formatMAD(price.depositAmount, locale) : "600 MAD" })}
                  </p>
                </div>
              </div>

              <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-stretch">
                <Button type="button" variant="secondary" onClick={() => goTo(1)} className="min-h-[44px] flex-1 sm:flex-none">
                  <ArrowLeft className="rtl-flip h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
                  {t.booking.wizard.back}
                </Button>
                <Button type="submit" variant="primary" disabled={submitting || available === false} aria-busy={submitting || checking} className="min-h-[44px] flex-1">
                  {submitting ? (<><Loader2 className="h-5 w-5 animate-spin" /> {t.booking.sending}</>) : available === false ? (t.booking.unavailable) : (t.booking.confirm)}
                </Button>
              </div>

              {available === false && <p className="mt-3 text-center text-[13px] text-foreground-soft">{t.booking.unavailableMsg}</p>}
              <p className="mt-3.5 text-center text-xs leading-4 text-foreground-faint">{t.bookingForm.noOnlinePayment || t.bookingForm.securePayment}</p>
            </section>
          </div>
        )}

        {error && (
          <div role="alert" className="flex items-start gap-3 rounded-xl border border-danger-border bg-danger-bg p-3.5 text-[13.5px] font-medium text-danger">
            <TriangleAlert className="mt-0.5 h-4.5 w-4.5 shrink-0" />{error}
          </div>
        )}

        {/* Navigation assistant — sauf dernière étape où les boutons sont dans la carte */}
        {step < lastStep && (
          <nav aria-label={t.bookingForm.formNav} className="flex items-stretch gap-2.5">
            {step > 0 && (
              <Button type="button" variant="secondary" onClick={() => goTo(step - 1)} className="min-h-[44px] shrink-0">
                <ArrowLeft className="rtl-flip h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
                {t.booking.wizard.back}
              </Button>
            )}
            <Button type="button" variant="primary" onClick={goNext} className="min-h-[44px] flex-1">
              {t.booking.wizard.next}
              <ArrowRight className="rtl-flip h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
            </Button>
          </nav>
        )}
        {step === lastStep && step !== 2 && (
          <nav aria-label={t.bookingForm.formNav} className="flex items-stretch gap-2.5">
            <Button type="button" variant="secondary" onClick={() => goTo(step - 1)} className="min-h-[44px] shrink-0">
              <ArrowLeft className="rtl-flip h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
              {t.booking.wizard.back}
            </Button>
          </nav>
        )}
      </div>

      {/* Rail latéral desktop — mini-résumé sticky */}
      <aside className="hidden lg:block">
        <div className="sticky top-[calc(var(--header-h)+1.5rem)] space-y-4">
          <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-soft">
            <div className="border-b border-border bg-surface-muted px-5 py-3">
              <p className="font-sans text-[12px] font-medium uppercase tracking-[0.12em] text-foreground">Résumé</p>
            </div>
            {price ? (
              <div className="px-5 py-4">
                <dl className="space-y-2.5 text-[13px]">
                  <div className="flex items-baseline justify-between gap-3">
                    <dt className="text-foreground-soft">{t.booking.vehicle} · {price.days} {price.days > 1 ? t.booking.days : t.booking.day}</dt>
                    <dd className="font-medium text-foreground tnum">{formatMAD(price.subtotalHT, locale)}</dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-3">
                    <dt className="text-[12px] text-foreground-faint">{t.bookingForm.dailyRateHT}</dt>
                    <dd className="text-[12px] font-medium text-foreground-soft tnum">{formatMAD(price.dailyPriceHT, locale)} {t.common.jul}</dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-3">
                    <dt className="text-foreground-faint">{t.booking.tva} 20%</dt>
                    <dd className="font-medium text-foreground-soft tnum">{formatMAD(price.tvaAmount, locale)}</dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-3 border-t border-border pt-3">
                    <dt className="text-[13px] font-medium uppercase tracking-[0.06em] text-foreground">{t.bookingForm.totalPayOnPickup || t.booking.totalTTC}</dt>
                    <dd className="font-sans text-[20px] font-medium tracking-[-0.02em] text-ink tnum">{formatMAD(price.totalTTC, locale)}</dd>
                  </div>
                  <div className="rounded-lg bg-surface-muted px-3 py-2">
                    <p className="text-xs leading-5 text-foreground-soft">
                      {fill(t.bookingForm.depositDetailed || "Caution {price}, à régler à la prise en charge et remboursée au retour du véhicule", { price: formatMAD(price.depositAmount, locale) })}
                    </p>
                  </div>
                </dl>
                <div className="mt-3.5 rounded-xl bg-surface-muted p-3.5">
                  <p className="text-xs font-medium uppercase tracking-[0.1em] text-foreground-faint">{t.bookingForm.finalSummary}</p>
                  <div className="mt-2 space-y-1.5 text-[12px] leading-5 text-foreground-soft">
                    <p><span className="font-medium text-foreground">{t.bookingForm.pickupLabel}</span> <span className="tnum">{formatDateDisplay(startDate)} · {startTime}</span> — {pickup}</p>
                    <p><span className="font-medium text-foreground">{t.bookingForm.returnLabel}</span> <span className="tnum">{formatDateDisplay(endDate)} · {endTime}</span> — {dropoff}</p>
                    <p><span className="font-medium text-foreground">{t.bookingForm.vehicleLabel}</span> {vehicle.brand} {vehicle.model} · {price.days} {t.booking.days}</p>
                    {secondDriverEnabled && <p><span className="font-medium text-foreground">{t.bookingForm.secondDriverSummaryLabel}</span> {secondDriverSummaryName}</p>}
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-3 px-5 py-5" aria-hidden="true">
                {[75, 60, 50, 70].map((w, i) => (<div key={i} className="skeleton h-3.5 rounded-md" style={{ width: `${w}%` }} />))}
                <div className="skeleton mt-4 h-8 w-2/3 rounded-md" />
              </div>
            )}
          </div>
          {checking ? (<span className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground-faint"><span className="h-3 w-3 animate-spin rounded-full border-[1.5px] border-ink/50 border-t-transparent" aria-hidden="true" />{t.booking.checkAvail}</span>) : available === false ? (<Badge tone="danger" dot>{t.booking.unavailable}</Badge>) : null}
        </div>
      </aside>
    </form>
  );
}
