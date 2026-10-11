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
import { nowTime24h } from "@/lib/fr-datetime";
import { vehicleOptions, locationAt, DEFAULT_PICKUP_INDEX, DEFAULT_DROPOFF_INDEX } from "@/lib/content";
import { useI18n } from "@/components/site/i18n-provider";
import type { PublicVehicle, PricingResult } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input, Select, FieldLabel } from "@/components/ui/input";
import { DateField, TimeField } from "@/components/ui/date-time-field";
import { Stepper } from "@/components/ui/stepper";
import { Badge } from "@/components/ui/badge";
import { VehicleImage } from "@/components/site/vehicle-card";
import { isVehicleBookable } from "@/lib/vehicle-status";

function optionLabel(id: string, t: any): string {
  const opt = vehicleOptions.find((o) => o.id === id);
  return t?.booking?.optionLabels?.[id] ?? (opt ? opt.label : id);
}

function buildISO(date: string, time: string) {
  return new Date(`${date}T${time}`).toISOString();
}

function addDays(date: Date, n: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

function toDateInput(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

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
  const { t } = useI18n();
  const router = useRouter();
  const locations = t.booking.pickupLocations;

  const [startDate, setStartDate] = useState(toDateInput(new Date()));
  const [endDate, setEndDate] = useState(toDateInput(addDays(new Date(), 2)));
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
  const [licenseCountry, setLicenseCountry] = useState("Maroc");
  const [nationality, setNationality] = useState("Marocaine");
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

  useEffect(() => {
    if (preset?.start) {
      const d = new Date(preset.start);
      setStartDate(toDateInput(d));
      setStartTime(`${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`);
    }
    if (preset?.end) {
      const d = new Date(preset.end);
      setEndDate(toDateInput(d));
      setEndTime(`${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`);
    }
  }, [preset?.start, preset?.end]);

  /* HEURE RÉELLE DU VISITEUR — semée une seule fois, à l'ouverture du
     formulaire (donc côté navigateur seulement). Les initialiseurs de
     useState restent à « 09:00 », valeur neutre identique au rendu
     serveur : le serveur tourne en UTC et une heure calculée pendant le
     rendu produirait un HTML différent du premier rendu client (erreur
     d'hydratation). Départ et retour portent la même heure : avec la
     date de retour à J+2, la période proposée fait exactement 48 h.
     Un preset (?start=…&end=…) garde la priorité et n'est jamais
     écrasé ; une heure déjà modifiée par le visiteur (touched) non
     plus ; et l'heure ne suit pas l'horloge — elle est figée à
     l'ouverture, aucun re-rendu ne la fait avancer. */
  useEffect(() => {
    if (preset?.start || preset?.end) return;
    const now = nowTime24h();
    setStartTime((v) => (touched.startTime ? v : now));
    setEndTime((v) => (touched.endTime ? v : now));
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
    if (!pickup) e.pickup = "Veuillez sélectionner un lieu de prise en charge.";
    if (!dropoff) e.dropoff = "Veuillez sélectionner un lieu de restitution.";
    if (!startDate) e.startDate = "Veuillez sélectionner une date de prise en charge.";
    if (!endDate) e.endDate = "Veuillez sélectionner une date de restitution.";
    if (!startTime) e.startTime = "Veuillez sélectionner une heure de prise en charge.";
    if (!endTime) e.endTime = "Veuillez sélectionner une heure de restitution.";
    if (startDate && endDate) {
      if (endDate < startDate) e.endDate = "La date de restitution doit être après la date de prise en charge.";
      else if (endDate === startDate && startTime && endTime && endTime <= startTime) e.endTime = "L'heure de restitution doit être après l'heure de prise en charge.";
    }
    if (!firstName.trim()) e.firstName = "Veuillez renseigner votre prénom.";
    if (!lastName.trim()) e.lastName = "Veuillez renseigner votre nom.";
    if (!phone.trim()) e.phone = "Veuillez renseigner votre numéro de téléphone.";
    return e;
  }, [pickup, dropoff, startDate, endDate, startTime, endTime, firstName, lastName, phone]);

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
        setError(data.error || "Ce véhicule n'est pas disponible sur cette période.");
      } else {
        setError(data.error || "Une erreur est survenue. Réessayez.");
      }
    } catch {
      setError("Erreur de connexion. Réessayez.");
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

  const today = toDateInput(new Date());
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
          <section key="step-lieux" aria-labelledby="step-lieux" className={stepClass("arc-step-panel rounded-3xl border border-border bg-white/[0.94] p-4 shadow-sm backdrop-blur-sm sm:p-5 lg:p-6")}>
            <h3 id="step-lieux" className="mb-4 font-display text-[15px] font-bold tracking-[-0.02em] text-foreground lg:text-base">
              Lieux de prise et restitution
            </h3>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-5">
              <div id="field-pickup" className="space-y-1.5">
                <FieldLabel className="mb-0 text-[11px] font-bold uppercase tracking-[0.14em] text-foreground">
                  Lieu de prise en charge *
                </FieldLabel>
                <div className="relative group">
                  <MapPin className="pointer-events-none absolute start-3.5 top-1/2 z-10 h-[18px] w-[18px] -translate-y-1/2 text-red" strokeWidth={2.2} aria-hidden="true" />
                  <Select
                    value={pickup}
                    onChange={(e) => { setPickup(e.target.value); setTouched((p) => ({ ...p, pickup: true })); }}
                    onBlur={() => setTouched((p) => ({ ...p, pickup: true }))}
                    aria-label={t.booking.pickup}
                    aria-invalid={!!fieldErrors.pickup && touched.pickup}
                    selectClassName={cn("h-11 rounded-xl bg-surface py-2 ps-11 pe-10 text-[14px] lg:ps-12 lg:pe-11 font-medium shadow-[inset_0_1px_0_rgba(0,0,0,0.02)] bg-white focus:border-primary focus-visible:ring-[3px] focus-visible:ring-primary/30", fieldErrors.pickup && touched.pickup ? "border-danger" : "border-border")}
                  >
                    {locations.map((l) => (<option key={l} value={l}>{l}</option>))}
                  </Select>
                </div>
                {fieldErrors.pickup && touched.pickup && <p className="flex items-center gap-1.5 text-[12px] font-medium text-danger"><AlertCircle className="h-3.5 w-3.5" />{fieldErrors.pickup}</p>}
              </div>

              <div id="field-dropoff" className="space-y-1.5">
                <FieldLabel className="mb-0 text-[11px] font-bold uppercase tracking-[0.14em] text-foreground">
                  Lieu de restitution *
                </FieldLabel>
                <div className="relative group">
                  <MapPin className="pointer-events-none absolute start-3.5 top-1/2 z-10 h-[18px] w-[18px] -translate-y-1/2 text-red" strokeWidth={2.2} aria-hidden="true" />
                  <Select
                    value={dropoff}
                    onChange={(e) => { setDropoff(e.target.value); setTouched((p) => ({ ...p, dropoff: true })); }}
                    onBlur={() => setTouched((p) => ({ ...p, dropoff: true }))}
                    aria-label={t.booking.dropoff}
                    aria-invalid={!!fieldErrors.dropoff && touched.dropoff}
                    selectClassName={cn("h-11 rounded-xl bg-surface py-2 ps-11 pe-10 text-[14px] lg:ps-12 lg:pe-11 font-medium shadow-[inset_0_1px_0_rgba(0,0,0,0.02)] bg-white focus:border-primary focus-visible:ring-[3px] focus-visible:ring-primary/30", fieldErrors.dropoff && touched.dropoff ? "border-danger" : "border-border")}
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
          <section key="step-dates" aria-labelledby="step-dates" className={stepClass("arc-step-panel rounded-3xl border border-border bg-white/[0.94] p-4 shadow-sm backdrop-blur-sm sm:p-5 lg:p-6")}>
            <div className="mb-4 flex items-center justify-between">
              <h3 id="step-dates" className="font-display text-[15px] font-bold tracking-[-0.02em] text-foreground lg:text-base">
                Dates et horaires
              </h3>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/30 bg-gold-soft/60 px-2.5 py-0.5 text-[11px] font-semibold text-gold-deep">
                <span className="h-1.5 w-1.5 rounded-full bg-gold" />
                Disponibilité en direct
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
                    <s className="font-medium opacity-75">{formatMAD(price.totalTTCBeforeDiscount)}</s>
                    <ArrowRight className="rtl-flip h-3.5 w-3.5" strokeWidth={2.2} aria-hidden="true" />
                    <span>{formatMAD(price.totalTTC)}</span>
                  </span>
                )}
              </div>
            )}
            {discountMissingLabel && (
              <p className="mb-3 flex items-center gap-1.5 rounded-xl border border-gold/30 bg-gold-soft/60 px-3.5 py-2.5 text-[12.5px] font-semibold text-gold-deep">
                <BadgePercent className="h-4 w-4 shrink-0" strokeWidth={2.2} aria-hidden="true" />
                {discountMissingLabel}
              </p>
            )}

            <div className="space-y-4 xl:grid xl:grid-cols-2 xl:gap-5 xl:space-y-0">
              {/* Prise en charge — carte alignée date + heure */}
              <div className="rounded-xl border border-border/70 bg-surface-muted/20 p-3.5 transition-colors duration-200 focus-within:border-red/40 sm:p-4 lg:p-5">
                <div className="mb-2.5 flex items-center gap-2">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-red/10 text-[11px] font-bold text-red ring-1 ring-red/20">
                    1
                  </span>
                  <p className="text-[11.5px] font-bold uppercase tracking-[0.12em] text-foreground">
                    Prise en charge
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:gap-5">
                  <div id="field-startDate" className="min-w-0 space-y-1.5">
                    <FieldLabel className="mb-0 text-[11px] font-semibold text-foreground-soft">
                      Date de prise *
                    </FieldLabel>
                    <DateField
                      value={startDate}
                      min={today}
                      onChange={(v) => { setStartDate(v); setTouched((p) => ({ ...p, startDate: true })); }}
                      onBlur={() => setTouched((p) => ({ ...p, startDate: true }))}
                      aria-label="Date de prise en charge"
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
                      Heure de prise *
                    </FieldLabel>
                    <TimeField
                      value={startTime}
                      step={900}
                      onChange={(v) => { setStartTime(v); setTouched((p) => ({ ...p, startTime: true })); }}
                      onBlur={() => setTouched((p) => ({ ...p, startTime: true }))}
                      aria-label="Heure de prise en charge"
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
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gold-soft text-[11px] font-bold text-gold-deep ring-1 ring-gold/30">
                    2
                  </span>
                  <p className="text-[11.5px] font-bold uppercase tracking-[0.12em] text-foreground">
                    Restitution
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:gap-5">
                  <div id="field-endDate" className="min-w-0 space-y-1.5">
                    <FieldLabel className="mb-0 text-[11px] font-semibold text-foreground-soft">
                      Date de retour *
                    </FieldLabel>
                    <DateField
                      value={endDate}
                      min={startDate}
                      onChange={(v) => { setEndDate(v); setTouched((p) => ({ ...p, endDate: true })); }}
                      onBlur={() => setTouched((p) => ({ ...p, endDate: true }))}
                      aria-label="Date de restitution"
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
                      Heure de retour *
                    </FieldLabel>
                    <TimeField
                      value={endTime}
                      step={900}
                      onChange={(v) => { setEndTime(v); setTouched((p) => ({ ...p, endTime: true })); }}
                      onBlur={() => setTouched((p) => ({ ...p, endTime: true }))}
                      aria-label="Heure de restitution"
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
            <section aria-labelledby="step-vehicle" className="rounded-3xl border border-border bg-white/[0.94] p-4 shadow-sm backdrop-blur-sm sm:p-5 lg:p-6">
              <div className="mb-3.5 flex items-center justify-between gap-3">
                <h3 id="step-vehicle" className="font-display text-[15px] font-bold tracking-[-0.02em] text-foreground lg:text-base">
                  Véhicule choisi
                </h3>
                <Badge tone="accent" dot>Votre choix</Badge>
              </div>

              <div className="flex gap-3.5 rounded-xl border border-border bg-surface-muted/40 p-3">
                <div className="h-20 w-28 shrink-0 overflow-hidden rounded-lg bg-surface-muted">
                  <VehicleImage vehicle={vehicle} className="h-full w-full" sizes="112px" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-foreground-faint">{vehicle.category.name} · {vehicle.year}</p>
                  <h4 className="mt-1 font-display text-[16px] font-bold leading-tight tracking-[-0.02em] text-foreground">{vehicle.brand} {vehicle.model}</h4>
                  <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-foreground-soft"><Settings2 className="h-3 w-3" />{vehicle.transmission === "automatique" ? "Automatique" : "Manuelle"}</span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-foreground-soft"><Fuel className="h-3 w-3" />{vehicle.fuelType}</span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-foreground-soft"><Users className="h-3 w-3" />{vehicle.seats} places</span>
                  </div>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-surface-muted/60 p-3 ring-1 ring-border">
                <div className="text-center">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-foreground-faint">Tarif journalier</p>
                  <p className="mt-0.5 font-display text-[14px] font-bold tnum text-foreground">{price ? formatMAD(price.dailyPriceHT) : formatMAD(vehicle.category.basePriceDay)}<span className="text-[10px] font-medium text-foreground-faint"> HT</span></p>
                </div>
                <div className="border-x border-border text-center">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-foreground-faint">Durée</p>
                  <p className="mt-0.5 font-display text-[14px] font-bold tnum text-foreground">{price ? `${price.days} j` : "—"}</p>
                </div>
                <div className="text-center">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-foreground-faint">Total TTC</p>
                  <p className="mt-0.5 font-display text-[14px] font-bold tnum text-red">{price ? formatMAD(price.totalTTC) : "—"}</p>
                </div>
              </div>
            </section>

            <section aria-labelledby="step-options" className="rounded-3xl border border-border bg-white/[0.94] p-4 shadow-sm backdrop-blur-sm sm:p-5 lg:p-6">
              <div className="mb-4 flex items-center justify-between">
                <h3 id="step-options" className="font-display text-[15px] font-bold tracking-[-0.02em] text-foreground lg:text-base">
                  Options
                </h3>
                <span className="rounded-full bg-surface-muted px-2.5 py-1 text-[11px] font-medium text-foreground-faint">Facultatif</span>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {vehicleOptions.map((o) => {
                  const active = options.includes(o.id);
                  return (
                    <button type="button" key={o.id} onClick={() => toggleOption(o.id)} aria-pressed={active} className={cn("flex min-h-[52px] items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-all duration-200 sm:px-4 lg:min-h-14 lg:px-5 lg:py-3", active ? "border-red/45 bg-red-soft shadow-[inset_0_0_0_1px_rgba(140,21,36,0.15)]" : "border-border bg-surface hover:border-border-strong")}>
                      <span className="flex min-w-0 items-center gap-3">
                        <span className={cn("flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors", active ? "border-red bg-red text-white" : "border-border-strong bg-surface")} aria-hidden="true">{active && <Check className="h-3 w-3" strokeWidth={3} />}</span>
                        <span className="min-w-0">
                          <span className={cn("block text-[13.5px] font-semibold leading-snug", active ? "text-foreground" : "text-foreground/85")}>{optionLabel(o.id, t)}</span>
                          {o.description && <span className="mt-0.5 block text-[11px] leading-snug text-foreground-faint">{o.description}</span>}
                        </span>
                      </span>
                      <span className={cn("shrink-0 rounded-full px-2 py-1 text-[11px] font-bold tabular-nums", active ? "bg-red text-white" : "bg-surface-muted text-foreground-faint")}>+{formatMAD(o.pricePerDayHT)}{t.common.jul}</span>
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
            <section key="step-infos" aria-labelledby="step-infos" className={stepClass("arc-step-panel rounded-3xl border border-border bg-white/[0.94] p-4 shadow-sm backdrop-blur-sm sm:p-5 lg:p-6")}>
              <div className="mb-5 flex items-center justify-between">
                <h3 id="step-infos" className="font-display text-[15px] font-bold tracking-[-0.02em] text-foreground lg:text-base">
                  Vos informations
                </h3>
                <span className="text-[11px] font-medium text-foreground-faint">Champs * obligatoires</span>
              </div>

              {/* Identité */}
              <div className="mb-5">
                <p className="mb-3 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-foreground-faint"><User className="h-3.5 w-3.5" />Identité</p>
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div id="field-firstName" className="space-y-1.5">
                    <FieldLabel htmlFor="bk-first-name" className="text-[13px] font-medium">Prénom *</FieldLabel>
                    <Input id="bk-first-name" value={firstName} onChange={(e) => { setFirstName(e.target.value); setTouched((p) => ({ ...p, firstName: true })); }} onBlur={() => setTouched((p) => ({ ...p, firstName: true }))} required placeholder="Youssef" autoComplete="given-name" aria-invalid={!!fieldErrors.firstName && touched.firstName} className={cn("h-11 rounded-xl py-2 text-[14px]", fieldErrors.firstName && touched.firstName ? "border-danger" : "border-border")} />
                    {fieldErrors.firstName && touched.firstName && <p className="flex items-center gap-1.5 text-[12px] font-medium text-danger"><AlertCircle className="h-3.5 w-3.5" />{fieldErrors.firstName}</p>}
                  </div>
                  <div id="field-lastName" className="space-y-1.5">
                    <FieldLabel htmlFor="bk-last-name" className="text-[13px] font-medium">Nom *</FieldLabel>
                    <Input id="bk-last-name" value={lastName} onChange={(e) => { setLastName(e.target.value); setTouched((p) => ({ ...p, lastName: true })); }} onBlur={() => setTouched((p) => ({ ...p, lastName: true }))} required placeholder="El Amrani" autoComplete="family-name" aria-invalid={!!fieldErrors.lastName && touched.lastName} className={cn("h-11 rounded-xl py-2 text-[14px]", fieldErrors.lastName && touched.lastName ? "border-danger" : "border-border")} />
                    {fieldErrors.lastName && touched.lastName && <p className="flex items-center gap-1.5 text-[12px] font-medium text-danger"><AlertCircle className="h-3.5 w-3.5" />{fieldErrors.lastName}</p>}
                  </div>
                  <div className="space-y-1.5">
                    <FieldLabel htmlFor="bk-nationality" className="text-[13px] font-medium">Nationalité</FieldLabel>
                    <Input id="bk-nationality" value={nationality} onChange={(e) => setNationality(e.target.value)} className="h-11 rounded-xl py-2 text-[14px]" />
                  </div>
                  <div className="space-y-1.5">
                    <FieldLabel htmlFor="bk-city" className="text-[13px] font-medium">Ville</FieldLabel>
                    <div className="relative">
                      <Building2 className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground-faint" />
                      <Input id="bk-city" value={city} onChange={(e) => setCity(e.target.value)} placeholder={t.booking.cityPh} autoComplete="address-level2" className="h-11 rounded-xl py-2 ps-10 text-[14px] lg:ps-11 " />
                    </div>
                  </div>
                </div>
              </div>

              {/* Contact */}
              <div className="mb-5">
                <p className="mb-3 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-foreground-faint"><Phone className="h-3.5 w-3.5" />Contact</p>
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div id="field-phone" className="space-y-1.5">
                    <FieldLabel htmlFor="bk-phone" className="text-[13px] font-medium">Téléphone *</FieldLabel>
                    <div className="relative">
                      <Phone className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground-faint" />
                      <Input id="bk-phone" type="tel" value={phone} onChange={(e) => { setPhone(e.target.value); setTouched((p) => ({ ...p, phone: true })); }} onBlur={() => setTouched((p) => ({ ...p, phone: true }))} required placeholder="+212 6 61 23 45 67" autoComplete="tel" dir="ltr" aria-invalid={!!fieldErrors.phone && touched.phone} className={cn("h-11 rounded-xl py-2 ps-10 text-[14px] lg:ps-11 rtl:lg:pe-11 tabular-nums", fieldErrors.phone && touched.phone ? "border-danger" : "border-border")} />
                    </div>
                    {fieldErrors.phone && touched.phone && <p className="flex items-center gap-1.5 text-[12px] font-medium text-danger"><AlertCircle className="h-3.5 w-3.5" />{fieldErrors.phone}</p>}
                  </div>
                  <div className="space-y-1.5">
                    <FieldLabel htmlFor="bk-email" className="text-[13px] font-medium">Email</FieldLabel>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground-faint" />
                      <Input id="bk-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="vous@email.com" autoComplete="email" dir="ltr" className="h-11 rounded-xl py-2 ps-10 text-[14px] lg:ps-11 rtl:lg:pe-11" />
                    </div>
                  </div>
                  <div className="sm:col-span-2 space-y-1.5">
                    <FieldLabel htmlFor="bk-address" className="text-[13px] font-medium">Adresse</FieldLabel>
                    <div className="relative">
                      <Home className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground-faint" />
                      <Input id="bk-address" value={address} onChange={(e) => setAddress(e.target.value)} placeholder={t.booking.addressPh} autoComplete="street-address" className="h-11 rounded-xl py-2 ps-10 text-[14px] lg:ps-11 " />
                    </div>
                  </div>
                </div>
              </div>

              {/* Documents */}
              <div>
                <p className="mb-3 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-foreground-faint"><IdCard className="h-3.5 w-3.5" />Documents</p>
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <FieldLabel htmlFor="bk-cin" className="text-[13px] font-medium">CIN</FieldLabel>
                    <Input id="bk-cin" value={cin} onChange={(e) => setCin(e.target.value)} placeholder={t.booking.cinPh} className="h-11 rounded-xl py-2 text-[14px]" />
                  </div>
                  <div className="space-y-1.5">
                    <FieldLabel htmlFor="bk-passport" className="text-[13px] font-medium">Passeport</FieldLabel>
                    <Input id="bk-passport" value={passport} onChange={(e) => setPassport(e.target.value)} placeholder={t.booking.passportPh} className="h-11 rounded-xl py-2 text-[14px]" />
                  </div>
                  <div className="space-y-1.5">
                    <FieldLabel htmlFor="bk-license" className="text-[13px] font-medium">N° permis</FieldLabel>
                    <Input id="bk-license" value={license} onChange={(e) => setLicense(e.target.value)} placeholder={t.booking.licensePh} className="h-11 rounded-xl py-2 text-[14px]" />
                  </div>
                  <div className="space-y-1.5">
                    <FieldLabel htmlFor="bk-license-country" className="text-[13px] font-medium">Pays du permis</FieldLabel>
                    <Input id="bk-license-country" value={licenseCountry} onChange={(e) => setLicenseCountry(e.target.value)} className="h-11 rounded-xl py-2 text-[14px]" />
                  </div>
                  <div className="sm:col-span-2 space-y-1.5">
                    <FieldLabel htmlFor="bk-message" className="text-[13px] font-medium">Message <span className="font-normal text-foreground-faint">— {t.booking.optional}</span></FieldLabel>
                    <div className="relative">
                      <FileText className="pointer-events-none absolute start-3.5 top-3 h-4 w-4 text-foreground-faint" />
                      <textarea id="bk-message" value={message} onChange={(e) => setMessage(e.target.value)} placeholder={t.booking.messagePh} rows={3} className="w-full min-h-[80px] rounded-xl border border-border bg-surface px-3.5 py-2.5 ps-10 text-[14px] lg:ps-11 lg:min-h-[160px] placeholder:text-foreground-faint/80 bg-white focus:border-primary focus-visible:ring-[3px] focus-visible:ring-primary/30 outline-none" />
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <section key="step-confirm" aria-labelledby="step-confirm" className={stepClass("arc-step-panel rounded-2xl border-2 border-border bg-surface p-4 sm:p-5 lg:p-6")}>
              <h3 id="step-confirm" className="font-display text-[16px] font-bold tracking-[-0.02em] text-foreground">
                Confirmation finale
              </h3>
              <p className="mt-1.5 text-[13px] leading-5 text-foreground-soft">Vérifiez votre récapitulatif avant de confirmer. Aucun frais caché.</p>

              <div className="mt-4 grid grid-cols-1 gap-3 rounded-xl bg-surface-muted/60 p-3.5 ring-1 ring-border">
                <div className="flex items-start justify-between gap-3 text-[13px]">
                  <span className="flex items-center gap-1.5 text-foreground-faint"><MapPin className="h-3.5 w-3.5" />Prise</span>
                  <span className="text-end font-medium text-foreground"><span className="tnum">{formatDateDisplay(startDate)} · {startTime}</span><br /><span className="text-[12px] text-foreground-soft">{pickup}</span></span>
                </div>
                <div className="flex items-start justify-between gap-3 border-t border-border pt-3 text-[13px]">
                  <span className="flex items-center gap-1.5 text-foreground-faint"><MapPin className="h-3.5 w-3.5" />Retour</span>
                  <span className="text-end font-medium text-foreground"><span className="tnum">{formatDateDisplay(endDate)} · {endTime}</span><br /><span className="text-[12px] text-foreground-soft">{dropoff}</span></span>
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-border pt-3 text-[13px]">
                  <span className="flex items-center gap-1.5 text-foreground-faint"><Car className="h-3.5 w-3.5" />Véhicule</span>
                  <span className="text-end font-medium text-foreground">{vehicle.brand} {vehicle.model} · {vehicle.category.name}</span>
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-border pt-3 text-[13px]">
                  <span className="flex items-center gap-1.5 text-foreground-faint"><Clock className="h-3.5 w-3.5" />Durée</span>
                  <span className="font-bold text-foreground tnum">{price ? `${price.days} ${price.days > 1 ? "jours" : "jour"}` : "—"}</span>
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
                    <span className="font-bold text-ok tnum">-{formatMAD(price.firstBookingDiscountHT ?? 0)}</span>
                  </div>
                )}
                <div className="flex items-center justify-between gap-3 border-t border-border pt-3">
                  <span className="text-[13px] font-bold uppercase tracking-[0.06em] text-foreground">Total TTC</span>
                  <span className="flex items-baseline gap-2">
                    {price?.totalTTCBeforeDiscount != null && (
                      <s className="text-[12px] font-medium text-foreground-faint tnum">{formatMAD(price.totalTTCBeforeDiscount)}</s>
                    )}
                    <span className="font-display text-[20px] font-extrabold tracking-[-0.02em] text-red tnum">{price ? formatMAD(price.totalTTC) : "—"}</span>
                  </span>
                </div>
              </div>

              <Button type="submit" variant="primary" size="lg" disabled={submitting || available === false} aria-busy={submitting || checking} className="btn-satin mt-5 h-[52px] w-full rounded-full text-[15px] font-bold tracking-[-0.01em] sm:text-[16px]">
                {submitting ? (<><Loader2 className="h-5 w-5 animate-spin" /> {t.booking.sending}</>) : available === false ? (t.booking.unavailable) : (<><ShieldCheck className="h-5 w-5" strokeWidth={2.2} />{t.booking.confirm} · {price ? formatMAD(price.totalTTC) : ""}</>)}
              </Button>

              {available === false && <p className="mt-3 text-center text-[13px] text-foreground-soft">{t.booking.unavailableMsg}</p>}
              <p className="mt-3.5 flex items-center justify-center gap-1.5 text-center text-[11px] leading-4 text-foreground-faint"><ShieldCheck className="h-3.5 w-3.5" />Paiement sécurisé · TVA 20 % détaillée · Aucun frais caché</p>
            </section>
          </div>
        )}

        {error && (
          <div role="alert" className="flex items-start gap-3 rounded-xl border border-danger-border bg-danger-bg p-3.5 text-[13.5px] font-medium text-danger">
            <TriangleAlert className="mt-0.5 h-4.5 w-4.5 shrink-0" />{error}
          </div>
        )}

        {/* ——— Navigation de l'assistant ——— */}
        <nav aria-label="Navigation du formulaire" className="flex items-stretch gap-2.5">
          {step > 0 && (
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={() => goTo(step - 1)}
              className="h-11 shrink-0 rounded-full px-5 text-[14px] font-semibold sm:h-12"
            >
              <ArrowLeft className="rtl-flip h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
              {t.booking.wizard.back}
            </Button>
          )}
          {step < lastStep && (
            <Button
              type="button"
              variant="primary"
              size="lg"
              onClick={goNext}
              className="btn-satin h-11 flex-1 rounded-full text-[14px] font-bold tracking-[-0.01em] sm:h-12 sm:text-[15px]"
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
                <span className="inline-flex items-center gap-1.5 rounded-full bg-red px-3 py-1 text-[11px] font-bold text-white shadow-[0_4px_12px_rgba(140,21,36,0.35)]"><CheckCircle2 className="h-3.5 w-3.5" />Sélectionné</span>
              </div>
              <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
                <span className="rounded-full border border-gold/40 bg-black/75 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-gold-lift backdrop-blur-md">
                  {vehicle.category.name}
                </span>
                <span className="rounded-full bg-black/60 px-2.5 py-1 text-[10.5px] font-semibold text-white backdrop-blur-md">{vehicle.year}</span>
              </div>
            </div>
            <div className="p-4">
              <h2 className="font-display text-[18px] font-bold tracking-[-0.015em] text-foreground">{vehicle.brand} {vehicle.model}</h2>
              <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-foreground-soft"><Settings2 className="h-3 w-3" />{vehicle.transmission === "automatique" ? "Automatique" : "Manuelle"}</span>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-foreground-soft"><Fuel className="h-3 w-3" />{vehicle.fuelType}</span>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-foreground-soft"><Users className="h-3 w-3" />{vehicle.seats} places</span>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-foreground-soft"><Car className="h-3 w-3" />{vehicle.color || "Premium"}</span>
              </div>
            </div>
          </div>

          {/* Prix transparent — logique exacte existante */}
          <div className="overflow-hidden rounded-2xl border border-gold/30 bg-surface shadow-soft">
            <div className="flex items-center justify-between border-b border-border bg-gradient-to-r from-surface-muted/80 to-gold-soft/40 px-5 py-3">
              <p className="inline-flex items-center gap-2 font-display text-[12px] font-bold uppercase tracking-[0.12em] text-foreground"><ReceiptText className="h-4 w-4 text-gold-deep" />Récapitulatif prix</p>
              {checking ? (<span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-foreground-faint"><span className="h-3 w-3 animate-spin rounded-full border-[1.5px] border-red/50 border-t-transparent" aria-hidden="true" />{t.booking.checkAvail}</span>) : available === false ? (<Badge tone="danger" dot>{t.booking.unavailable}</Badge>) : price ? (<Badge tone="gold" dot>{price.days} {price.days > 1 ? t.booking.days : t.booking.day}</Badge>) : null}
            </div>

            {available === false ? (
              <p className="px-5 py-6 text-[13px] leading-6 text-foreground-soft">{t.booking.unavailableMsg}</p>
            ) : price ? (
              <div className="px-5 py-4">
                {/* Détail transparent */}
                <dl className="space-y-2.5 text-[13px]">
                  <div className="flex items-baseline justify-between gap-3">
                    <dt className="text-foreground-soft">Véhicule · {price.days} {price.days > 1 ? "jours" : "jour"}</dt>
                    <dd className="font-semibold text-foreground tnum">{formatMAD(price.subtotalHT)}</dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-3">
                    <dt className="text-[12px] text-foreground-faint">Tarif journalier HT</dt>
                    <dd className="text-[12px] font-medium text-foreground-soft tnum">{formatMAD(price.dailyPriceHT)} /j</dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-3">
                    <dt className="text-foreground-faint">Options HT</dt>
                    <dd className="font-medium text-foreground-soft tnum">{formatMAD(price.optionsHT)}</dd>
                  </div>
                  {/* Réduction première réservation : elle n'apparaît que si
                      le calcul serveur porte la remise (première réservation
                      + 3 jours et plus). */}
                  {price.firstBookingDiscount && (
                    <div className="flex items-baseline justify-between gap-3">
                      <dt className="font-medium text-ok">{t.booking.discountLine}</dt>
                      <dd className="font-semibold text-ok tnum">-{formatMAD(price.firstBookingDiscountHT ?? 0)}</dd>
                    </div>
                  )}
                  {selectedOptionDetails.length > 0 && (
                    <dd className="flex flex-wrap gap-1.5">
                      {selectedOptionDetails.map((o) => (<span key={o.id} className="rounded-full border border-border bg-surface-muted px-2 py-0.5 text-[11px] font-medium text-foreground-soft">{optionLabel(o.id, t)} · +{formatMAD(o.pricePerDayHT)}/j</span>))}
                    </dd>
                  )}
                  <div className="flex items-baseline justify-between gap-3">
                    <dt className="text-foreground-faint">TVA {(price.tvaRate * 100).toFixed(0)}%</dt>
                    <dd className="font-medium text-foreground-soft tnum">{formatMAD(price.tvaAmount)}</dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-3 border-t border-border/80 pt-3 -mx-5 px-5 py-2 bg-gradient-to-r from-transparent via-gold-soft/30 to-gold-soft/50">
                    <dt className="text-[13px] font-bold uppercase tracking-[0.06em] text-foreground">Total TTC</dt>
                    <dd className="flex items-baseline gap-2">
                      {price.totalTTCBeforeDiscount != null && (
                        <s className="text-[12px] font-medium text-foreground-faint tnum">{formatMAD(price.totalTTCBeforeDiscount)}</s>
                      )}
                      <span className="font-display text-[22px] font-extrabold tracking-[-0.02em] text-red-deep tnum">{formatMAD(price.totalTTC)}</span>
                    </dd>
                  </div>
                </dl>

                <div className="mt-3.5 rounded-xl border border-border bg-surface-muted px-3.5 py-3">
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-foreground-faint"><Gauge className="h-3.5 w-3.5 text-red" />Caution</p>
                  <p className="mt-1 text-[12px] leading-5 text-foreground-soft"><strong className="font-bold tabular-nums text-foreground">{formatMAD(price.depositAmount)}</strong> — {t.booking.returned} · Aucun frais caché</p>
                </div>

                <div className="mt-4 rounded-xl bg-surface-muted p-3.5">
                  <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-foreground-faint">Résumé final</p>
                  <div className="mt-2 space-y-1.5 text-[12px] leading-5 text-foreground-soft">
                    <p><span className="font-semibold text-foreground">Prise:</span> <span className="tnum">{formatDateDisplay(startDate)} · {startTime}</span> — {pickup}</p>
                    <p><span className="font-semibold text-foreground">Retour:</span> <span className="tnum">{formatDateDisplay(endDate)} · {endTime}</span> — {dropoff}</p>
                    <p><span className="font-semibold text-foreground">Véhicule:</span> {vehicle.brand} {vehicle.model} · {price.days} jours</p>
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
            <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.12em] text-foreground-faint"><ShieldCheck className="h-3.5 w-3.5 text-ok" />Garanties</p>
            <ul className="mt-3 space-y-2 text-[12px] leading-5 text-foreground-soft">
              <li className="flex gap-2"><CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ok" />TVA 20 % détaillée, tarif transparent</li>
              <li className="flex gap-2"><CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ok" />Annulation libre 24h</li>
              <li className="flex gap-2"><CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ok" />Assistance routière 7j/7</li>
            </ul>
          </div>
        </div>
      </aside>
    </form>
  );
}
