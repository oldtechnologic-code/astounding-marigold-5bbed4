"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BadgePercent,
  Check,
  MapPin,
  Loader2,
  TriangleAlert,
  Gauge,
  ReceiptText,
  Clock,
  User,
  Phone,
  Mail,
  IdCard,
  FileText,
  Home,
  Building2,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Car,
  Fuel,
  Settings2,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatMAD } from "@/lib/format";
import {
  FIRST_BOOKING_MIN_DAYS,
  meetsFirstBookingDuration,
} from "@/lib/first-reservation";
import {
  addCalendarDays,
  defaultPickupSlot,
  isoToMoroccoDateTime,
  moroccoDate,
  moroccoDateTimeToISO,
} from "@/lib/morocco-time";
import { vehicleOptions, locationAt, DEFAULT_PICKUP_INDEX, DEFAULT_DROPOFF_INDEX } from "@/lib/content";
import { useI18n } from "@/components/site/i18n-provider";
import type { PublicVehicle, PricingResult } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input, Select, FieldLabel } from "@/components/ui/input";
import { DateField, TimeField } from "@/components/ui/date-time-field";
import { Stepper } from "@/components/ui/stepper";
import { Badge } from "@/components/ui/badge";
import { VehicleImage, specLabels } from "@/components/site/vehicle-card";
import { apiErrorMessage } from "@/lib/api-error";
import { isVehicleBookable } from "@/lib/vehicle-status";

function optionLabel(id: string, t: any): string {
  const opt = vehicleOptions.find((o) => o.id === id);
  return t?.booking?.optionLabels?.[id] ?? (opt ? opt.label : id);
}

/* TOUTES les dates du formulaire sont en HEURE DU MAROC (= UTC, voir
   lib/morocco-time.ts) : l'instant envoyé à l'API vient de Date.UTC, jamais
   du fuseau de l'appareil — un touriste dont le téléphone est resté à
   l'heure française réserve bien à l'heure qu'il a saisie. */
const buildISO = moroccoDateTimeToISO;
const addDays = addCalendarDays;

/** Récapitulatifs : jj/mm/aaaa, comme le reste de l'interface. */
function formatDateDisplay(dateStr: string): string {
  if (!dateStr) return "—";
  const [y, m, d] = dateStr.split("-");
  return `${d}/${m}/${y}`;
}

// ============================================================
// FORMULAIRE DE RÉSERVATION — assistant en quatre temps
//   1 Lieux  →  2 Dates & horaires  →  3 Véhicule & options
//   →  4 Vos informations & confirmation
// Un seul écran de champs à la fois : la page n'est plus un long
// empilement, et le numéroteur en haut est le seul numéroteur.
// ============================================================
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

  /* Graines neutres (date du jour, « 09:00 »), identiques au rendu serveur :
     la prise en charge réelle est posée côté client, au montage (plus bas). */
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
  // Valeurs pré-remplies dans la langue de la page (FR : « Maroc », « Marocaine », inchangées).
  const [licenseCountry, setLicenseCountry] = useState(t.bookingForm.defaultLicenseCountry);
  const [nationality, setNationality] = useState(t.bookingForm.defaultNationality);
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [options, setOptions] = useState<string[]>([]);
  const [message, setMessage] = useState("");

  const [checking, setChecking] = useState(false);
  const [price, setPrice] = useState<PricingResult | null>(null);
  const statusBookable = isVehicleBookable(vehicle.status);
  const [available, setAvailable] = useState<boolean | null>(statusBookable ? null : false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const WIZARD_STEPS = useMemo(
    () => [
      { label: t.booking.wizard.locations, fullLabel: `${t.booking.pickup} · ${t.booking.dropoff}` },
      { label: t.booking.wizard.schedule, fullLabel: `${t.booking.startDate} · ${t.booking.startTime}` },
      { label: t.booking.wizard.vehicle, fullLabel: `${vehicle.brand} ${vehicle.model} · ${t.booking.options}` },
      { label: t.booking.wizard.yourInfo, fullLabel: t.booking.confirm },
    ],
    [t, vehicle.brand, vehicle.model],
  );
  const [step, setStep] = useState(0);
  /* Sens de navigation — il ne change RIEN d'autre que la classe
     d'animation des panneaux : avancer et revenir en arrière ne
     doivent pas se ressentir de la même façon. */
  const [stepDir, setStepDir] = useState<"forward" | "back">("forward");
  const [maxVisited, setMaxVisited] = useState(0);

  /* Preset transmis par la recherche d'accueil (?start=…&end=…, instants
     ISO) : relu en heure du Maroc — la même heure que celle affichée dans
     le widget du héros, quel que soit le fuseau du téléphone. */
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

  /* PRISE EN CHARGE PAR DÉFAUT — `defaultPickupSlot()` (lib/morocco-time.ts) :
     maintenant + 60 min, secondes à zéro, arrondie aux 5 minutes
     supérieures, en heure du Maroc (= UTC), date et heure du même instant.
     Semée une seule fois, au montage (donc côté navigateur seulement) :
     les initialiseurs de useState restent neutres et identiques au rendu
     serveur (pas d'écart d'hydratation, pas de valeur figée par le cache).
     Le retour garde 48 h : même heure, date à J+2. Un preset
     (?start=…&end=…) garde la priorité et n'est jamais écrasé ; une
     valeur déjà modifiée par le visiteur (touched) non plus. */
  useEffect(() => {
    if (preset?.start || preset?.end) return;
    const slot = defaultPickupSlot();
    setStartDate((v) => (touched.startDate ? v : slot.date));
    setStartTime((v) => (touched.startTime ? v : slot.time));
    setEndDate((v) => (touched.endDate ? v : addDays(slot.date, 2)));
    setEndTime((v) => (touched.endTime ? v : slot.time));
    // Dépendances vides volontaires : graine posée UNE fois au montage,
    // « touched » étant lu tel qu'à l'ouverture (il est alors vide).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startISO = useMemo(() => buildISO(startDate, startTime), [startDate, startTime]);
  const endISO = useMemo(() => buildISO(endDate, endTime), [endDate, endTime]);

  const datesValid = useMemo(() => endDate > startDate || (endDate === startDate && endTime > startTime), [startDate, endDate, startTime, endTime]);

  // Validation précise par champ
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
    if (!firstName.trim()) e.firstName = own.firstName;
    if (!lastName.trim()) e.lastName = own.lastName;
    if (!phone.trim()) e.phone = own.phone;
    return e;
  }, [pickup, dropoff, startDate, endDate, startTime, endTime, firstName, lastName, phone, t]);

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
    const opts = options.join(",");
    const timer = setTimeout(async () => {
      try {
        // `firstReservation=1` : le serveur calcule le prix AVEC la réduction
        // « première réservation » dès que la durée l'ouvre (3 jours et
        // plus, -10 % automatiques, aucun code promo). L'éligibilité réelle
        // du contact (téléphone / e-mail déjà connu ?) est tranchée côté
        // serveur à l'enregistrement : un client déjà connu part au tarif
        // normal et aucun -10 % n'apparaît alors dans son dossier.
        const res = await fetch(`/api/public/availability?vehicleId=${vehicle.id}&startDate=${encodeURIComponent(startISO)}&endDate=${encodeURIComponent(endISO)}&options=${encodeURIComponent(opts)}&firstReservation=1`);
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
  }, [vehicle, startISO, endISO, options]);

  const toggleOption = (o: string) => {
    setOptions((prev) => (prev.includes(o) ? prev.filter((x) => x !== o) : [...prev, o]));
  };

  /* Champs vérifiés à chaque étape : on n'avance pas sur une erreur. */
  const STEP_FIELDS: string[][] = [
    ["pickup", "dropoff"],
    ["startDate", "startTime", "endDate", "endTime"],
    [],
    ["firstName", "lastName", "phone"],
  ];

  const goTo = useCallback(
    (index: number) => {
      setStepDir(index < step ? "back" : "forward");
      setStep(index);
      setMaxVisited((m) => Math.max(m, index));
      setError(null);
    },
    [step],
  );

  /* Classe d'un panneau d'étape : fondu + glissement dans le sens de la
     navigation, puis un liseré champagne qui se pose une seule fois à
     l'arrivée (`.arc-step-panel`). Une seule fonction pour les cinq
     étapes — donc un seul endroit à faire évoluer. */
  const stepClass = (extra: string) =>
    cn("arc-step-enter", stepDir === "back" && "arc-step-enter--back", extra);

  const goNext = () => {
    const fields = STEP_FIELDS[step] ?? [];
    setTouched((prev) => {
      const next = { ...prev };
      for (const f of fields) next[f] = true;
      return next;
    });
    const firstError = fields.map((f) => fieldErrors[f]).find(Boolean);
    if (firstError) {
      setError(firstError);
      document.getElementById(`field-${fields.find((f) => fieldErrors[f])}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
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
    setError(null);
    setTouched({ pickup: true, dropoff: true, startDate: true, endDate: true, startTime: true, endTime: true, firstName: true, lastName: true, phone: true });

    if (Object.keys(fieldErrors).length > 0) {
      const firstKey = Object.keys(fieldErrors)[0];
      setError(fieldErrors[firstKey]);
      // Le champ fautif n'est peut-être pas à l'écran : on ramène l'utilisateur
      // sur l'étape qui le contient avant de défiler jusqu'à lui.
      const owner = STEP_FIELDS.findIndex((fields) => fields.includes(firstKey));
      if (owner >= 0 && owner !== step) setStep(owner);
      setTimeout(() => {
        document.getElementById(`field-${firstKey}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 0);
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
          options,
          message,
        }),
      });
      const data = await res.json();
      if (res.ok && data.reservation) {
        router.push(`/reservation/confirme/${data.reservation.reference}`);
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

  const selectedOptionDetails = useMemo(() => options.map((o) => vehicleOptions.find((x) => x.id === o)).filter(Boolean) as { id: string; label: string; pricePerDayHT: number }[], [options]);

  /* RÉDUCTION « PREMIÈRE RÉSERVATION » — affichage. Le serveur renvoie
     `firstBookingDiscount` dès que la durée de la période ouvre l'offre
     (3 jours et plus, -10 % automatiques, aucun code promo) : le badge,
     les prix barrés et les lignes de récapitulatif suivent ce calcul.
     L'éligibilité réelle du contact est vérifiée par le serveur au moment
     de l'enregistrement. */
  const discountApplied = price?.firstBookingDiscount === true;
  const discountMissingLabel =
    price && !meetsFirstBookingDuration(price.days)
      ? t.booking.discountMissingDays.replace(
          "{n}",
          String(FIRST_BOOKING_MIN_DAYS - price.days),
        )
      : null;

  /* `min` du champ date : la date du jour au Maroc (= date UTC). */
  const today = moroccoDate();
  const lastStep = WIZARD_STEPS.length - 1;

  return (
    <form onSubmit={handleSubmit} data-arc-console="" className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-8 xl:grid-cols-[minmax(0,1fr)_24rem] xl:gap-10">
      <div className="min-w-0 space-y-6">
        {/* Indicateur d'étapes — le seul numéroteur du formulaire. */}
        <Stepper
          steps={WIZARD_STEPS}
          current={step}
          maxVisited={maxVisited}
          onSelect={goTo}
          word={t.booking.wizard.step}
        />
        <p className="sr-only" aria-live="polite">
          {`${t.booking.wizard.step} ${step + 1} ${t.booking.wizard.of} ${WIZARD_STEPS.length} — ${WIZARD_STEPS[step].label}`}
        </p>

        {/* ——— ÉTAPE 1 : Lieux ——— */}
        {step === 0 && (
          <section key="step-lieux" aria-labelledby="step-lieux" className={stepClass("arc-step-panel rounded-2xl border border-border bg-surface p-4 sm:p-5 lg:p-6")}>
            <h3 id="step-lieux" className="mb-4 font-heading text-[17px] font-bold tracking-heading text-foreground lg:text-[18px]">
              {t.bookingForm.stepLocations}
            </h3>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-5">
              <div id="field-pickup" className="space-y-1.5">
                <FieldLabel className="mb-0 text-[11px] font-bold uppercase tracking-[0.14em] text-foreground">
                  {t.bookingForm.pickupRequired}
                </FieldLabel>
                <div className="relative group">
                  <MapPin className="pointer-events-none absolute start-3.5 top-1/2 z-10 h-[18px] w-[18px] -translate-y-1/2 text-ink" strokeWidth={2.2} aria-hidden="true" />
                  <Select
                    value={pickup}
                    onChange={(e) => { setPickup(e.target.value); setTouched((p) => ({ ...p, pickup: true })); }}
                    onBlur={() => setTouched((p) => ({ ...p, pickup: true }))}
                    aria-label={t.booking.pickup}
                    aria-invalid={!!fieldErrors.pickup && touched.pickup}
                    selectClassName={cn("h-11 rounded-xl bg-surface py-2 ps-11 pe-10 text-[14px] lg:ps-12 lg:pe-11 font-medium shadow-[inset_0_1px_0_rgba(0,0,0,0.02)] focus:border-ink/50 focus:ring-[3px] focus:ring-ink/10", fieldErrors.pickup && touched.pickup ? "border-danger" : "border-border")}
                  >
                    {locations.map((l) => (<option key={l} value={l}>{l}</option>))}
                  </Select>
                </div>
                {fieldErrors.pickup && touched.pickup && <p className="flex items-center gap-1.5 text-[12px] font-medium text-danger"><AlertCircle className="h-3.5 w-3.5" />{fieldErrors.pickup}</p>}
              </div>

              <div id="field-dropoff" className="space-y-1.5">
                <FieldLabel className="mb-0 text-[11px] font-bold uppercase tracking-[0.14em] text-foreground">
                  {t.bookingForm.dropoffRequired}
                </FieldLabel>
                <div className="relative group">
                  <MapPin className="pointer-events-none absolute start-3.5 top-1/2 z-10 h-[18px] w-[18px] -translate-y-1/2 text-ink" strokeWidth={2.2} aria-hidden="true" />
                  <Select
                    value={dropoff}
                    onChange={(e) => { setDropoff(e.target.value); setTouched((p) => ({ ...p, dropoff: true })); }}
                    onBlur={() => setTouched((p) => ({ ...p, dropoff: true }))}
                    aria-label={t.booking.dropoff}
                    aria-invalid={!!fieldErrors.dropoff && touched.dropoff}
                    selectClassName={cn("h-11 rounded-xl bg-surface py-2 ps-11 pe-10 text-[14px] lg:ps-12 lg:pe-11 font-medium shadow-[inset_0_1px_0_rgba(0,0,0,0.02)] focus:border-ink/50 focus:ring-[3px] focus:ring-ink/10", fieldErrors.dropoff && touched.dropoff ? "border-danger" : "border-border")}
                  >
                    {locations.map((l) => (<option key={l} value={l}>{l}</option>))}
                  </Select>
                </div>
                {fieldErrors.dropoff && touched.dropoff && <p className="flex items-center gap-1.5 text-[12px] font-medium text-danger"><AlertCircle className="h-3.5 w-3.5" />{fieldErrors.dropoff}</p>}
              </div>
            </div>
          </section>
        )}

        {/* ——— ÉTAPE 2 : Dates & horaires ———
            Alignement net date & heure sur 2 colonnes sans textes "Lieu de..." ni "24h". */}
        {step === 1 && (
          <section key="step-dates" aria-labelledby="step-dates" className={stepClass("arc-step-panel rounded-2xl border border-border bg-surface p-4 sm:p-5 lg:p-6")}>
            <div className="mb-4 flex items-center justify-between">
              <h3 id="step-dates" className="font-heading text-[17px] font-bold tracking-heading text-foreground lg:text-[18px]">
                {t.bookingForm.stepDates}
              </h3>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/30 bg-gold-soft/60 px-2.5 py-0.5 text-[11px] font-semibold text-ink">
                <span className="h-1.5 w-1.5 rounded-full bg-gold" />
                {t.bookingForm.liveAvailability}
              </span>
            </div>

            {/* RÉDUCTION « PREMIÈRE RÉSERVATION » — l'état de l'offre pour
                la durée choisie : appliquée (-10 %, prix d'origine barré à
                côté du nouveau prix) ou jours manquants. La CONDITION des
                3 jours n'est écrite que sur la carte « Nos véhicules » de
                l'accueil ; ici, seul l'état de l'offre s'affiche. */}
            {price && discountApplied && (
              <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-ok-border bg-ok-bg px-3.5 py-2.5 text-[12.5px] font-semibold text-ok">
                <span className="inline-flex items-center gap-1.5">
                  <BadgePercent className="h-4 w-4 shrink-0" strokeWidth={2.2} aria-hidden="true" />
                  {t.booking.discountBadge}
                </span>
                {price.totalTTCBeforeDiscount != null && (
                  <span className="tnum inline-flex items-center gap-1.5">
                    <s className="font-medium opacity-75">{formatMAD(price.totalTTCBeforeDiscount, locale)}</s>
                    <ArrowRight className="rtl-flip h-3.5 w-3.5" strokeWidth={2.2} aria-hidden="true" />
                    <span>{formatMAD(price.totalTTC, locale)}</span>
                  </span>
                )}
              </div>
            )}
            {discountMissingLabel && (
              <p className="mb-3 flex items-center gap-1.5 rounded-xl border border-gold/30 bg-gold-soft/60 px-3.5 py-2.5 text-[12.5px] font-semibold text-ink">
                <BadgePercent className="h-4 w-4 shrink-0" strokeWidth={2.2} aria-hidden="true" />
                {discountMissingLabel}
              </p>
            )}

            <div className="space-y-4 xl:grid xl:grid-cols-2 xl:gap-5 xl:space-y-0">
              {/* Prise en charge — carte alignée date + heure */}
              <div className="rounded-xl border border-border/70 bg-surface-muted/20 p-3.5 transition-colors duration-200 focus-within:border-ink/40 sm:p-4 lg:p-5">
                <div className="mb-2.5 flex items-center gap-2">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-ink/10 text-[11px] font-bold text-ink ring-1 ring-ink/20">
                    1
                  </span>
                  <p className="text-[11.5px] font-bold uppercase tracking-[0.12em] text-foreground">
                    {t.booking.depart}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:gap-5">
                  <div id="field-startDate" className="min-w-0 space-y-1.5">
                    <FieldLabel className="mb-0 text-[11px] font-semibold text-foreground-soft">
                      {t.bookingForm.startDateShort}
                    </FieldLabel>
                    <DateField
                      value={startDate}
                      min={today}
                      onChange={(v) => { setStartDate(v); setTouched((p) => ({ ...p, startDate: true })); }}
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

                  <div id="field-startTime" className="min-w-0 space-y-1.5">
                    <FieldLabel className="mb-0 text-[11px] font-semibold text-foreground-soft">
                      {t.bookingForm.startTimeShort}
                    </FieldLabel>
                    <TimeField
                      value={startTime}
                      step={900}
                      onChange={(v) => { setStartTime(v); setTouched((p) => ({ ...p, startTime: true })); }}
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

              {/* Restitution — carte alignée date + heure */}
              <div className="rounded-xl border border-border/70 bg-surface-muted/20 p-3.5 transition-colors duration-200 focus-within:border-gold/50 sm:p-4 lg:p-5">
                <div className="mb-2.5 flex items-center gap-2">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gold-soft text-[11px] font-bold text-ink ring-1 ring-gold/30">
                    2
                  </span>
                  <p className="text-[11.5px] font-bold uppercase tracking-[0.12em] text-foreground">
                    {t.booking.retour}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:gap-5">
                  <div id="field-endDate" className="min-w-0 space-y-1.5">
                    <FieldLabel className="mb-0 text-[11px] font-semibold text-foreground-soft">
                      {t.bookingForm.endDateShort}
                    </FieldLabel>
                    <DateField
                      value={endDate}
                      min={startDate}
                      onChange={(v) => { setEndDate(v); setTouched((p) => ({ ...p, endDate: true })); }}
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

                  <div id="field-endTime" className="min-w-0 space-y-1.5">
                    <FieldLabel className="mb-0 text-[11px] font-semibold text-foreground-soft">
                      {t.bookingForm.endTimeShort}
                    </FieldLabel>
                    <TimeField
                      value={endTime}
                      step={900}
                      onChange={(v) => { setEndTime(v); setTouched((p) => ({ ...p, endTime: true })); }}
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

        {/* ——— ÉTAPE 3 : Véhicule choisi + options ——— */}
        {step === 2 && (
          <div key="step-vehicule" className={stepClass("space-y-6")}>
            <section aria-labelledby="step-vehicle" className="rounded-2xl border border-border bg-surface p-4 sm:p-5 lg:p-6">
              <div className="mb-3.5 flex items-center justify-between gap-3">
                <h3 id="step-vehicle" className="font-heading text-[17px] font-bold tracking-heading text-foreground lg:text-[18px]">
                  {t.bookingForm.chosenVehicle}
                </h3>
                <Badge tone="accent" dot>{t.bookingForm.yourChoice}</Badge>
              </div>

              <div className="flex gap-3.5 rounded-xl border border-border bg-surface-muted/40 p-3">
                <div className="h-20 w-28 shrink-0 overflow-hidden rounded-lg bg-surface-muted">
                  <VehicleImage vehicle={vehicle} className="h-full w-full" sizes="112px" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-foreground-faint">{labels.category(vehicle.category.name)} · {vehicle.year}</p>
                  <h4 className="mt-1 font-heading text-[20px] font-bold leading-tight tracking-heading text-foreground">{vehicle.brand} {vehicle.model}</h4>
                  <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-foreground-soft"><Settings2 className="h-3 w-3" />{labels.trans(vehicle.transmission)}</span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-foreground-soft"><Fuel className="h-3 w-3" />{locale === "fr" ? vehicle.fuelType : labels.fuel(vehicle.fuelType)}</span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-foreground-soft"><Users className="h-3 w-3" />{labels.seats(vehicle.seats)}</span>
                  </div>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-surface-muted/60 p-3 ring-1 ring-border">
                <div className="text-center">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-foreground-faint">{t.bookingForm.dailyRate}</p>
                  <p className="mt-0.5 font-sans text-[14px] font-bold tnum text-foreground">{price ? formatMAD(price.dailyPriceHT, locale) : formatMAD(vehicle.category.basePriceDay, locale)}<span className="text-[10px] font-medium text-foreground-faint"> {t.bookingForm.ht}</span></p>
                </div>
                <div className="border-x border-border text-center">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-foreground-faint">{t.booking.duration}</p>
                  <p className="mt-0.5 font-sans text-[14px] font-bold tnum text-foreground">{price ? `${price.days} ${t.bookingForm.dayShort}` : "—"}</p>
                </div>
                <div className="text-center">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-foreground-faint">{t.booking.totalTTC}</p>
                  <p className="mt-0.5 font-sans text-[14px] font-bold tnum text-ink">{price ? formatMAD(price.totalTTC, locale) : "—"}</p>
                </div>
              </div>
            </section>

            <section aria-labelledby="step-options" className="rounded-2xl border border-border bg-surface p-4 sm:p-5 lg:p-6">
              <div className="mb-4 flex items-center justify-between">
                <h3 id="step-options" className="font-heading text-[17px] font-bold tracking-heading text-foreground lg:text-[18px]">
                  {t.booking.options}
                </h3>
                <span className="rounded-full bg-surface-muted px-2.5 py-1 text-[11px] font-medium text-foreground-faint">{t.booking.optional}</span>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {vehicleOptions.map((o) => {
                  const active = options.includes(o.id);
                  return (
                    <button type="button" key={o.id} onClick={() => toggleOption(o.id)} aria-pressed={active} className={cn("flex min-h-[52px] items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-all duration-200 sm:px-4 lg:min-h-14 lg:px-5 lg:py-3", active ? "border-ink/45 bg-surface-muted shadow-[inset_0_0_0_1px_rgba(10,10,10,0.15)]" : "border-border bg-surface hover:border-border-strong")}>
                      <span className="flex min-w-0 items-center gap-3">
                        <span className={cn("flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors", active ? "border-ink bg-ink text-white" : "border-border-strong bg-surface")} aria-hidden="true">{active && <Check className="h-3 w-3" strokeWidth={3} />}</span>
                        <span className="min-w-0">
                          <span className={cn("block text-[13.5px] font-semibold leading-snug", active ? "text-foreground" : "text-foreground/85")}>{optionLabel(o.id, t)}</span>
                          {o.description && <span className="mt-0.5 block text-[11px] leading-snug text-foreground-faint">{t.bookingForm.optionDescriptions[o.id] ?? o.description}</span>}
                        </span>
                      </span>
                      <span className={cn("shrink-0 rounded-full px-2 py-1 text-[11px] font-bold tabular-nums", active ? "bg-ink text-white" : "bg-surface-muted text-foreground-faint")}>+{formatMAD(o.pricePerDayHT, locale)}{t.common.jul}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* ——— ÉTAPE 4 : Vos informations + confirmation ——— */}
        {step === 3 && (
          <div className="space-y-6">
            <section key="step-infos" aria-labelledby="step-infos" className={stepClass("arc-step-panel rounded-2xl border border-border bg-surface p-4 sm:p-5 lg:p-6")}>
              <div className="mb-5 flex items-center justify-between">
                <h3 id="step-infos" className="font-heading text-[17px] font-bold tracking-heading text-foreground lg:text-[18px]">
                  {t.booking.yourInfo}
                </h3>
                <span className="text-[11px] font-medium text-foreground-faint">{t.bookingForm.requiredFields}</span>
              </div>

              {/* Identité */}
              <div className="mb-5">
                <p className="mb-3 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-foreground-faint"><User className="h-3.5 w-3.5" />{t.bookingForm.identity}</p>
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div id="field-firstName" className="space-y-1.5">
                    <FieldLabel htmlFor="bk-first-name" className="text-[13px] font-medium">{t.booking.firstName}</FieldLabel>
                    <Input id="bk-first-name" value={firstName} onChange={(e) => { setFirstName(e.target.value); setTouched((p) => ({ ...p, firstName: true })); }} onBlur={() => setTouched((p) => ({ ...p, firstName: true }))} required placeholder="Youssef" autoComplete="given-name" aria-invalid={!!fieldErrors.firstName && touched.firstName} className={cn("h-11 rounded-xl py-2 text-[14px]", fieldErrors.firstName && touched.firstName ? "border-danger" : "border-border")} />
                    {fieldErrors.firstName && touched.firstName && <p className="flex items-center gap-1.5 text-[12px] font-medium text-danger"><AlertCircle className="h-3.5 w-3.5" />{fieldErrors.firstName}</p>}
                  </div>
                  <div id="field-lastName" className="space-y-1.5">
                    <FieldLabel htmlFor="bk-last-name" className="text-[13px] font-medium">{t.booking.lastName}</FieldLabel>
                    <Input id="bk-last-name" value={lastName} onChange={(e) => { setLastName(e.target.value); setTouched((p) => ({ ...p, lastName: true })); }} onBlur={() => setTouched((p) => ({ ...p, lastName: true }))} required placeholder="El Amrani" autoComplete="family-name" aria-invalid={!!fieldErrors.lastName && touched.lastName} className={cn("h-11 rounded-xl py-2 text-[14px]", fieldErrors.lastName && touched.lastName ? "border-danger" : "border-border")} />
                    {fieldErrors.lastName && touched.lastName && <p className="flex items-center gap-1.5 text-[12px] font-medium text-danger"><AlertCircle className="h-3.5 w-3.5" />{fieldErrors.lastName}</p>}
                  </div>
                  <div className="space-y-1.5">
                    <FieldLabel htmlFor="bk-nationality" className="text-[13px] font-medium">{t.booking.nationality}</FieldLabel>
                    <Input id="bk-nationality" value={nationality} onChange={(e) => setNationality(e.target.value)} className="h-11 rounded-xl py-2 text-[14px]" />
                  </div>
                  <div className="space-y-1.5">
                    <FieldLabel htmlFor="bk-city" className="text-[13px] font-medium">{t.booking.city}</FieldLabel>
                    <div className="relative">
                      <Building2 className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground-faint" />
                      <Input id="bk-city" value={city} onChange={(e) => setCity(e.target.value)} placeholder={t.booking.cityPh} autoComplete="address-level2" className="h-11 rounded-xl py-2 ps-10 text-[14px] lg:ps-11 " />
                    </div>
                  </div>
                </div>
              </div>

              {/* Contact */}
              <div className="mb-5">
                <p className="mb-3 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-foreground-faint"><Phone className="h-3.5 w-3.5" />{t.bookingForm.contactGroup}</p>
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div id="field-phone" className="space-y-1.5">
                    <FieldLabel htmlFor="bk-phone" className="text-[13px] font-medium">{t.booking.phone}</FieldLabel>
                    <div className="relative">
                      <Phone className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground-faint" />
                      <Input id="bk-phone" type="tel" value={phone} onChange={(e) => { setPhone(e.target.value); setTouched((p) => ({ ...p, phone: true })); }} onBlur={() => setTouched((p) => ({ ...p, phone: true }))} required placeholder="+212 6 61 23 45 67" autoComplete="tel" dir="ltr" aria-invalid={!!fieldErrors.phone && touched.phone} className={cn("h-11 rounded-xl py-2 ps-10 text-[14px] lg:ps-11 rtl:lg:pe-11 tabular-nums", fieldErrors.phone && touched.phone ? "border-danger" : "border-border")} />
                    </div>
                    {fieldErrors.phone && touched.phone && <p className="flex items-center gap-1.5 text-[12px] font-medium text-danger"><AlertCircle className="h-3.5 w-3.5" />{fieldErrors.phone}</p>}
                  </div>
                  <div className="space-y-1.5">
                    <FieldLabel htmlFor="bk-email" className="text-[13px] font-medium">{t.bookingForm.email}</FieldLabel>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground-faint" />
                      <Input id="bk-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t.bookingForm.emailPh} autoComplete="email" dir="ltr" className="h-11 rounded-xl py-2 ps-10 text-[14px] lg:ps-11 rtl:lg:pe-11" />
                    </div>
                  </div>
                  <div className="sm:col-span-2 space-y-1.5">
                    <FieldLabel htmlFor="bk-address" className="text-[13px] font-medium">{t.booking.address}</FieldLabel>
                    <div className="relative">
                      <Home className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground-faint" />
                      <Input id="bk-address" value={address} onChange={(e) => setAddress(e.target.value)} placeholder={t.booking.addressPh} autoComplete="street-address" className="h-11 rounded-xl py-2 ps-10 text-[14px] lg:ps-11 " />
                    </div>
                  </div>
                </div>
              </div>

              {/* Documents */}
              <div>
                <p className="mb-3 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-foreground-faint"><IdCard className="h-3.5 w-3.5" />{t.bookingForm.documents}</p>
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <FieldLabel htmlFor="bk-cin" className="text-[13px] font-medium">{t.booking.cin}</FieldLabel>
                    <Input id="bk-cin" value={cin} onChange={(e) => setCin(e.target.value)} placeholder={t.booking.cinPh} className="h-11 rounded-xl py-2 text-[14px]" />
                  </div>
                  <div className="space-y-1.5">
                    <FieldLabel htmlFor="bk-passport" className="text-[13px] font-medium">{t.booking.passport}</FieldLabel>
                    <Input id="bk-passport" value={passport} onChange={(e) => setPassport(e.target.value)} placeholder={t.booking.passportPh} className="h-11 rounded-xl py-2 text-[14px]" />
                  </div>
                  <div className="space-y-1.5">
                    <FieldLabel htmlFor="bk-license" className="text-[13px] font-medium">{t.booking.license}</FieldLabel>
                    <Input id="bk-license" value={license} onChange={(e) => setLicense(e.target.value)} placeholder={t.booking.licensePh} className="h-11 rounded-xl py-2 text-[14px]" />
                  </div>
                  <div className="space-y-1.5">
                    <FieldLabel htmlFor="bk-license-country" className="text-[13px] font-medium">{t.booking.licenseCountry}</FieldLabel>
                    <Input id="bk-license-country" value={licenseCountry} onChange={(e) => setLicenseCountry(e.target.value)} className="h-11 rounded-xl py-2 text-[14px]" />
                  </div>
                  <div className="sm:col-span-2 space-y-1.5">
                    <FieldLabel htmlFor="bk-message" className="text-[13px] font-medium">{t.bookingForm.message} <span className="font-normal text-foreground-faint">— {t.booking.optional}</span></FieldLabel>
                    <div className="relative">
                      <FileText className="pointer-events-none absolute start-3.5 top-3 h-4 w-4 text-foreground-faint" />
                      <textarea id="bk-message" value={message} onChange={(e) => setMessage(e.target.value)} placeholder={t.booking.messagePh} rows={3} className="w-full min-h-[80px] rounded-xl border border-border bg-surface px-3.5 py-2.5 ps-10 text-[14px] lg:ps-11 lg:min-h-[160px] placeholder:text-foreground-faint/80 focus:border-ink/60 focus:ring-[3px] focus:ring-ink/12 outline-none" />
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <section key="step-confirm" aria-labelledby="step-confirm" className={stepClass("arc-step-panel rounded-2xl border-2 border-border bg-surface p-4 sm:p-5 lg:p-6")}>
              <h3 id="step-confirm" className="font-heading text-[18px] font-bold tracking-heading text-foreground">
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
                <div className="flex items-center justify-between gap-3 border-t border-border pt-3 text-[13px]">
                  <span className="flex items-center gap-1.5 text-foreground-faint"><Clock className="h-3.5 w-3.5" />{t.booking.duration}</span>
                  <span className="font-bold text-foreground tnum">{price ? `${price.days} ${price.days > 1 ? t.booking.days : t.booking.day}` : "—"}</span>
                </div>
                {/* Réduction première réservation — la ligne demandée dans le
                    récapitulatif de l'étape « Confirmation ». Elle ne peut
                    apparaître que si le calcul porte réellement la remise. */}
                {price?.firstBookingDiscount && (
                  <div className="flex items-center justify-between gap-3 border-t border-border pt-3 text-[13px]">
                    <span className="flex items-center gap-1.5 font-semibold text-ok">
                      <BadgePercent className="h-3.5 w-3.5" strokeWidth={2.2} aria-hidden="true" />
                      {t.booking.discountLine}
                    </span>
                    <span className="font-bold text-ok tnum">-{formatMAD(price.firstBookingDiscountHT ?? 0, locale)}</span>
                  </div>
                )}
                <div className="flex items-center justify-between gap-3 border-t border-border pt-3">
                  <span className="text-[13px] font-bold uppercase tracking-[0.06em] text-foreground">{t.booking.totalTTC}</span>
                  <span className="flex items-baseline gap-2">
                    {price?.totalTTCBeforeDiscount != null && (
                      <s className="text-[12px] font-medium text-foreground-faint tnum">{formatMAD(price.totalTTCBeforeDiscount, locale)}</s>
                    )}
                    <span className="font-sans text-[20px] font-extrabold tracking-[-0.02em] text-ink tnum">{price ? formatMAD(price.totalTTC, locale) : "—"}</span>
                  </span>
                </div>
              </div>

              <Button type="submit" variant="primary" disabled={submitting || available === false} aria-busy={submitting || checking} className="mt-5 w-full">
                {submitting ? (<><Loader2 className="h-5 w-5 animate-spin" /> {t.booking.sending}</>) : available === false ? (t.booking.unavailable) : (<><ShieldCheck className="h-5 w-5" strokeWidth={2.2} />{t.booking.confirm} · {price ? formatMAD(price.totalTTC, locale) : ""}</>)}
              </Button>

              {available === false && <p className="mt-3 text-center text-[13px] text-foreground-soft">{t.booking.unavailableMsg}</p>}
              <p className="mt-3.5 flex items-center justify-center gap-1.5 text-center text-[11px] leading-4 text-foreground-faint"><ShieldCheck className="h-3.5 w-3.5" />{t.bookingForm.securePayment}</p>
            </section>
          </div>
        )}

        {error && (
          <div role="alert" className="flex items-start gap-3 rounded-xl border border-danger-border bg-danger-bg p-3.5 text-[13.5px] font-medium text-danger">
            <TriangleAlert className="mt-0.5 h-4.5 w-4.5 shrink-0" />{error}
          </div>
        )}

        {/* ——— Navigation de l'assistant ——— */}
        <nav aria-label={t.bookingForm.formNav} className="flex items-stretch gap-2.5">
          {step > 0 && (
            <Button
              type="button"
              variant="secondary"
              onClick={() => goTo(step - 1)}
              className="shrink-0"
            >
              <ArrowLeft className="rtl-flip h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
              {t.booking.wizard.back}
            </Button>
          )}
          {step < lastStep && (
            <Button
              type="button"
              variant="primary"
              onClick={goNext}
              className="flex-1"
            >
              {t.booking.wizard.next}
              <ArrowRight className="rtl-flip h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
            </Button>
          )}
        </nav>
      </div>

      {/* ——— Rail latéral: véhicule + prix transparent ——— */}
      <aside className="order-first space-y-5 lg:order-none">
        <div className="lg:sticky lg:top-[calc(var(--header-h)+1.5rem)] lg:space-y-5">
          {/* Véhicule — état sélectionné clair */}
          <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-soft">
            <div className="relative">
              <VehicleImage vehicle={vehicle} className="aspect-[16/9] w-full" sizes="(max-width: 1024px) 100vw, 380px" />
              <div className="absolute left-3 top-3 flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3 py-1 text-[11px] font-bold text-white shadow-[0_4px_12px_rgba(10,10,10,0.35)]"><CheckCircle2 className="h-3.5 w-3.5" />{t.bookingForm.selected}</span>
              </div>
              <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
                <span className="rounded-full border border-gold/40 bg-black/75 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-gold-lift backdrop-blur-md">
                  {labels.category(vehicle.category.name)}
                </span>
                <span className="rounded-full bg-black/60 px-2.5 py-1 text-[10.5px] font-semibold text-white backdrop-blur-md">{vehicle.year}</span>
              </div>
            </div>
            <div className="p-4">
              <h2 className="font-heading text-vehicle font-bold tracking-heading text-foreground">{vehicle.brand} {vehicle.model}</h2>
              <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-foreground-soft"><Settings2 className="h-3 w-3" />{labels.trans(vehicle.transmission)}</span>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-foreground-soft"><Fuel className="h-3 w-3" />{locale === "fr" ? vehicle.fuelType : labels.fuel(vehicle.fuelType)}</span>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-foreground-soft"><Users className="h-3 w-3" />{labels.seats(vehicle.seats)}</span>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-foreground-soft"><Car className="h-3 w-3" />{labels.color(vehicle.color) || "Premium"}</span>
              </div>
            </div>
          </div>

          {/* Prix transparent — logique exacte existante */}
          <div className="overflow-hidden rounded-2xl border border-gold/30 bg-surface shadow-soft">
            <div className="flex items-center justify-between border-b border-border bg-surface-muted px-5 py-3">
              <p className="inline-flex items-center gap-2 font-sans text-[12px] font-bold uppercase tracking-[0.12em] text-foreground"><ReceiptText className="h-4 w-4 text-ink" />{t.bookingForm.priceSummary}</p>
              {checking ? (<span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-foreground-faint"><span className="h-3 w-3 animate-spin rounded-full border-[1.5px] border-ink/50 border-t-transparent" aria-hidden="true" />{t.booking.checkAvail}</span>) : available === false ? (<Badge tone="danger" dot>{t.booking.unavailable}</Badge>) : price ? (<Badge tone="gold" dot>{price.days} {price.days > 1 ? t.booking.days : t.booking.day}</Badge>) : null}
            </div>

            {available === false ? (
              <p className="px-5 py-6 text-[13px] leading-6 text-foreground-soft">{t.booking.unavailableMsg}</p>
            ) : price ? (
              <div className="px-5 py-4">
                {/* Détail transparent */}
                <dl className="space-y-2.5 text-[13px]">
                  <div className="flex items-baseline justify-between gap-3">
                    <dt className="text-foreground-soft">{t.booking.vehicle} · {price.days} {price.days > 1 ? t.booking.days : t.booking.day}</dt>
                    <dd className="font-semibold text-foreground tnum">{formatMAD(price.subtotalHT, locale)}</dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-3">
                    <dt className="text-[12px] text-foreground-faint">{t.bookingForm.dailyRateHT}</dt>
                    <dd className="text-[12px] font-medium text-foreground-soft tnum">{formatMAD(price.dailyPriceHT, locale)} {t.common.jul}</dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-3">
                    <dt className="text-foreground-faint">{t.booking.optionsHT}</dt>
                    <dd className="font-medium text-foreground-soft tnum">{formatMAD(price.optionsHT, locale)}</dd>
                  </div>
                  {/* Réduction première réservation : elle n'apparaît que si
                      le calcul serveur porte la remise (première réservation
                      + 3 jours et plus). */}
                  {price.firstBookingDiscount && (
                    <div className="flex items-baseline justify-between gap-3">
                      <dt className="font-medium text-ok">{t.booking.discountLine}</dt>
                      <dd className="font-semibold text-ok tnum">-{formatMAD(price.firstBookingDiscountHT ?? 0, locale)}</dd>
                    </div>
                  )}
                  {selectedOptionDetails.length > 0 && (
                    <dd className="flex flex-wrap gap-1.5">
                      {selectedOptionDetails.map((o) => (<span key={o.id} className="rounded-full border border-border bg-surface-muted px-2 py-0.5 text-[11px] font-medium text-foreground-soft">{optionLabel(o.id, t)} · +{formatMAD(o.pricePerDayHT, locale)}/j</span>))}
                    </dd>
                  )}
                  <div className="flex items-baseline justify-between gap-3">
                    <dt className="text-foreground-faint">{t.bookingForm.vat} {(price.tvaRate * 100).toFixed(0)}%</dt>
                    <dd className="font-medium text-foreground-soft tnum">{formatMAD(price.tvaAmount, locale)}</dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-3 border-t border-border/80 pt-3 -mx-5 px-5 py-2 bg-surface-muted">
                    <dt className="text-[13px] font-bold uppercase tracking-[0.06em] text-foreground">{t.booking.totalTTC}</dt>
                    <dd className="flex items-baseline gap-2">
                      {price.totalTTCBeforeDiscount != null && (
                        <s className="text-[12px] font-medium text-foreground-faint tnum">{formatMAD(price.totalTTCBeforeDiscount, locale)}</s>
                      )}
                      <span className="font-sans text-[22px] font-extrabold tracking-[-0.02em] text-ink tnum">{formatMAD(price.totalTTC, locale)}</span>
                    </dd>
                  </div>
                </dl>

                <div className="mt-3.5 rounded-xl border border-border bg-surface-muted px-3.5 py-3">
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-foreground-faint"><Gauge className="h-3.5 w-3.5 text-ink" />{t.bookingForm.deposit}</p>
                  <p className="mt-1 text-[12px] leading-5 text-foreground-soft"><strong className="font-bold tabular-nums text-foreground">{formatMAD(price.depositAmount, locale)}</strong> — {t.booking.returned} · {t.bookingForm.noHiddenFees}</p>
                </div>

                <div className="mt-4 rounded-xl bg-surface-muted p-3.5">
                  <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-foreground-faint">{t.bookingForm.finalSummary}</p>
                  <div className="mt-2 space-y-1.5 text-[12px] leading-5 text-foreground-soft">
                    <p><span className="font-semibold text-foreground">{t.bookingForm.pickupLabel}</span> <span className="tnum">{formatDateDisplay(startDate)} · {startTime}</span> — {pickup}</p>
                    <p><span className="font-semibold text-foreground">{t.bookingForm.returnLabel}</span> <span className="tnum">{formatDateDisplay(endDate)} · {endTime}</span> — {dropoff}</p>
                    <p><span className="font-semibold text-foreground">{t.bookingForm.vehicleLabel}</span> {vehicle.brand} {vehicle.model} · {price.days} {t.booking.days}</p>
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

          {/* Trust */}
          <div className="hidden rounded-2xl border border-border bg-surface-muted/50 p-4 lg:block">
            <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.12em] text-foreground-faint"><ShieldCheck className="h-3.5 w-3.5 text-ok" />{t.home.guarantees}</p>
            <ul className="mt-3 space-y-2 text-[12px] leading-5 text-foreground-soft">
              <li className="flex gap-2"><CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ok" />{t.bookingForm.guarantees[0]}</li>
              <li className="flex gap-2"><CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ok" />{t.bookingForm.guarantees[1]}</li>
              <li className="flex gap-2"><CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ok" />{t.bookingForm.guarantees[2]}</li>
            </ul>
          </div>
        </div>
      </aside>
    </form>
  );
}
