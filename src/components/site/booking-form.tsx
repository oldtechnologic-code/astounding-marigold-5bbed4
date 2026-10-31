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
import { Suspense, useState, useEffect, useMemo, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight,
  MapPin,
  Loader2,
  TriangleAlert,
  Clock,
  AlertCircle,
  Car,
} from "lucide-react";
import { cn, vehicleSlug } from "@/lib/utils";
import { formatMAD } from "@/lib/format";
import {
  addCalendarDays,
  defaultPickupSlot,
  isoToMoroccoDateTime,
  moroccoDate,
  moroccoDateTimeToISO,
} from "@/lib/morocco-time";
import { locationAt, DEFAULT_PICKUP_INDEX, DEFAULT_DROPOFF_INDEX } from "@/lib/content";
import { computeBookingPrice } from "@/lib/booking-pricing";
import { useI18n } from "@/components/site/i18n-provider";
import type { PublicVehicle, PricingResult } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Select, FieldLabel } from "@/components/ui/input";
import { DateField, TimeField } from "@/components/ui/date-time-field";
import { Stepper } from "@/components/ui/stepper";
import { BackButton } from "@/components/site/back-button";
import { BookingStepUrlSync, useStepUrlNavigation } from "@/components/site/use-step-url";
import { BrandEmblem } from "@/components/site/brand-emblem";
import { formatVehicleDisplayName } from "@/components/site/fleet-vehicle-card";
import { specLabels } from "@/components/site/vehicle-card";
import Image from "next/image";
import { primaryPhoto } from "@/lib/vehicle-photos";
import { apiErrorMessage } from "@/lib/api-error";
import { isVehicleBookable } from "@/lib/vehicle-status";
import { fill } from "@/lib/messages";
import { WhatsAppGlyph } from "@/components/site/whatsapp-glyph";
import { configuredWhatsAppDigits } from "@/lib/contact-links";
import "@/app/booking-2026.css";

const buildISO = moroccoDateTimeToISO;
const addDays = addCalendarDays;

function formatDateDisplay(dateStr: string): string {
  if (!dateStr) return "—";
  const [y, m, d] = dateStr.split("-");
  return `${d}/${m}/${y}`;
}

/**
 * Carte véhicule compacte de la page de réservation :
 * - Nom du véhicule jamais tronqué (retour sur 2 lignes autorisé)
 * - « Tarif journalier TTC » sur une seule ligne (« 300 MAD / jour TTC »)
 * - Lien pilule compact « Changer de véhicule » placé sous les informations
 */
function CompactVehicleCard({
  vehicle,
  dailyRate,
}: {
  vehicle: PublicVehicle;
  dailyRate: number;
}) {
  const { t, locale } = useI18n();
  const labels = specLabels(locale);
  const displayName = formatVehicleDisplayName(vehicle.brand, vehicle.model);
  const photo = primaryPhoto(vehicle);

  return (
    <div className="flex items-start gap-3.5 rounded-2xl border border-border bg-surface p-3.5 shadow-soft sm:items-center sm:p-4">
      <div className="relative aspect-[3/2] w-24 shrink-0 overflow-hidden rounded-xl bg-[#0e0f12] sm:w-28">
        {photo ? (
          <Image
            src={photo.url}
            alt=""
            fill
            sizes="(max-width: 639px) 96px, 112px"
            quality={72}
            className="object-cover"
          />
        ) : (
          <span className="absolute inset-0 grid place-items-center text-center font-heading text-[11px] leading-tight text-[rgb(242_242_240_/_62%)]">
            {vehicle.brand} {vehicle.model}
          </span>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="flex items-start gap-2 font-heading text-[18px] font-medium leading-tight tracking-heading text-ink sm:text-[19px]">
          <BrandEmblem
            brand={vehicle.brand}
            className="mt-0.5 inline-flex shrink-0 text-[hsl(var(--grey-23))] [&_svg]:size-5"
          />
          <span className="min-w-0 line-clamp-2 break-words">{displayName}</span>
        </p>
        <p className="mt-0.5 text-xs text-foreground-faint">
          {labels.category(vehicle.category.name)} · {vehicle.year}
        </p>
        <p className="mt-1 whitespace-nowrap text-[13px] font-medium tabular-nums text-ink">
          <span className="sr-only">{t.bookingForm.dailyRateTTC} : </span>
          {formatMAD(dailyRate, locale)}{" "}
          <span className="font-normal text-foreground-faint">{t.common.perDay}</span>
        </p>
        <div className="mt-2">
          <Link
            href="/vehicules"
            className="inline-flex min-h-[44px] items-center rounded-full border border-border bg-surface-muted/60 px-3.5 py-1 text-xs font-medium text-foreground transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
          >
            {t.bookingForm.changeVehicle || "Changer de véhicule"}
          </Link>
        </div>
      </div>
    </div>
  );
}

function getDiscountMessage(
  price: { days: number; discountPercent: number } | null,
  t: any,
): string | null {
  if (!price) return null;
  if (price.discountPercent === 10) return t.bookingForm.discountApplied || "Remise de 10 % appliquée";
  const daysRemaining = 7 - price.days;
  if (daysRemaining < 1) return null;
  const template =
    daysRemaining === 1
      ? t.bookingForm.discountProgressSingular || "Plus que {n} jour pour profiter de -10 %"
      : t.bookingForm.discountProgressPlural || "Plus que {n} jours pour profiter de -10 %";
  return fill(template, { n: daysRemaining });
}

export function BookingForm({
  vehicle,
  preset,
  whatsappNumber,
}: {
  vehicle: PublicVehicle;
  preset?: { start?: string; end?: string; pickup?: string; dropoff?: string };
  /** Numéro publié par l'agence : sert au repli WhatsApp, jamais inventé. */
  whatsappNumber?: string | null;
}) {
  const { t, locale } = useI18n();
  const labels = specLabels(locale);
  const router = useRouter();
  const locations = t.booking.pickupLocations;
  const displayName = formatVehicleDisplayName(vehicle.brand, vehicle.model);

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
      ...CUSTOMER_FIELDS.map((field) => [field, false] as const),
      ...SECOND_DRIVER_FIELDS.map((field) => [`secondDriver.${field}`, false] as const),
    ]),
  );

  const [apiFieldErrors, setApiFieldErrors] = useState<Record<string, string>>({});
  const customerValues = useMemo<CustomerValues>(
    () => ({
      firstName,
      lastName,
      nationality,
      city,
      phone,
      email,
      address,
      cin,
      passportNumber: passport,
      licenseNumber: license,
      licenseCountry,
      message,
    }),
    [firstName, lastName, nationality, city, phone, email, address, cin, passport, license, licenseCountry, message],
  );

  const customerErrorMessage = useCallback(
    (field: string, code: string) => {
      const customerLabels: Record<string, string> = {
        firstName: t.booking.firstName,
        lastName: t.booking.lastName,
        nationality: t.booking.nationality,
        city: t.booking.city,
        phone: t.booking.phone,
        email: t.bookingForm.email,
        address: t.booking.address,
        cin: t.booking.cin,
        passportNumber: t.booking.passport,
        licenseNumber: t.booking.license,
        licenseCountry: t.booking.licenseCountry,
        message: t.bookingForm.message,
      };
      return (t.bookingForm.customerErrors[code] || t.bookingForm.customerErrors.invalid).replace(
        "{field}",
        (customerLabels[field] || field).replace(/\s*\*/g, ""),
      );
    },
    [t],
  );

  const secondDriverErrorMessage = useCallback(
    (field: SecondDriverField, code: string) => {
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
    },
    [t],
  );

  const changeCustomer = (field: CustomerField, value: string) => {
    const setters = {
      firstName: setFirstName,
      lastName: setLastName,
      nationality: setNationality,
      city: setCity,
      phone: setPhone,
      email: setEmail,
      address: setAddress,
      cin: setCin,
      passportNumber: setPassport,
      licenseNumber: setLicense,
      licenseCountry: setLicenseCountry,
      message: setMessage,
    };
    setters[field](value);
    setApiFieldErrors((previous) => {
      const next = { ...previous };
      delete next[field];
      if (field === "nationality") {
        delete next.cin;
        delete next.passportNumber;
      }
      return next;
    });
  };

  const changeSecondDriver = (field: SecondDriverField, value: string) => {
    setSecondDriverValues((previous) => ({ ...previous, [field]: value }));
    const key = `secondDriver.${field}`;
    setApiFieldErrors((previous) => {
      const next = { ...previous };
      delete next[key];
      return next;
    });
  };

  const toggleSecondDriver = (enabled: boolean) => {
    setSecondDriverEnabled(enabled);
    if (!enabled) {
      setTouched((previous) => ({
        ...previous,
        ...Object.fromEntries(SECOND_DRIVER_FIELDS.map((field) => [`secondDriver.${field}`, false])),
      }));
      setApiFieldErrors((previous) => {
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
  const prevStepRef = useRef(0);
  /**
   * Horodatage de la dernière activation du bouton principal, et garde
   * anti-double activation. Le bouton principal garde le MÊME nœud DOM
   * quand on passe de l'étape 2 à l'étape 3 : il ne devient « Confirmer »
   * (`type="submit"`) qu'après le rendu suivant (~130 à 650 ms, le temps
   * que `router.push` commite l'URL). Un second appui dans cette fenêtre
   * (double tap mobile, délai de tap de 300 ms) soumettait donc la fiche
   * « Vos coordonnées » à peine affichée : `handleSubmit` marquait alors
   * tous les champs comme touchés et toutes les erreurs apparaissaient
   * dès l'arrivée sur l'étape, avant toute saisie.
   */
  const lastCtaAtRef = useRef(0);
  const CTA_SETTLE_MS = 500;

  const focusAndScrollCurrentStep = useCallback((targetStep: number) => {
    requestAnimationFrame(() => {
      const el = document.getElementById(`step-${targetStep}`);
      const reduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (el) {
        el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
        const title = el.querySelector<HTMLElement>("h2, h3");
        title?.focus({ preventScroll: true });
      }
    });
  }, []);

  const { handleUrlStep, navigateStep } = useStepUrlNavigation({
    step,
    setStep,
    totalSteps: WIZARD_STEPS.length,
    onStepSynced: (nextStep, isInitial) => {
      setMaxVisited((m) => Math.max(m, nextStep));
      if (!isInitial) {
        setStepDir(nextStep < prevStepRef.current ? "back" : "forward");
        setError(null);
      }
    },
  });

  useEffect(() => {
    if (prevStepRef.current !== step) {
      setMaxVisited((m) => Math.max(m, step));
      focusAndScrollCurrentStep(step);
      prevStepRef.current = step;
    }
  }, [step, focusAndScrollCurrentStep]);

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

  const datesValid = useMemo(
    () => endDate > startDate || (endDate === startDate && endTime > startTime),
    [startDate, endDate, startTime, endTime],
  );

  // Devis immédiat canonique en attendant la réponse API (aucun clignotement dans la barre basse).
  const fallbackQuote = useMemo(() => {
    const msDiff = new Date(endISO).getTime() - new Date(startISO).getTime();
    const days = Number.isFinite(msDiff) && msDiff > 0 ? Math.max(1, Math.ceil(msDiff / 86_400_000)) : 2;
    return computeBookingPrice(vehicle.category.basePriceDay, days);
  }, [endISO, startISO, vehicle.category.basePriceDay]);

  const effectiveDailyRate = price?.dailyRate ?? fallbackQuote.dailyRate;
  const effectiveTotal = price?.total ?? fallbackQuote.total;
  const effectiveDays = price?.days ?? fallbackQuote.days;
  const effectiveDiscountPercent = price?.discountPercent ?? fallbackQuote.discountPercent;
  const effectiveDiscountAmount = price?.discountAmount ?? fallbackQuote.discountAmount;
  const effectiveDepositAmount = price?.depositAmount ?? 600;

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
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const field = String(issue.path[0]);
        if (!e[field]) e[field] = customerErrorMessage(field, issue.message);
      }
    }
    if (secondDriverEnabled) {
      const parsedSecondDriver = secondDriverSchema.safeParse(secondDriverValues);
      if (!parsedSecondDriver.success) {
        for (const issue of parsedSecondDriver.error.issues) {
          const field = String(issue.path[0]) as SecondDriverField;
          if (SECOND_DRIVER_FIELDS.includes(field)) {
            const key = `secondDriver.${field}`;
            if (!e[key]) e[key] = secondDriverErrorMessage(field, issue.message);
          }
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
  }, [
    pickup,
    dropoff,
    startDate,
    endDate,
    startTime,
    endTime,
    customerValues,
    customerErrorMessage,
    secondDriverEnabled,
    secondDriverValues,
    secondDriverErrorMessage,
    apiFieldErrors,
    t,
  ]);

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
        const res = await fetch(
          `/api/public/availability?vehicleId=${vehicle.id}&startDate=${encodeURIComponent(startISO)}&endDate=${encodeURIComponent(endISO)}`,
          { cache: "no-store" },
        );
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
        if (!cancelled) {
          setAvailable(null);
          setPrice(null);
        }
      } finally {
        if (!cancelled) setChecking(false);
      }
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [vehicle, startISO, endISO]);

  const infoFields = [
    ...CUSTOMER_FIELDS.filter((field) => field !== "message"),
    ...(secondDriverEnabled ? SECOND_DRIVER_FIELDS.map((field) => `secondDriver.${field}`) : []),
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
      setMaxVisited((m) => Math.max(m, index));
      setError(null);
      const changed = navigateStep(index);
      if (!changed) focusAndScrollCurrentStep(index);
    },
    [focusAndScrollCurrentStep, navigateStep, step],
  );

  const handleLeaveOrPrevStep = useCallback(() => {
    if (step > 0) {
      goTo(step - 1);
      return;
    }
    const fallbackHref = `/vehicules/${vehicleSlug(vehicle)}`;
    if (typeof window !== "undefined") {
      const sameOriginReferrer =
        Boolean(document.referrer) && document.referrer.startsWith(window.location.origin);
      if (sameOriginReferrer && window.history.length > 1) {
        router.back();
        return;
      }
    }
    router.push(fallbackHref);
  }, [goTo, router, step, vehicle]);

  const stepClass = (extra: string) =>
    cn("arc-step-enter arc-scroll-anchor", stepDir === "back" && "arc-step-enter--back", extra);

  const focusAndScrollField = (field: string) => {
    const wrapper = document.getElementById(`field-${field}`);
    wrapper?.querySelector<HTMLElement>("input,select,textarea")?.focus({ preventScroll: true });
    wrapper?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      block: "center",
    });
  };

  const goNext = () => {
    const now = Date.now();
    if (now - lastCtaAtRef.current < CTA_SETTLE_MS) return;
    lastCtaAtRef.current = now;
    const fields = STEP_FIELDS[step] ?? [];
    setTouched((prev) => {
      const next = { ...prev };
      for (const f of fields) next[f] = true;
      return next;
    });
    const firstInvalid = fields.find((field) => fieldErrors[field]);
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
    // Même garde : une activation survenue pendant la transition d'étape
    // n'est pas une confirmation de la part du visiteur.
    if (Date.now() - lastCtaAtRef.current < CTA_SETTLE_MS) return;
    lastCtaAtRef.current = Date.now();
    if (step < WIZARD_STEPS.length - 1) {
      goNext();
      return;
    }
    setError(null);
    setTouched(Object.fromEntries(STEP_FIELDS.flat().map((field) => [field, true])));

    if (Object.keys(fieldErrors).length > 0) {
      const firstKey = STEP_FIELDS.flat().find((field) => fieldErrors[field]) || Object.keys(fieldErrors)[0];
      const owner = STEP_FIELDS.findIndex((fields) => fields.includes(firstKey));
      if (owner >= 0 && owner !== step) goTo(owner);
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
          options: [],
          message,
          secondDriver: secondDriverEnabled
            ? {
                firstName: secondDriverValues.firstName.trim(),
                lastName: secondDriverValues.lastName.trim(),
                idNumber: secondDriverValues.idNumber.trim(),
                licenseNumber: secondDriverValues.licenseNumber.trim(),
                phone: secondDriverValues.phone.trim(),
              }
            : null,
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
            ? issues.find((value) => typeof value === "string")
            : typeof issues === "string"
              ? issues
              : undefined;
          if (typeof issue === "string") mapped[field] = issue;
        };
        const hasFieldErrors =
          data.fieldErrors && typeof data.fieldErrors === "object" && Object.keys(data.fieldErrors).length > 0;
        const returnedErrors = hasFieldErrors ? data.fieldErrors : data.details ?? data.fieldErrors;
        if (returnedErrors && typeof returnedErrors === "object") {
          for (const [field, issues] of Object.entries(returnedErrors)) {
            if (field === "secondDriver" && issues && typeof issues === "object" && !Array.isArray(issues)) {
              for (const [name, nestedIssues] of Object.entries(issues)) {
                addMappedError(`secondDriver.${name}`, nestedIssues);
              }
            } else {
              addMappedError(field, issues);
            }
          }
        }
        if (Object.keys(mapped).length) {
          setApiFieldErrors(mapped);
          setTouched((previous) => ({
            ...previous,
            ...Object.fromEntries(Object.keys(mapped).map((field) => [field, true])),
          }));
          goTo(2);
          const first = STEP_FIELDS[2].find((field) => mapped[field]);
          if (first) setTimeout(() => focusAndScrollField(first), 0);
        } else {
          setError(apiErrorMessage(t, locale, res.status, data, t.errors.generic));
        }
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

  const secondDriverSummaryName =
    [secondDriverValues.firstName.trim(), secondDriverValues.lastName.trim()].filter(Boolean).join(" ") || "—";
  const today = moroccoDate();
  const lastStep = WIZARD_STEPS.length - 1;
  const isLastStep = step === lastStep;
  const discountMessage = getDiscountMessage(
    { days: effectiveDays, discountPercent: effectiveDiscountPercent },
    t,
  );

  const waDigits = configuredWhatsAppDigits(
    process.env.NEXT_PUBLIC_WHATSAPP?.trim() ||
      whatsappNumber?.trim() ||
      process.env.NEXT_PUBLIC_CONTACT_PHONE?.trim() ||
      "",
  );
  const waHref = waDigits
    ? `https://wa.me/${waDigits}?text=${encodeURIComponent(
        fill(t.carOfMonth.whatsappMsg, { car: displayName }),
      )}`
    : null;

  const stepStepTitles = [t.bookingForm.stepLocations, t.bookingForm.stepDates, t.booking.yourInfo];
  const backAriaLabel =
    step > 0
      ? fill(t.booking.onboarding.backToStep, { step, title: stepStepTitles[step - 1] })
      : `${t.common.back} — ${displayName}`;

  return (
    <form noValidate onSubmit={handleSubmit} data-arc-console="" className="bk bk--form">
      <Suspense fallback={null}>
        <BookingStepUrlSync totalSteps={WIZARD_STEPS.length} onUrlStep={handleUrlStep} />
      </Suspense>

      <div className="bk__inner">
        {/* Barre d'étapes : trois numéros, un filet de progression. */}
        <nav className="bk-steps" aria-label={t.booking.wizard.step}>
          {WIZARD_STEPS.map((wizardStep, index) => (
            <button
              key={wizardStep.label}
              type="button"
              className="bk-step"
              data-state={index === step ? "current" : index < step ? "done" : "todo"}
              onClick={() => goTo(index)}
              disabled={index > maxVisited || submitting}
              aria-current={index === step ? "step" : undefined}
            >
              <span className="bk-step__num" aria-hidden="true">
                {String(index + 1).padStart(2, "0")}
              </span>
              <span className="bk-step__label">{wizardStep.label}</span>
            </button>
          ))}
        </nav>
        <p className="sr-only" aria-live="polite">
          {`${t.booking.wizard.step} ${step + 1} ${t.booking.wizard.of} ${WIZARD_STEPS.length} — ${WIZARD_STEPS[step].label}`}
        </p>

        <div className="bk__grid">
          <div className="bk__main space-y-4">
        {/* Carte véhicule compacte : nom non tronqué + tarif journalier TTC sur une ligne + « Changer de véhicule » dessous */}
        <CompactVehicleCard vehicle={vehicle} dailyRate={effectiveDailyRate} />

        {/* ——— ÉTAPE 1 : Lieux ——— */}
        {step === 0 && (
          <section
            id="step-0"
            aria-labelledby="step-lieux"
            className={stepClass("arc-step-panel rounded-2xl border border-border bg-surface p-4 sm:p-5 lg:p-6")}
          >
            <h2
              id="step-lieux"
              tabIndex={-1}
              className="mb-4 font-heading text-[17px] font-medium tracking-heading text-foreground outline-none lg:text-[18px]"
            >
              {t.bookingForm.stepLocations}
            </h2>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-5">
              <div id="field-pickup" className="arc-scroll-anchor space-y-1.5">
                <FieldLabel className="mb-0 text-xs font-medium uppercase tracking-[0.14em] text-foreground">
                  <RedAsterisks text={t.bookingForm.pickupRequired} />
                </FieldLabel>
                <div className="relative group">
                  <MapPin
                    className="pointer-events-none absolute start-3.5 top-1/2 z-10 h-[18px] w-[18px] -translate-y-1/2 text-ink"
                    strokeWidth={2.2}
                    aria-hidden="true"
                  />
                  <Select
                    value={pickup}
                    onChange={(e) => {
                      setPickup(e.target.value);
                      setTouched((p) => ({ ...p, pickup: true }));
                    }}
                    onBlur={() => setTouched((p) => ({ ...p, pickup: true }))}
                    aria-label={t.booking.pickup}
                    aria-invalid={!!fieldErrors.pickup && touched.pickup}
                    selectClassName={cn(
                      "h-11 rounded-xl bg-surface py-2 ps-11 pe-10 text-[16px] lg:ps-12 lg:pe-11 font-medium shadow-[inset_0_1px_0_hsl(var(--neutral-0)/0.02)] focus:border-ink/50 focus:ring-[3px] focus:ring-ink/10",
                      fieldErrors.pickup && touched.pickup ? "border-danger" : "border-border",
                    )}
                  >
                    {locations.map((l) => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                  </Select>
                </div>
                {fieldErrors.pickup && touched.pickup && (
                  <p className="flex items-center gap-1.5 text-[12px] font-medium text-danger">
                    <AlertCircle className="h-3.5 w-3.5" />
                    {fieldErrors.pickup}
                  </p>
                )}
              </div>

              <div id="field-dropoff" className="arc-scroll-anchor space-y-1.5">
                <FieldLabel className="mb-0 text-xs font-medium uppercase tracking-[0.14em] text-foreground">
                  <RedAsterisks text={t.bookingForm.dropoffRequired} />
                </FieldLabel>
                <div className="relative group">
                  <MapPin
                    className="pointer-events-none absolute start-3.5 top-1/2 z-10 h-[18px] w-[18px] -translate-y-1/2 text-ink"
                    strokeWidth={2.2}
                    aria-hidden="true"
                  />
                  <Select
                    value={dropoff}
                    onChange={(e) => {
                      setDropoff(e.target.value);
                      setTouched((p) => ({ ...p, dropoff: true }));
                    }}
                    onBlur={() => setTouched((p) => ({ ...p, dropoff: true }))}
                    aria-label={t.booking.dropoff}
                    aria-invalid={!!fieldErrors.dropoff && touched.dropoff}
                    selectClassName={cn(
                      "h-11 rounded-xl bg-surface py-2 ps-11 pe-10 text-[16px] lg:ps-12 lg:pe-11 font-medium shadow-[inset_0_1px_0_hsl(var(--neutral-0)/0.02)] focus:border-ink/50 focus:ring-[3px] focus:ring-ink/10",
                      fieldErrors.dropoff && touched.dropoff ? "border-danger" : "border-border",
                    )}
                  >
                    {locations.map((l) => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                  </Select>
                </div>
                {fieldErrors.dropoff && touched.dropoff && (
                  <p className="flex items-center gap-1.5 text-[12px] font-medium text-danger">
                    <AlertCircle className="h-3.5 w-3.5" />
                    {fieldErrors.dropoff}
                  </p>
                )}
              </div>
            </div>
          </section>
        )}

        {/* ——— ÉTAPE 2 : Dates & horaires ——— */}
        {step === 1 && (
          <section
            id="step-1"
            aria-labelledby="step-dates"
            className={stepClass(
              "arc-step-panel flex flex-col rounded-2xl border border-border bg-surface px-4 pt-0 pb-4 sm:px-5 sm:pb-5 lg:px-6 lg:pb-6",
            )}
          >
            <BackButton
              variant="top"
              theme="light"
              onClick={() => goTo(0)}
              stepName={WIZARD_STEPS[0].label}
              ariaLabel={backAriaLabel}
            />

            <div className="mb-4 flex items-center justify-between gap-2">
              <h2
                id="step-dates"
                tabIndex={-1}
                className="font-heading text-[17px] font-medium tracking-heading text-foreground outline-none lg:text-[18px]"
              >
                {t.bookingForm.stepDates}
              </h2>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-fill/25 bg-brand-soft px-2.5 py-0.5 text-xs font-medium text-brand-deep">
                <span className="h-1.5 w-1.5 rounded-full bg-brand-fill" />
                {t.bookingForm.liveAvailability}
              </span>
            </div>

            {discountMessage && (
              <p
                className={cn(
                  "mb-3 rounded-xl border px-3.5 py-2.5 text-[12.5px] font-medium",
                  effectiveDiscountPercent === 10
                    ? "border-ok-border bg-ok-bg text-ok"
                    : "border-border bg-surface-muted text-foreground-soft",
                )}
              >
                {discountMessage}
                {effectiveDiscountPercent === 10 && (
                  <span>
                    {" · "}
                    {t.bookingForm.savingsLabel || "Économie"} {formatMAD(effectiveDiscountAmount, locale)}
                  </span>
                )}
              </p>
            )}

            <div className="space-y-4 xl:grid xl:grid-cols-2 xl:gap-5 xl:space-y-0">
              <div className="rounded-xl border border-border/70 bg-surface-muted/20 p-3.5 transition-colors duration-200 focus-within:border-ink/40 sm:p-4 lg:p-5">
                <div className="mb-2.5 flex items-center gap-2">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-ink/10 text-xs font-medium text-ink ring-1 ring-ink/20">
                    1
                  </span>
                  <p className="text-xs font-medium uppercase tracking-[0.12em] text-foreground">
                    {t.booking.depart}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:gap-5">
                  <div id="field-startDate" className="arc-scroll-anchor min-w-0 space-y-1.5">
                    <FieldLabel className="mb-0 text-xs font-medium text-foreground-soft">
                      {t.bookingForm.startDateShort}
                    </FieldLabel>
                    <DateField
                      value={startDate}
                      min={today}
                      onChange={(v) => {
                        setStartDate(v);
                        setTouched((p) => ({ ...p, startDate: true }));
                      }}
                      onBlur={() => setTouched((p) => ({ ...p, startDate: true }))}
                      aria-label={t.booking.startDate}
                      aria-invalid={!!fieldErrors.startDate && touched.startDate}
                      className={fieldErrors.startDate && touched.startDate ? "border-danger" : undefined}
                    />
                    {fieldErrors.startDate && touched.startDate && (
                      <p className="flex items-center gap-1.5 text-[12px] font-medium text-danger">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                        {fieldErrors.startDate}
                      </p>
                    )}
                  </div>
                  <div id="field-startTime" className="arc-scroll-anchor min-w-0 space-y-1.5">
                    <FieldLabel className="mb-0 text-xs font-medium text-foreground-soft">
                      {t.bookingForm.startTimeShort}
                    </FieldLabel>
                    <TimeField
                      value={startTime}
                      step={900}
                      onChange={(v) => {
                        setStartTime(v);
                        setTouched((p) => ({ ...p, startTime: true }));
                      }}
                      onBlur={() => setTouched((p) => ({ ...p, startTime: true }))}
                      aria-label={t.booking.startTime}
                      aria-invalid={!!fieldErrors.startTime && touched.startTime}
                      className={fieldErrors.startTime && touched.startTime ? "border-danger" : undefined}
                    />
                    {fieldErrors.startTime && touched.startTime && (
                      <p className="flex items-center gap-1.5 text-[12px] font-medium text-danger">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                        {fieldErrors.startTime}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-border/70 bg-surface-muted/20 p-3.5 transition-colors duration-200 focus-within:border-brand-fill/50 sm:p-4 lg:p-5">
                <div className="mb-2.5 flex items-center gap-2">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-soft text-xs font-medium text-brand-deep ring-1 ring-brand-fill/25">
                    2
                  </span>
                  <p className="text-xs font-medium uppercase tracking-[0.12em] text-foreground">
                    {t.booking.retour}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:gap-5">
                  <div id="field-endDate" className="arc-scroll-anchor min-w-0 space-y-1.5">
                    <FieldLabel className="mb-0 text-xs font-medium text-foreground-soft">
                      {t.bookingForm.endDateShort}
                    </FieldLabel>
                    <DateField
                      value={endDate}
                      min={startDate}
                      onChange={(v) => {
                        setEndDate(v);
                        setTouched((p) => ({ ...p, endDate: true }));
                      }}
                      onBlur={() => setTouched((p) => ({ ...p, endDate: true }))}
                      aria-label={t.booking.endDate}
                      aria-invalid={!!fieldErrors.endDate && touched.endDate}
                      className={fieldErrors.endDate && touched.endDate ? "border-danger" : undefined}
                    />
                    {fieldErrors.endDate && touched.endDate && (
                      <p className="flex items-center gap-1.5 text-[12px] font-medium text-danger">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                        {fieldErrors.endDate}
                      </p>
                    )}
                  </div>
                  <div id="field-endTime" className="arc-scroll-anchor min-w-0 space-y-1.5">
                    <FieldLabel className="mb-0 text-xs font-medium text-foreground-soft">
                      {t.bookingForm.endTimeShort}
                    </FieldLabel>
                    <TimeField
                      value={endTime}
                      step={900}
                      onChange={(v) => {
                        setEndTime(v);
                        setTouched((p) => ({ ...p, endTime: true }));
                      }}
                      onBlur={() => setTouched((p) => ({ ...p, endTime: true }))}
                      aria-label={t.booking.endTime}
                      aria-invalid={!!fieldErrors.endTime && touched.endTime}
                      className={fieldErrors.endTime && touched.endTime ? "border-danger" : undefined}
                    />
                    {fieldErrors.endTime && touched.endTime && (
                      <p className="flex items-center gap-1.5 text-[12px] font-medium text-danger">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                        {fieldErrors.endTime}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ——— ÉTAPE 3 : Vos informations + confirmation ——— */}
        {step === 2 && (
          <div className="space-y-6">
            <section
              id="step-2"
              aria-labelledby="step-infos"
              className={stepClass(
                "arc-step-panel flex flex-col rounded-2xl border border-border bg-surface px-4 pt-0 pb-4 sm:px-5 sm:pb-5 lg:px-6 lg:pb-6",
              )}
            >
              <BackButton
                variant="top"
                theme="light"
                onClick={() => goTo(1)}
                stepName={WIZARD_STEPS[1].label}
                ariaLabel={backAriaLabel}
              />

              <div className="mb-5 flex items-center justify-between gap-2">
                <h2
                  id="step-infos"
                  tabIndex={-1}
                  className="font-heading text-[17px] font-medium tracking-heading text-foreground outline-none lg:text-[18px]"
                >
                  {t.booking.yourInfo}
                </h2>
                <span className="text-xs font-medium text-foreground-faint">
                  <RedAsterisks text={t.bookingForm.requiredFields} />
                </span>
              </div>

              <BookingCustomerFields
                values={customerValues}
                errors={fieldErrors}
                touched={touched}
                onChange={changeCustomer}
                onBlur={(field) => setTouched((previous) => ({ ...previous, [field]: true }))}
                secondDriverValues={secondDriverValues}
                secondDriverEnabled={secondDriverEnabled}
                onSecondDriverToggle={toggleSecondDriver}
                onSecondDriverChange={changeSecondDriver}
                onSecondDriverBlur={(field) =>
                  setTouched((previous) => ({ ...previous, [`secondDriver.${field}`]: true }))
                }
              />
            </section>

            {/* Récapitulatif de parcours (chaque info tarifaire n'apparaît qu'une seule fois sur la page) */}
            <section
              aria-labelledby="step-confirm"
              className={stepClass("arc-step-panel rounded-2xl border border-border bg-surface p-4 sm:p-5 lg:p-6")}
            >
              <h2
                id="step-confirm"
                tabIndex={-1}
                className="font-heading text-[18px] font-medium tracking-heading text-foreground outline-none"
              >
                {t.bookingForm.finalConfirmation}
              </h2>
              <p className="mt-1.5 text-[13px] leading-5 text-foreground-soft">{t.bookingForm.finalCheck}</p>

              <div className="mt-4 grid grid-cols-1 gap-3 rounded-xl bg-surface-muted/60 p-3.5 ring-1 ring-border">
                <div className="flex items-start justify-between gap-3 text-[13px]">
                  <span className="flex items-center gap-1.5 text-foreground-faint">
                    <MapPin className="h-3.5 w-3.5" />
                    {t.bookingForm.pickupShort}
                  </span>
                  <span className="text-end font-medium text-foreground">
                    <span className="tnum">
                      {formatDateDisplay(startDate)} · {startTime}
                    </span>
                    <br />
                    <span className="text-[12px] text-foreground-soft">{pickup}</span>
                  </span>
                </div>
                <div className="flex items-start justify-between gap-3 border-t border-border pt-3 text-[13px]">
                  <span className="flex items-center gap-1.5 text-foreground-faint">
                    <MapPin className="h-3.5 w-3.5" />
                    {t.bookingForm.returnShort}
                  </span>
                  <span className="text-end font-medium text-foreground">
                    <span className="tnum">
                      {formatDateDisplay(endDate)} · {endTime}
                    </span>
                    <br />
                    <span className="text-[12px] text-foreground-soft">{dropoff}</span>
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-border pt-3 text-[13px]">
                  <span className="flex items-center gap-1.5 text-foreground-faint">
                    <Car className="h-3.5 w-3.5" />
                    {t.booking.vehicle}
                  </span>
                  <span className="text-end font-medium text-foreground">
                    {displayName} · {labels.category(vehicle.category.name)}
                  </span>
                </div>
                {secondDriverEnabled && (
                  <div className="flex items-center justify-between gap-3 border-t border-border pt-3 text-[13px]">
                    <span className="flex items-center gap-1.5 text-foreground-faint">
                      <Car className="h-3.5 w-3.5" />
                      {t.bookingForm.secondDriverSummaryLabel}
                    </span>
                    <span className="text-end font-medium text-foreground">{secondDriverSummaryName}</span>
                  </div>
                )}
                <div className="flex items-center justify-between gap-3 border-t border-border pt-3 text-[13px]">
                  <span className="flex items-center gap-1.5 text-foreground-faint">
                    <Clock className="h-3.5 w-3.5" />
                    {t.booking.duration}
                  </span>
                  <span className="font-medium text-foreground tnum">
                    {`${effectiveDays} ${effectiveDays > 1 ? t.booking.days : t.booking.day}`}
                  </span>
                </div>
                {effectiveDiscountPercent === 10 && (
                  <div className="flex items-center justify-between gap-3 border-t border-border pt-3 text-[13px]">
                    <span className="text-foreground-soft">
                      {t.bookingForm.discountLine || "Remise 10 % (dès 7 jours)"}
                    </span>
                    <span className="font-medium text-foreground tnum">
                      -{formatMAD(effectiveDiscountAmount, locale)}
                    </span>
                  </div>
                )}
                <div className="rounded-lg bg-surface px-3 py-2">
                  <p className="text-xs leading-5 text-foreground-soft">
                    {fill(
                      t.bookingForm.depositDetailed || "Caution indiquée : {price}",
                      { price: formatMAD(effectiveDepositAmount, locale) },
                    )}
                  </p>
                </div>
              </div>

              {available === false && (
                <p className="mt-3 text-center text-[13px] text-foreground-soft">{t.booking.unavailableMsg}</p>
              )}
            </section>
          </div>
        )}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-xl border border-danger-border bg-danger-bg p-3.5 text-[13.5px] font-medium text-danger"
            >
              <TriangleAlert className="mt-0.5 h-4.5 w-4.5 shrink-0" />
              {error}
            </div>
          )}
          </div>

          {/* Récapitulatif collant : ce qui a été choisi, ce que ça coûte. */}
          <aside className="bk-summary" aria-label={t.bookingForm.finalConfirmation}>
            <dl className="bk-summary__rows">
              <div className="bk-summary__row">
                <dt>{t.booking.pickup}</dt>
                <dd>
                  {formatDateDisplay(startDate)} · {startTime}
                  <br />
                  <span className="font-normal text-[hsl(var(--muted-ink))]">{pickup}</span>
                </dd>
              </div>
              <div className="bk-summary__row">
                <dt>{t.booking.dropoff}</dt>
                <dd>
                  {formatDateDisplay(endDate)} · {endTime}
                  <br />
                  <span className="font-normal text-[hsl(var(--muted-ink))]">{dropoff}</span>
                </dd>
              </div>
              <div className="bk-summary__row">
                <dt>{t.booking.duration}</dt>
                <dd>{`${effectiveDays} ${effectiveDays > 1 ? t.booking.days : t.booking.day}`}</dd>
              </div>
              {effectiveDiscountPercent === 10 ? (
                <div className="bk-summary__row">
                  <dt>{t.booking.discountLine}</dt>
                  <dd>-{formatMAD(effectiveDiscountAmount, locale)}</dd>
                </div>
              ) : null}
            </dl>

            <dl className="bk-summary__total">
              <dt>{t.booking.totalTTC}</dt>
              <dd>{formatMAD(effectiveTotal, locale)}</dd>
            </dl>
            <p className="bk-summary__note">
              {t.bookingForm.vatIncluded || "TVA 20 % incluse"} · {fill(
                t.bookingForm.depositDetailed || "Caution indiquée : {price}",
                { price: formatMAD(effectiveDepositAmount, locale) },
              )}
            </p>

            {isLastStep ? (
              <button
                type="submit"
                className="bk-summary__cta"
                disabled={submitting || available === false}
                aria-busy={submitting || checking}
              >
                {submitting ? t.booking.sending : available === false ? t.booking.unavailable : t.booking.confirm}
              </button>
            ) : (
              <button type="button" className="bk-summary__cta" onClick={goNext}>
                {t.booking.wizard.next}
              </button>
            )}

            {waHref ? (
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="bk-summary__wa"
              >
                <WhatsAppGlyph className="size-4" />
                {t.vehicleDetail.whatsapp}
              </a>
            ) : null}
          </aside>
        </div>
      </div>

      {/* Barre d'action fixe en bas de la page de réservation (remplace la barre globale mobile) */}
      <div
        data-reservation-bottom-bar=""
        className="bk-bar"
        role="region"
        aria-label={t.bookingForm.formNav}
      >
        <div className="flex items-center gap-3 w-full">
          <p
            className="bk-bar__price"
            aria-live="polite"
            aria-label={`${t.bookingForm.totalPayOnPickup || t.booking.totalTTC} : ${formatMAD(effectiveTotal, locale)} — ${t.bookingForm.vatIncluded || "TVA 20 % incluse"}`}
          >
            <strong>{formatMAD(effectiveTotal, locale)}</strong>
            <span>
              {`${effectiveDays} ${effectiveDays > 1 ? t.booking.days : t.booking.day}`} · {t.bookingForm.vatIncluded || "TVA 20 %"}
            </span>
          </p>

          <nav aria-label={t.bookingForm.formNav} className="flex flex-1 items-center gap-2">
            <BackButton
              variant="bottom"
              theme="light"
              onClick={handleLeaveOrPrevStep}
              ariaLabel={backAriaLabel}
              disabled={submitting}
            />
            {isLastStep ? (
              <Button
                type="submit"
                variant="primary"
                disabled={submitting || available === false}
                aria-busy={submitting || checking}
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" /> {t.booking.sending}
                  </>
                ) : available === false ? (
                  t.booking.unavailable
                ) : (
                  t.booking.confirm
                )}
              </Button>
            ) : (
              <Button type="button" variant="primary" onClick={goNext}>
                {t.booking.wizard.next}
                <ArrowRight className="rtl-flip h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
              </Button>
            )}
          </nav>
        </div>
      </div>
    </form>
  );
}
