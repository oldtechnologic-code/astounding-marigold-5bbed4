"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  MapPin,
  Loader2,
  TriangleAlert,
  Gauge,
  ReceiptText,
  Calendar,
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
import { vehicleOptions, locationAt, DEFAULT_PICKUP_INDEX, DEFAULT_DROPOFF_INDEX } from "@/lib/content";
import { useI18n } from "@/components/site/i18n-provider";
import type { PublicVehicle, PricingResult } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input, Select, FieldLabel } from "@/components/ui/input";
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

function formatDateDisplay(dateStr: string): string {
  if (!dateStr) return "—";
  const [y, m, d] = dateStr.split("-");
  return `${d}/${m}/${y}`;
}

function openNativePicker(id: string): void {
  const el = document.getElementById(id);
  if (!(el instanceof HTMLInputElement)) return;
  try {
    el.showPicker();
  } catch {
    el.focus();
  }
}

// ============================================================
// FORMULAIRE COMPLET — Mobile-first, Premium, Simple
// Séquence: 1 Lieu prise 2 Lieu retour 3 Date prise 4 Date retour 5 Heure prise 24h 6 Heure retour 24h 7 Véhicule 8 Infos client 9 Récap prix 10 Confirmation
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
        const res = await fetch(`/api/public/availability?vehicleId=${vehicle.id}&startDate=${encodeURIComponent(startISO)}&endDate=${encodeURIComponent(endISO)}&options=${encodeURIComponent(opts)}`);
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setTouched({ pickup: true, dropoff: true, startDate: true, endDate: true, startTime: true, endTime: true, firstName: true, lastName: true, phone: true });

    if (Object.keys(fieldErrors).length > 0) {
      const firstKey = Object.keys(fieldErrors)[0];
      setError(fieldErrors[firstKey]);
      document.getElementById(`field-${firstKey}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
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

  const today = toDateInput(new Date());

  return (
    <form onSubmit={handleSubmit} data-arc-console="" className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-10">
      <div className="min-w-0 space-y-8">
        {/* Barre de progression — 10 étapes logiques */}
        <div className="overflow-x-auto hide-scrollbar">
          <ol className="flex min-w-max items-center gap-1.5 pb-1 text-[10px] font-semibold uppercase tracking-[0.08em] sm:gap-2">
            {[
              { n: 1, label: "Prise", done: !!pickup },
              { n: 2, label: "Retour", done: !!dropoff },
              { n: 3, label: "Date prise", done: !!startDate },
              { n: 4, label: "Date retour", done: !!endDate },
              { n: 5, label: "Heure prise", done: !!startTime },
              { n: 6, label: "Heure retour", done: !!endTime },
              { n: 7, label: "Véhicule", done: true },
              { n: 8, label: "Infos", done: !!firstName && !!lastName && !!phone },
              { n: 9, label: "Récap", done: !!price },
              { n: 10, label: "Confirmer", done: false },
            ].map((s, idx, arr) => (
              <li key={s.n} className="flex items-center gap-1.5 sm:gap-2">
                <span className={cn("flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold transition-colors", s.done ? "bg-red text-white" : "border border-border bg-surface text-foreground-faint", s.n === 8 && !s.done ? "border-red/40 bg-red-soft text-red" : "")}>{s.done ? <Check className="h-3.5 w-3.5" strokeWidth={2.5} /> : s.n}</span>
                <span className={cn("whitespace-nowrap", s.done ? "text-foreground" : "text-foreground-faint")}>{s.label}</span>
                {idx < arr.length - 1 && <span className="mx-1 h-px w-3 bg-border-strong sm:w-4" aria-hidden="true" />}
              </li>
            ))}
          </ol>
        </div>

        {/* ——— ÉTAPE 1 & 2: Lieux ——— */}
        <section aria-labelledby="step-lieux" className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
          <div className="mb-5 flex items-center justify-between">
            <h3 id="step-lieux" className="flex items-center gap-2.5 font-display text-[15px] font-bold tracking-[-0.02em] text-foreground">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ink text-[11px] font-bold text-white">1-2</span>
              Lieux de prise et restitution
            </h3>
            <span className="text-[11px] font-medium text-foreground-faint">Étapes 1 & 2</span>
          </div>

          <div className="grid grid-cols-1 gap-5">
            <div id="field-pickup" className="space-y-2.5">
              <FieldLabel className="mb-0 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-foreground">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-red-soft text-[10px] font-bold text-red">1</span>
                Lieu de prise en charge *
              </FieldLabel>
              <div className="relative group">
                <MapPin className="pointer-events-none absolute left-3.5 top-1/2 z-10 h-[18px] w-[18px] -translate-y-1/2 text-red" strokeWidth={2.2} aria-hidden="true" />
                <Select
                  value={pickup}
                  onChange={(e) => { setPickup(e.target.value); setTouched((p) => ({ ...p, pickup: true })); }}
                  onBlur={() => setTouched((p) => ({ ...p, pickup: true }))}
                  aria-label={t.booking.pickup}
                  aria-invalid={!!fieldErrors.pickup && touched.pickup}
                  selectClassName={cn("h-[52px] rounded-xl bg-white pl-11 pr-10 text-[14px] font-medium shadow-[inset_0_1px_0_rgba(0,0,0,0.02)] focus:border-red/50 focus:ring-[3px] focus:ring-red/10", fieldErrors.pickup && touched.pickup ? "border-danger" : "border-border")}
                >
                  {locations.map((l) => (<option key={l} value={l}>{l}</option>))}
                </Select>
              </div>
              {fieldErrors.pickup && touched.pickup && <p className="flex items-center gap-1.5 text-[12px] font-medium text-danger"><AlertCircle className="h-3.5 w-3.5" />{fieldErrors.pickup}</p>}
            </div>

            <div id="field-dropoff" className="space-y-2.5">
              <FieldLabel className="mb-0 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-foreground">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-red-soft text-[10px] font-bold text-red">2</span>
                Lieu de restitution *
              </FieldLabel>
              <div className="relative group">
                <MapPin className="pointer-events-none absolute left-3.5 top-1/2 z-10 h-[18px] w-[18px] -translate-y-1/2 text-red" strokeWidth={2.2} aria-hidden="true" />
                <Select
                  value={dropoff}
                  onChange={(e) => { setDropoff(e.target.value); setTouched((p) => ({ ...p, dropoff: true })); }}
                  onBlur={() => setTouched((p) => ({ ...p, dropoff: true }))}
                  aria-label={t.booking.dropoff}
                  aria-invalid={!!fieldErrors.dropoff && touched.dropoff}
                  selectClassName={cn("h-[52px] rounded-xl bg-white pl-11 pr-10 text-[14px] font-medium shadow-[inset_0_1px_0_rgba(0,0,0,0.02)] focus:border-red/50 focus:ring-[3px] focus:ring-red/10", fieldErrors.dropoff && touched.dropoff ? "border-danger" : "border-border")}
                >
                  {locations.map((l) => (<option key={l} value={l}>{l}</option>))}
                </Select>
              </div>
              {fieldErrors.dropoff && touched.dropoff && <p className="flex items-center gap-1.5 text-[12px] font-medium text-danger"><AlertCircle className="h-3.5 w-3.5" />{fieldErrors.dropoff}</p>}
            </div>
          </div>
        </section>

        {/* ——— ÉTAPE 3 & 4: Dates ——— */}
        <section aria-labelledby="step-dates" className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
          <div className="mb-5 flex items-center justify-between">
            <h3 id="step-dates" className="flex items-center gap-2.5 font-display text-[15px] font-bold tracking-[-0.02em] text-foreground">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ink text-[11px] font-bold text-white">3-4</span>
              Dates
            </h3>
            <span className="text-[11px] font-medium text-foreground-faint">Étapes 3 & 4</span>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div id="field-startDate" className="space-y-2.5">
              <FieldLabel className="mb-0 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-foreground">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-red-soft text-[10px] font-bold text-red">3</span>
                Date de prise *
              </FieldLabel>
              <div className="relative group">
                <button type="button" onClick={() => openNativePicker("bk-start-date")} tabIndex={-1} className="absolute inset-y-0 left-0 z-10 flex w-11 items-center justify-center text-red"><Calendar className="h-[18px] w-[18px]" strokeWidth={2.2} /></button>
                <Input id="bk-start-date" type="date" value={startDate} min={today} onChange={(e) => { setStartDate(e.target.value); setTouched((p) => ({ ...p, startDate: true })); }} onBlur={() => setTouched((p) => ({ ...p, startDate: true }))} aria-invalid={!!fieldErrors.startDate && touched.startDate} className={cn("h-[52px] rounded-xl bg-white pl-11 pr-3 text-[14px] font-medium", fieldErrors.startDate && touched.startDate ? "border-danger" : "border-border")} />
              </div>
              {fieldErrors.startDate && touched.startDate && <p className="flex items-center gap-1.5 text-[12px] font-medium text-danger"><AlertCircle className="h-3.5 w-3.5" />{fieldErrors.startDate}</p>}
            </div>

            <div id="field-endDate" className="space-y-2.5">
              <FieldLabel className="mb-0 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-foreground">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-red-soft text-[10px] font-bold text-red">4</span>
                Date de retour *
              </FieldLabel>
              <div className="relative group">
                <button type="button" onClick={() => openNativePicker("bk-end-date")} tabIndex={-1} className="absolute inset-y-0 left-0 z-10 flex w-11 items-center justify-center text-red"><Calendar className="h-[18px] w-[18px]" strokeWidth={2.2} /></button>
                <Input id="bk-end-date" type="date" value={endDate} min={startDate} onChange={(e) => { setEndDate(e.target.value); setTouched((p) => ({ ...p, endDate: true })); }} onBlur={() => setTouched((p) => ({ ...p, endDate: true }))} aria-invalid={!!fieldErrors.endDate && touched.endDate} className={cn("h-[52px] rounded-xl bg-white pl-11 pr-3 text-[14px] font-medium", fieldErrors.endDate && touched.endDate ? "border-danger" : "border-border")} />
              </div>
              {fieldErrors.endDate && touched.endDate && <p className="flex items-center gap-1.5 text-[12px] font-medium text-danger"><AlertCircle className="h-3.5 w-3.5" />{fieldErrors.endDate}</p>}
            </div>
          </div>
        </section>

        {/* ——— ÉTAPE 5 & 6: Horaires 24h ——— */}
        <section aria-labelledby="step-times" className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
          <div className="mb-5 flex items-center justify-between">
            <h3 id="step-times" className="flex items-center gap-2.5 font-display text-[15px] font-bold tracking-[-0.02em] text-foreground">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ink text-[11px] font-bold text-white">5-6</span>
              Horaires — format 24h
            </h3>
            <span className="text-[11px] font-medium text-foreground-faint">Étapes 5 & 6</span>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div id="field-startTime" className="space-y-2.5">
              <FieldLabel className="mb-0 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-foreground">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-red-soft text-[10px] font-bold text-red">5</span>
                Heure de prise * <span className="normal-case tracking-normal text-foreground-faint">(24h)</span>
              </FieldLabel>
              <div className="relative group">
                <button type="button" onClick={() => openNativePicker("bk-start-time")} tabIndex={-1} className="absolute inset-y-0 left-0 z-10 flex w-11 items-center justify-center text-red"><Clock className="h-[18px] w-[18px]" strokeWidth={2.2} /></button>
                <Input id="bk-start-time" type="time" step={900} value={startTime} onChange={(e) => { setStartTime(e.target.value); setTouched((p) => ({ ...p, startTime: true })); }} onBlur={() => setTouched((p) => ({ ...p, startTime: true }))} aria-invalid={!!fieldErrors.startTime && touched.startTime} className={cn("h-[52px] rounded-xl bg-white pl-11 pr-3 text-[14px] font-medium tabular-nums", fieldErrors.startTime && touched.startTime ? "border-danger" : "border-border")} />
              </div>
              <p className="text-[11px] text-foreground-faint">Ex: 09:00, 13:30, 18:45, 23:00 — pas AM/PM</p>
              {fieldErrors.startTime && touched.startTime && <p className="flex items-center gap-1.5 text-[12px] font-medium text-danger"><AlertCircle className="h-3.5 w-3.5" />{fieldErrors.startTime}</p>}
            </div>

            <div id="field-endTime" className="space-y-2.5">
              <FieldLabel className="mb-0 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-foreground">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-red-soft text-[10px] font-bold text-red">6</span>
                Heure de retour * <span className="normal-case tracking-normal text-foreground-faint">(24h)</span>
              </FieldLabel>
              <div className="relative group">
                <button type="button" onClick={() => openNativePicker("bk-end-time")} tabIndex={-1} className="absolute inset-y-0 left-0 z-10 flex w-11 items-center justify-center text-red"><Clock className="h-[18px] w-[18px]" strokeWidth={2.2} /></button>
                <Input id="bk-end-time" type="time" step={900} value={endTime} onChange={(e) => { setEndTime(e.target.value); setTouched((p) => ({ ...p, endTime: true })); }} onBlur={() => setTouched((p) => ({ ...p, endTime: true }))} aria-invalid={!!fieldErrors.endTime && touched.endTime} className={cn("h-[52px] rounded-xl bg-white pl-11 pr-3 text-[14px] font-medium tabular-nums", fieldErrors.endTime && touched.endTime ? "border-danger" : "border-border")} />
              </div>
              <p className="text-[11px] text-foreground-faint">Ex: 09:00, 13:30, 18:45, 23:00 — pas AM/PM</p>
              {fieldErrors.endTime && touched.endTime && <p className="flex items-center gap-1.5 text-[12px] font-medium text-danger"><AlertCircle className="h-3.5 w-3.5" />{fieldErrors.endTime}</p>}
            </div>
          </div>
        </section>

        {/* ——— ÉTAPE 7: Véhicule choisi ——— */}
        <section aria-labelledby="step-vehicle" className="rounded-2xl border-2 border-red/20 bg-red/[0.02] p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <h3 id="step-vehicle" className="flex items-center gap-2.5 font-display text-[15px] font-bold tracking-[-0.02em] text-foreground">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-red text-[11px] font-bold text-white"><Check className="h-4 w-4" strokeWidth={2.5} /></span>
              Véhicule choisi
            </h3>
            <Badge tone="success" dot>Votre choix</Badge>
          </div>

          <div className="flex gap-4 rounded-xl border border-border bg-white p-3">
            <div className="h-20 w-28 shrink-0 overflow-hidden rounded-lg bg-surface-muted">
              <VehicleImage vehicle={vehicle} className="h-full w-full" sizes="112px" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-foreground-faint">{vehicle.category.name} · {vehicle.year}</p>
              <h4 className="mt-1 font-display text-[16px] font-bold leading-tight tracking-[-0.02em] text-foreground">{vehicle.brand} {vehicle.model}</h4>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-full bg-surface-muted px-2 py-0.5 text-[11px] font-medium text-foreground-soft"><Settings2 className="h-3 w-3" />{vehicle.transmission === "automatique" ? "Automatique" : "Manuelle"}</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-surface-muted px-2 py-0.5 text-[11px] font-medium text-foreground-soft"><Fuel className="h-3 w-3" />{vehicle.fuelType}</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-surface-muted px-2 py-0.5 text-[11px] font-medium text-foreground-soft"><Users className="h-3 w-3" />{vehicle.seats} places</span>
              </div>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-white p-3 ring-1 ring-border">
            <div className="text-center">
              <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-foreground-faint">Tarif journalier</p>
              <p className="mt-1 font-display text-[14px] font-bold tnum text-foreground">{price ? formatMAD(price.dailyPriceHT) : formatMAD(vehicle.category.basePriceDay)}<span className="text-[10px] font-medium text-foreground-faint"> HT</span></p>
            </div>
            <div className="border-x border-border text-center">
              <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-foreground-faint">Durée</p>
              <p className="mt-1 font-display text-[14px] font-bold tnum text-foreground">{price ? `${price.days} j` : "—"}</p>
            </div>
            <div className="text-center">
              <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-foreground-faint">Total TTC</p>
              <p className="mt-1 font-display text-[14px] font-bold tnum text-red">{price ? formatMAD(price.totalTTC) : "—"}</p>
            </div>
          </div>
        </section>

        {/* ——— ÉTAPE 8: Options ——— */}
        <section aria-labelledby="step-options" className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
          <div className="mb-5 flex items-center justify-between">
            <h3 id="step-options" className="flex items-center gap-2.5 font-display text-[15px] font-bold tracking-[-0.02em] text-foreground">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ink text-[11px] font-bold text-white">8</span>
              Options
            </h3>
            <span className="rounded-full bg-surface-muted px-2.5 py-1 text-[11px] font-medium text-foreground-faint">Facultatif</span>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {vehicleOptions.map((o) => {
              const active = options.includes(o.id);
              return (
                <button type="button" key={o.id} onClick={() => toggleOption(o.id)} aria-pressed={active} className={cn("flex min-h-[56px] items-center justify-between gap-3 rounded-xl border px-3.5 py-3 text-left transition-all duration-200 sm:px-4", active ? "border-red/45 bg-red/[0.045] shadow-[inset_0_0_0_1px_rgba(200,16,30,0.15)]" : "border-border bg-white hover:border-border-strong")}>
                  <span className="flex min-w-0 items-center gap-3">
                    <span className={cn("flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors", active ? "border-red bg-red text-white" : "border-border-strong bg-white")} aria-hidden="true">{active && <Check className="h-3 w-3" strokeWidth={3} />}</span>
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

        {/* ——— ÉTAPE 9: Informations client ——— */}
        <section aria-labelledby="step-infos" className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
          <div className="mb-6 flex items-center justify-between">
            <h3 id="step-infos" className="flex items-center gap-2.5 font-display text-[15px] font-bold tracking-[-0.02em] text-foreground">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ink text-[11px] font-bold text-white">9</span>
              Vos informations
            </h3>
            <span className="text-[11px] font-medium text-foreground-faint">Étape 8 · obligatoire *</span>
          </div>

          {/* Identité */}
          <div className="mb-6">
            <p className="mb-3 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-foreground-faint"><User className="h-3.5 w-3.5" />Identité</p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div id="field-firstName" className="space-y-2">
                <FieldLabel htmlFor="bk-first-name" className="text-[13px] font-medium">Prénom *</FieldLabel>
                <Input id="bk-first-name" value={firstName} onChange={(e) => { setFirstName(e.target.value); setTouched((p) => ({ ...p, firstName: true })); }} onBlur={() => setTouched((p) => ({ ...p, firstName: true }))} required placeholder="Youssef" autoComplete="given-name" aria-invalid={!!fieldErrors.firstName && touched.firstName} className={cn("h-[48px] rounded-xl text-[14px]", fieldErrors.firstName && touched.firstName ? "border-danger" : "border-border")} />
                {fieldErrors.firstName && touched.firstName && <p className="flex items-center gap-1.5 text-[12px] font-medium text-danger"><AlertCircle className="h-3.5 w-3.5" />{fieldErrors.firstName}</p>}
              </div>
              <div id="field-lastName" className="space-y-2">
                <FieldLabel htmlFor="bk-last-name" className="text-[13px] font-medium">Nom *</FieldLabel>
                <Input id="bk-last-name" value={lastName} onChange={(e) => { setLastName(e.target.value); setTouched((p) => ({ ...p, lastName: true })); }} onBlur={() => setTouched((p) => ({ ...p, lastName: true }))} required placeholder="El Amrani" autoComplete="family-name" aria-invalid={!!fieldErrors.lastName && touched.lastName} className={cn("h-[48px] rounded-xl text-[14px]", fieldErrors.lastName && touched.lastName ? "border-danger" : "border-border")} />
                {fieldErrors.lastName && touched.lastName && <p className="flex items-center gap-1.5 text-[12px] font-medium text-danger"><AlertCircle className="h-3.5 w-3.5" />{fieldErrors.lastName}</p>}
              </div>
              <div className="space-y-2">
                <FieldLabel htmlFor="bk-nationality" className="text-[13px] font-medium">Nationalité</FieldLabel>
                <Input id="bk-nationality" value={nationality} onChange={(e) => setNationality(e.target.value)} className="h-[48px] rounded-xl text-[14px]" />
              </div>
              <div className="space-y-2">
                <FieldLabel htmlFor="bk-city" className="text-[13px] font-medium">Ville</FieldLabel>
                <div className="relative">
                  <Building2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground-faint" />
                  <Input id="bk-city" value={city} onChange={(e) => setCity(e.target.value)} placeholder={t.booking.cityPh} autoComplete="address-level2" className="h-[48px] rounded-xl pl-10 text-[14px]" />
                </div>
              </div>
            </div>
          </div>

          {/* Contact */}
          <div className="mb-6">
            <p className="mb-3 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-foreground-faint"><Phone className="h-3.5 w-3.5" />Contact</p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div id="field-phone" className="space-y-2">
                <FieldLabel htmlFor="bk-phone" className="text-[13px] font-medium">Téléphone *</FieldLabel>
                <div className="relative">
                  <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground-faint" />
                  <Input id="bk-phone" type="tel" value={phone} onChange={(e) => { setPhone(e.target.value); setTouched((p) => ({ ...p, phone: true })); }} onBlur={() => setTouched((p) => ({ ...p, phone: true }))} required placeholder="+212 6 61 23 45 67" autoComplete="tel" dir="ltr" aria-invalid={!!fieldErrors.phone && touched.phone} className={cn("h-[48px] rounded-xl pl-10 text-[14px] tabular-nums", fieldErrors.phone && touched.phone ? "border-danger" : "border-border")} />
                </div>
                {fieldErrors.phone && touched.phone && <p className="flex items-center gap-1.5 text-[12px] font-medium text-danger"><AlertCircle className="h-3.5 w-3.5" />{fieldErrors.phone}</p>}
              </div>
              <div className="space-y-2">
                <FieldLabel htmlFor="bk-email" className="text-[13px] font-medium">Email</FieldLabel>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground-faint" />
                  <Input id="bk-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="vous@email.com" autoComplete="email" dir="ltr" className="h-[48px] rounded-xl pl-10 text-[14px]" />
                </div>
              </div>
              <div className="sm:col-span-2 space-y-2">
                <FieldLabel htmlFor="bk-address" className="text-[13px] font-medium">Adresse</FieldLabel>
                <div className="relative">
                  <Home className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground-faint" />
                  <Input id="bk-address" value={address} onChange={(e) => setAddress(e.target.value)} placeholder={t.booking.addressPh} autoComplete="street-address" className="h-[48px] rounded-xl pl-10 text-[14px]" />
                </div>
              </div>
            </div>
          </div>

          {/* Documents */}
          <div>
            <p className="mb-3 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-foreground-faint"><IdCard className="h-3.5 w-3.5" />Documents</p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <FieldLabel htmlFor="bk-cin" className="text-[13px] font-medium">CIN</FieldLabel>
                <Input id="bk-cin" value={cin} onChange={(e) => setCin(e.target.value)} placeholder={t.booking.cinPh} className="h-[48px] rounded-xl text-[14px]" />
              </div>
              <div className="space-y-2">
                <FieldLabel htmlFor="bk-passport" className="text-[13px] font-medium">Passeport</FieldLabel>
                <Input id="bk-passport" value={passport} onChange={(e) => setPassport(e.target.value)} placeholder={t.booking.passportPh} className="h-[48px] rounded-xl text-[14px]" />
              </div>
              <div className="space-y-2">
                <FieldLabel htmlFor="bk-license" className="text-[13px] font-medium">N° permis</FieldLabel>
                <Input id="bk-license" value={license} onChange={(e) => setLicense(e.target.value)} placeholder={t.booking.licensePh} className="h-[48px] rounded-xl text-[14px]" />
              </div>
              <div className="space-y-2">
                <FieldLabel htmlFor="bk-license-country" className="text-[13px] font-medium">Pays du permis</FieldLabel>
                <Input id="bk-license-country" value={licenseCountry} onChange={(e) => setLicenseCountry(e.target.value)} className="h-[48px] rounded-xl text-[14px]" />
              </div>
              <div className="sm:col-span-2 space-y-2">
                <FieldLabel htmlFor="bk-message" className="text-[13px] font-medium">Message <span className="font-normal text-foreground-faint">— {t.booking.optional}</span></FieldLabel>
                <div className="relative">
                  <FileText className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-foreground-faint" />
                  <textarea id="bk-message" value={message} onChange={(e) => setMessage(e.target.value)} placeholder={t.booking.messagePh} rows={3} className="w-full min-h-[88px] rounded-xl border border-border bg-white px-3.5 py-3 pl-10 text-[14px] placeholder:text-foreground-faint/80 focus:border-red/60 focus:ring-[3px] focus:ring-red/12 outline-none" />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ——— ÉTAPE 10: Récap final + Confirmation ——— */}
        <section aria-labelledby="step-confirm" className="rounded-2xl border-2 border-ink bg-ink p-5 text-ivory sm:p-6">
          <h3 id="step-confirm" className="flex items-center gap-2.5 font-display text-[16px] font-bold tracking-[-0.02em] text-white">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-red text-[11px] font-bold text-white">10</span>
            Confirmation finale
          </h3>
          <p className="mt-2 text-[13px] leading-5 text-on-night-soft">Vérifiez votre récapitulatif avant de confirmer. Aucun frais caché.</p>

          <div className="mt-5 grid grid-cols-1 gap-3 rounded-xl bg-white/[0.06] p-4 ring-1 ring-white/10">
            <div className="flex items-start justify-between gap-3 text-[13px]">
              <span className="flex items-center gap-1.5 text-on-night-faint"><MapPin className="h-3.5 w-3.5" />Prise</span>
              <span className="text-right font-medium text-ivory">{formatDateDisplay(startDate)} · {startTime}<br /><span className="text-[12px] text-on-night-soft">{pickup}</span></span>
            </div>
            <div className="flex items-start justify-between gap-3 border-t border-white/10 pt-3 text-[13px]">
              <span className="flex items-center gap-1.5 text-on-night-faint"><MapPin className="h-3.5 w-3.5" />Retour</span>
              <span className="text-right font-medium text-ivory">{formatDateDisplay(endDate)} · {endTime}<br /><span className="text-[12px] text-on-night-soft">{dropoff}</span></span>
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-white/10 pt-3 text-[13px]">
              <span className="flex items-center gap-1.5 text-on-night-faint"><Car className="h-3.5 w-3.5" />Véhicule</span>
              <span className="font-medium text-ivory">{vehicle.brand} {vehicle.model} · {vehicle.category.name}</span>
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-white/10 pt-3 text-[13px]">
              <span className="flex items-center gap-1.5 text-on-night-faint"><Clock className="h-3.5 w-3.5" />Durée</span>
              <span className="font-bold text-ivory tnum">{price ? `${price.days} ${price.days > 1 ? "jours" : "jour"}` : "—"}</span>
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-white/10 pt-3">
              <span className="text-[13px] font-bold uppercase tracking-[0.06em] text-white">Total TTC</span>
              <span className="font-display text-[20px] font-extrabold tracking-[-0.02em] text-white tnum">{price ? formatMAD(price.totalTTC) : "—"}</span>
            </div>
          </div>

          {error && (
            <div role="alert" className="mt-5 flex items-start gap-3 rounded-xl border border-red/30 bg-red/10 p-4 text-[13.5px] font-medium text-red-lift">
              <TriangleAlert className="mt-0.5 h-4.5 w-4.5 shrink-0" />{error}
            </div>
          )}

          <Button type="submit" variant="primary" size="lg" disabled={submitting || available === false} aria-busy={submitting || checking} className="mt-6 h-[56px] w-full rounded-full bg-red text-[15px] font-bold tracking-[-0.01em] shadow-[0_10px_24px_-8px_rgba(250,0,11,0.6)] hover:bg-red-deep active:scale-[0.98] sm:text-[16px]">
            {submitting ? (<><Loader2 className="h-5 w-5 animate-spin" /> {t.booking.sending}</>) : available === false ? (t.booking.unavailable) : (<><ShieldCheck className="h-5 w-5" strokeWidth={2.2} />{t.booking.confirm} · {price ? formatMAD(price.totalTTC) : ""}</>)}
          </Button>

          {available === false && <p className="mt-3 text-center text-[13px] text-on-night-soft">{t.booking.unavailableMsg}</p>}
          <p className="mt-4 flex items-center justify-center gap-1.5 text-center text-[11px] leading-4 text-on-night-faint"><ShieldCheck className="h-3.5 w-3.5" />Paiement sécurisé · TVA 20 % détaillée · Aucun frais caché</p>
        </section>
      </div>

      {/* ——— Rail latéral: véhicule + prix transparent ——— */}
      <aside className="order-first space-y-5 lg:order-none">
        <div className="lg:sticky lg:top-24 lg:space-y-5">
          {/* Véhicule — état sélectionné clair */}
          <div className="overflow-hidden rounded-2xl border-2 border-red/20 bg-white shadow-soft">
            <div className="relative">
              <VehicleImage vehicle={vehicle} className="aspect-[16/10] w-full" sizes="(max-width: 1024px) 100vw, 380px" />
              <div className="absolute left-3 top-3 flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-red px-3 py-1 text-[11px] font-bold text-white shadow-[0_4px_12px_rgba(221,10,17,0.4)]"><CheckCircle2 className="h-3.5 w-3.5" />Sélectionné</span>
              </div>
              <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
                <span className="rounded-full bg-black/60 px-2.5 py-1 text-[10.5px] font-semibold text-white backdrop-blur-md">{vehicle.category.name}</span>
                <span className="rounded-full bg-black/60 px-2.5 py-1 text-[10.5px] font-semibold text-white backdrop-blur-md">{vehicle.year}</span>
              </div>
            </div>
            <div className="p-4">
              <h2 className="font-display text-[18px] font-bold tracking-[-0.015em] text-foreground">{vehicle.brand} {vehicle.model}</h2>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-full bg-surface-muted px-2.5 py-1 text-[11px] font-medium text-foreground-soft"><Settings2 className="h-3 w-3" />{vehicle.transmission === "automatique" ? "Automatique" : "Manuelle"}</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-surface-muted px-2.5 py-1 text-[11px] font-medium text-foreground-soft"><Fuel className="h-3 w-3" />{vehicle.fuelType}</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-surface-muted px-2.5 py-1 text-[11px] font-medium text-foreground-soft"><Users className="h-3 w-3" />{vehicle.seats} places</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-surface-muted px-2.5 py-1 text-[11px] font-medium text-foreground-soft"><Car className="h-3 w-3" />{vehicle.color || "Premium"}</span>
              </div>
            </div>
          </div>

          {/* Prix transparent — logique exacte existante */}
          <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-soft">
            <div className="flex items-center justify-between border-b border-border bg-warm-white px-5 py-3.5">
              <p className="inline-flex items-center gap-2 font-display text-[12px] font-bold uppercase tracking-[0.12em] text-foreground"><ReceiptText className="h-4 w-4 text-foreground-faint" />Récapitulatif prix</p>
              {checking ? (<span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-foreground-faint"><span className="h-3 w-3 animate-spin rounded-full border-[1.5px] border-red/50 border-t-transparent" aria-hidden="true" />{t.booking.checkAvail}</span>) : available === false ? (<Badge tone="danger" dot>{t.booking.unavailable}</Badge>) : price ? (<Badge tone="success" dot>{price.days} {price.days > 1 ? t.booking.days : t.booking.day}</Badge>) : null}
            </div>

            {available === false ? (
              <p className="px-5 py-6 text-[13px] leading-6 text-foreground-soft">{t.booking.unavailableMsg}</p>
            ) : price ? (
              <div className="px-5 py-5">
                {/* Détail transparent */}
                <dl className="space-y-3 text-[13px]">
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
                  {selectedOptionDetails.length > 0 && (
                    <dd className="flex flex-wrap gap-1.5">
                      {selectedOptionDetails.map((o) => (<span key={o.id} className="rounded-full border border-border bg-warm-white px-2 py-0.5 text-[11px] font-medium text-foreground-soft">{optionLabel(o.id, t)} · +{formatMAD(o.pricePerDayHT)}/j</span>))}
                    </dd>
                  )}
                  <div className="flex items-baseline justify-between gap-3">
                    <dt className="text-foreground-faint">TVA {(price.tvaRate * 100).toFixed(0)}%</dt>
                    <dd className="font-medium text-foreground-soft tnum">{formatMAD(price.tvaAmount)}</dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-3 border-t border-border pt-3">
                    <dt className="text-[13px] font-bold uppercase tracking-[0.06em] text-foreground">Total TTC</dt>
                    <dd className="font-display text-[22px] font-extrabold tracking-[-0.02em] text-red tnum">{formatMAD(price.totalTTC)}</dd>
                  </div>
                </dl>

                <div className="mt-4 rounded-xl bg-amber-bg px-3.5 py-3 ring-1 ring-amber-border">
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-amber"><Gauge className="h-3.5 w-3.5" />Caution</p>
                  <p className="mt-1 text-[12px] leading-5 text-amber"><strong className="font-bold tabular-nums">{formatMAD(price.depositAmount)}</strong> — {t.booking.returned} · Aucun frais caché</p>
                </div>

                <div className="mt-5 rounded-xl bg-surface-muted p-3.5">
                  <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-foreground-faint">Résumé final</p>
                  <div className="mt-2 space-y-1.5 text-[12px] leading-5 text-foreground-soft">
                    <p><span className="font-semibold text-foreground">Prise:</span> {formatDateDisplay(startDate)} · {startTime} — {pickup}</p>
                    <p><span className="font-semibold text-foreground">Retour:</span> {formatDateDisplay(endDate)} · {endTime} — {dropoff}</p>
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
          <div className="hidden rounded-2xl border border-border bg-warm-white p-4 lg:block">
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
