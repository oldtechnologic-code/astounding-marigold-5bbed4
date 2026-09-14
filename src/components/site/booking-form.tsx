"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Check, CalendarCheck, MapPin, Loader2, TriangleAlert, Gauge, ReceiptText, ArrowRight } from "lucide-react";
import { formatSlug, cn } from "@/lib/utils";
import { formatMAD } from "@/lib/format";
import { vehicleOptions } from "@/lib/content";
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

// ---------- Petit utilitaire local (client-safe) ----------
function slug(vehicle: PublicVehicle) {
  return formatSlug(vehicle.brand, vehicle.model);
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

// ============================================================
// FORMULAIRE RAPIDE — console du hero (recherche → réservation)
// ============================================================
export function VehicleSearchForm({ vehicles }: { vehicles: PublicVehicle[] }) {
  const { t } = useI18n();
  const router = useRouter();
  const locations = t.booking.pickupLocations;
  const bookableVehicles = vehicles.filter((v) => isVehicleBookable(v.status));
  const [vehicleId, setVehicleId] = useState(bookableVehicles[0]?.id || "");
  const [startDate, setStartDate] = useState(toDateInput(new Date()));
  const [endDate, setEndDate] = useState(toDateInput(addDays(new Date(), 2)));
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("09:00");
  const [pickup, setPickup] = useState(locations[0]);
  const [dropoff, setDropoff] = useState(locations[0]);

  const vehicle = bookableVehicles.find((v) => v.id === vehicleId) || bookableVehicles[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vehicle) return;
    const params = new URLSearchParams({
      start: buildISO(startDate, startTime),
      end: buildISO(endDate, endTime),
      pickup: pickup,
      dropoff: dropoff,
    });
    router.push(`/reservation/${slug(vehicle)}?${params.toString()}`);
  };

  const labelCls = "mb-1.5 block text-[10.5px] font-semibold uppercase tracking-[0.12em] text-foreground-faint";
  // Les champs date/heure restent lisibles dès 320px : interlignage serré,
  // largeur minimale nulle, jamais de débordement du champ. En barre xl,
  // le rembourrage se resserre pour que jj/mm/aaaa tienne dans sa cellule.
  const fieldCls = "min-w-0 text-[13.5px] xl:px-2.5";

  if (bookableVehicles.length === 0) {
    return (
      <div className="p-5 text-center sm:p-6" role="status">
        <p className="font-display text-sm font-bold text-foreground">{t.common.noVehicle}</p>
        <Link href="/contact" className="mt-3 inline-flex min-h-10 items-center text-sm font-semibold text-red hover:text-red-deep">
          {t.contact.send}
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="p-4 sm:p-5">
      {/* Console < 1024px (carte 2 colonnes) → barre de réservation
          768px+ (3 lignes) → barre une ligne 1280px+. Seule la grille
          change : champs, états et soumission sont identiques. */}
      <div className="grid grid-cols-2 gap-3 sm:gap-3.5 md:grid-cols-12 md:gap-3 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1.05fr)_minmax(0,1.05fr)_minmax(0,0.85fr)_minmax(0,0.62fr)_minmax(0,0.85fr)_minmax(0,0.62fr)_auto]">
        <div className="col-span-2 min-w-0 md:order-1 md:col-span-4 xl:col-span-1">
          <FieldLabel htmlFor="hero-vehicle" className={labelCls}>{t.booking.vehicle}</FieldLabel>
          <Select id="hero-vehicle" value={vehicleId} onChange={(e) => setVehicleId(e.target.value)} aria-label={t.booking.vehicle} selectClassName="truncate">
            {bookableVehicles.map((v) => (
              <option key={v.id} value={v.id}>
                {v.brand} {v.model} · {v.category.name} · {formatMAD(v.category.basePriceDay)}
                {t.common.jul}
              </option>
            ))}
          </Select>
        </div>

        <div className="min-w-0 md:order-4 md:col-span-3 xl:col-span-1">
          <FieldLabel htmlFor="hero-start-date" className={labelCls}>{t.booking.depart}</FieldLabel>
          <Input id="hero-start-date" type="date" className={fieldCls} value={startDate} min={toDateInput(new Date())} onChange={(e) => setStartDate(e.target.value)} aria-label={t.booking.startDate} />
        </div>
        <div className="min-w-0 md:order-5 md:col-span-3 xl:col-span-1">
          <FieldLabel htmlFor="hero-start-time" className={labelCls}>{t.booking.startHour}</FieldLabel>
          <Input id="hero-start-time" type="time" className={fieldCls} value={startTime} onChange={(e) => setStartTime(e.target.value)} aria-label={t.booking.startTime} />
        </div>
        <div className="min-w-0 md:order-6 md:col-span-3 xl:col-span-1">
          <FieldLabel htmlFor="hero-end-date" className={labelCls}>{t.booking.returnDate}</FieldLabel>
          <Input id="hero-end-date" type="date" className={fieldCls} value={endDate} min={startDate} onChange={(e) => setEndDate(e.target.value)} aria-label={t.booking.endDate} />
        </div>
        <div className="min-w-0 md:order-7 md:col-span-3 xl:col-span-1">
          <FieldLabel htmlFor="hero-end-time" className={labelCls}>{t.booking.endHour}</FieldLabel>
          <Input id="hero-end-time" type="time" className={fieldCls} value={endTime} onChange={(e) => setEndTime(e.target.value)} aria-label={t.booking.endTime} />
        </div>

        <div className="col-span-2 min-w-0 sm:col-span-1 md:order-2 md:col-span-4 xl:col-span-1">
          <FieldLabel htmlFor="hero-pickup" className={labelCls}>{t.booking.pickup}</FieldLabel>
          <Select id="hero-pickup" value={pickup} onChange={(e) => setPickup(e.target.value)} aria-label={t.booking.pickup} selectClassName="truncate">
            {locations.map((l) => (
              <option key={l} value={l}>{l}</option>
            ))}
          </Select>
        </div>
        <div className="col-span-2 min-w-0 sm:col-span-1 md:order-3 md:col-span-4 xl:col-span-1">
          <FieldLabel htmlFor="hero-dropoff" className={labelCls}>{t.booking.dropoff}</FieldLabel>
          <Select id="hero-dropoff" value={dropoff} onChange={(e) => setDropoff(e.target.value)} aria-label={t.booking.dropoff} selectClassName="truncate">
            {locations.map((l) => (
              <option key={l} value={l}>{l}</option>
            ))}
          </Select>
        </div>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          className="col-span-2 mt-4 w-full md:order-8 md:col-span-12 md:mt-3 xl:col-span-1 xl:mt-0 xl:h-[42px] xl:w-auto xl:self-end xl:px-5"
        >
          <CalendarCheck className="h-4.5 w-4.5" strokeWidth={2.2} />
          {t.booking.bookBtn}
          <ArrowRight className="rtl-flip h-4 w-4" strokeWidth={2.2} />
        </Button>
      </div>
    </form>
  );
}

// ============================================================
// FORMULAIRE COMPLET — page réservation (logique inchangée)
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
  const [pickup, setPickup] = useState(preset?.pickup || (t.booking.pickupLocations[0] ?? ""));
  const [dropoff, setDropoff] = useState(preset?.dropoff || (t.booking.pickupLocations[0] ?? ""));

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

  // Appliquer les paramètres d'URL (pré-remplissage depuis la recherche rapide)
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preset?.start, preset?.end, preset?.pickup, preset?.dropoff]);

  const startISO = useMemo(() => buildISO(startDate, startTime), [startDate, startTime]);
  const endISO = useMemo(() => buildISO(endDate, endTime), [endDate, endTime]);
  const datesValid = useMemo(() => endDate > startDate || (endDate === startDate && endTime > startTime), [startDate, endDate, startTime, endTime]);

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
        const res = await fetch(
          `/api/public/availability?vehicleId=${vehicle.id}&startDate=${encodeURIComponent(startISO)}&endDate=${encodeURIComponent(endISO)}&options=${encodeURIComponent(opts)}`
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

  const selectedOptionDetails = useMemo(
    () =>
      options
        .map((o) => vehicleOptions.find((x) => x.id === o))
        .filter(Boolean) as { id: string; label: string; pricePerDayHT: number }[],
    [options]
  );

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-9 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-12">
      <div className="min-w-0 space-y-9">
        <ol aria-label={t.booking.title} className="grid grid-cols-3 gap-2 border-b border-border pb-5">
          {[
            { n: 1, label: t.booking.period },
            { n: 2, label: t.booking.options },
            { n: 3, label: t.booking.yourInfo },
          ].map((step) => (
            <li key={step.n} className="flex min-w-0 items-center gap-2 text-[11px] font-semibold text-foreground-faint sm:text-xs">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-red/30 bg-red-soft font-display text-[11px] font-extrabold text-red tnum">
                {step.n}
              </span>
              <span className="truncate">{step.label}</span>
            </li>
          ))}
        </ol>

        {/* ————— Étape 1 : période ————— */}
        <section aria-labelledby="step-1">
          <StepLabel n={1} id="step-1" title={t.booking.period} />
          <div className="grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-4 sm:gap-x-4">
            <div className="min-w-0">
              <FieldLabel>{t.booking.startDate}</FieldLabel>
              <Input type="date" aria-label={t.booking.startDate} className="min-w-0 text-[13.5px] sm:text-sm" value={startDate} min={toDateInput(new Date())} onChange={(e) => setStartDate(e.target.value)} />
            </div>
            <div className="min-w-0">
              <FieldLabel>{t.booking.startTime}</FieldLabel>
              <Input type="time" aria-label={t.booking.startTime} className="min-w-0 text-[13.5px] sm:text-sm" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
            </div>
            <div className="min-w-0">
              <FieldLabel>{t.booking.endDate}</FieldLabel>
              <Input type="date" aria-label={t.booking.endDate} className="min-w-0 text-[13.5px] sm:text-sm" value={endDate} min={startDate} onChange={(e) => setEndDate(e.target.value)} />
            </div>
            <div className="min-w-0">
              <FieldLabel>{t.booking.endTime}</FieldLabel>
              <Input type="time" aria-label={t.booking.endTime} className="min-w-0 text-[13.5px] sm:text-sm" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
            </div>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <FieldLabel>
                <MapPin className="me-1 inline h-3.5 w-3.5 text-foreground-faint align-[-2px]" />
                {t.booking.pickup}
              </FieldLabel>
              <Select value={pickup} onChange={(e) => setPickup(e.target.value)} aria-label={t.booking.pickup}>
                {locations.map((l) => <option key={l} value={l}>{l}</option>)}
              </Select>
            </div>
            <div>
              <FieldLabel>
                <MapPin className="me-1 inline h-3.5 w-3.5 text-foreground-faint align-[-2px]" />
                {t.booking.dropoff}
              </FieldLabel>
              <Select value={dropoff} onChange={(e) => setDropoff(e.target.value)} aria-label={t.booking.dropoff}>
                {locations.map((l) => <option key={l} value={l}>{l}</option>)}
              </Select>
            </div>
          </div>
        </section>

        {/* ————— Étape 2 : options ————— */}
        <section aria-labelledby="step-2" className="border-t border-border pt-9">
          <StepLabel n={2} id="step-2" title={t.booking.options} optional />
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {vehicleOptions.map((o) => {
              const active = options.includes(o.id);
              return (
                <button
                  type="button"
                  key={o.id}
                  onClick={() => toggleOption(o.id)}
                  aria-pressed={active}
                  className={cn(
                    "flex min-h-14 items-center justify-between gap-3 rounded-xl border px-3.5 py-3 text-left transition-colors duration-200 sm:px-4",
                    active
                      ? "border-red/45 bg-red/[0.045] shadow-[inset_0_0_0_1px_rgba(200,16,30,0.15)]"
                      : "border-border bg-surface hover:border-border-strong hover:bg-warm-white"
                  )}
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <span
                      className={cn(
                        "flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors",
                        active ? "border-red bg-red text-white" : "border-border-strong bg-white"
                      )}
                      aria-hidden="true"
                    >
                      {active && <Check className="h-3 w-3" strokeWidth={3} />}
                    </span>
                    <span className="min-w-0">
                      <span className={cn("block text-[13.5px] font-semibold leading-snug", active ? "text-foreground" : "text-foreground/85")}>
                        {optionLabel(o.id, t)}
                      </span>
                      {o.description && (
                        <span className="mt-0.5 block text-[11.5px] leading-snug text-foreground-faint">{o.description}</span>
                      )}
                    </span>
                  </span>
                  <span className={cn("shrink-0 text-[11.5px] font-semibold tabular-nums sm:text-[12px]", active ? "text-red-deep" : "text-foreground-faint")}>
                    +{formatMAD(o.pricePerDayHT)}
                    {t.common.jul}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* ————— Étape 3 : informations client ————— */}
        <section aria-labelledby="step-3" className="border-t border-border pt-9">
          <StepLabel n={3} id="step-3" title={t.booking.yourInfo} />
          <div className="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2">
            <div>
              <FieldLabel htmlFor="booking-first-name">{t.booking.firstName}</FieldLabel>
              <Input id="booking-first-name" aria-label={t.booking.firstName} value={firstName} onChange={(e) => setFirstName(e.target.value)} required placeholder="Youssef" autoComplete="given-name" />
            </div>
            <div>
              <FieldLabel htmlFor="booking-last-name">{t.booking.lastName}</FieldLabel>
              <Input id="booking-last-name" aria-label={t.booking.lastName} value={lastName} onChange={(e) => setLastName(e.target.value)} required placeholder="El Amrani" autoComplete="family-name" />
            </div>
            <div>
              <FieldLabel htmlFor="booking-phone">{t.booking.phone}</FieldLabel>
              <Input id="booking-phone" aria-label={t.booking.phone} type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} required placeholder="+212 6 61 23 45 67" autoComplete="tel" dir="ltr" />
            </div>
            <div>
              <FieldLabel htmlFor="booking-email">{t.booking.email}</FieldLabel>
              <Input id="booking-email" aria-label={t.booking.email} type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="vous@email.com" autoComplete="email" dir="ltr" />
            </div>
            <div>
              <FieldLabel htmlFor="booking-cin">{t.booking.cin}</FieldLabel>
              <Input id="booking-cin" aria-label={t.booking.cin} value={cin} onChange={(e) => setCin(e.target.value)} placeholder={t.booking.cinPh} />
            </div>
            <div>
              <FieldLabel htmlFor="booking-passport">{t.booking.passport}</FieldLabel>
              <Input id="booking-passport" aria-label={t.booking.passport} value={passport} onChange={(e) => setPassport(e.target.value)} placeholder={t.booking.passportPh} />
            </div>
            <div>
              <FieldLabel htmlFor="booking-license">{t.booking.license}</FieldLabel>
              <Input id="booking-license" aria-label={t.booking.license} value={license} onChange={(e) => setLicense(e.target.value)} placeholder={t.booking.licensePh} />
            </div>
            <div>
              <FieldLabel htmlFor="booking-license-country">{t.booking.licenseCountry}</FieldLabel>
              <Input id="booking-license-country" aria-label={t.booking.licenseCountry} value={licenseCountry} onChange={(e) => setLicenseCountry(e.target.value)} />
            </div>
            <div>
              <FieldLabel htmlFor="booking-nationality">{t.booking.nationality}</FieldLabel>
              <Input id="booking-nationality" aria-label={t.booking.nationality} value={nationality} onChange={(e) => setNationality(e.target.value)} />
            </div>
            <div>
              <FieldLabel htmlFor="booking-city">{t.booking.city}</FieldLabel>
              <Input id="booking-city" aria-label={t.booking.city} value={city} onChange={(e) => setCity(e.target.value)} placeholder={t.booking.cityPh} autoComplete="address-level2" />
            </div>
            <div className="sm:col-span-2">
              <FieldLabel htmlFor="booking-address">{t.booking.address}</FieldLabel>
              <Input id="booking-address" aria-label={t.booking.address} value={address} onChange={(e) => setAddress(e.target.value)} placeholder={t.booking.addressPh} autoComplete="street-address" />
            </div>
            <div className="sm:col-span-2">
              <FieldLabel htmlFor="booking-message">
                {t.booking.message} <span className="font-normal text-foreground-faint">— {t.booking.optional}</span>
              </FieldLabel>
              <Input id="booking-message" aria-label={t.booking.message} value={message} onChange={(e) => setMessage(e.target.value)} placeholder={t.booking.messagePh} />
            </div>
          </div>
        </section>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-danger-border bg-danger-bg p-4 text-[13.5px] font-medium text-danger"
          >
            <TriangleAlert className="mt-0.5 h-4.5 w-4.5 shrink-0 text-danger" />
            {error}
          </div>
        )}

        <Button
          type="submit"
          variant="primary"
          size="lg"
          disabled={submitting || available === false}
          aria-busy={submitting || checking}
          className="w-full"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4.5 w-4.5 animate-spin" /> {t.booking.sending}
            </>
          ) : available === false ? (
            t.booking.unavailable
          ) : (
            t.booking.confirm
          )}
        </Button>
        {available === false && (
          <p className="-mt-4 text-center text-[13px] text-foreground-soft">{t.booking.unavailableMsg}</p>
        )}
      </div>

      {/* ————— Rail latéral : véhicule + récapitulatif live ————— */}
      <aside className="order-first space-y-5 lg:order-none">
        <div className="lg:sticky lg:top-24 lg:space-y-5">
          {/* Véhicule */}
          <div className="panel overflow-hidden">
            <div className="group">
              <VehicleImage vehicle={vehicle} className="aspect-[16/9] w-full" sizes="(max-width: 1024px) 100vw, 360px" />
            </div>
            <div className="p-4 sm:p-5">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-foreground-faint">
                {vehicle.category.name}
              </p>
              <h2 className="mt-1 font-display text-[17px] font-bold tracking-[-0.015em] text-foreground">
                {vehicle.brand} {vehicle.model}
              </h2>
              <p className="mt-1 text-xs text-foreground-faint tabular-nums">
                {vehicle.year} · {vehicle.transmission === "automatique" ? "BVA" : "BVM"} · {vehicle.seats} {t.vehicleDetail.seats}
              </p>
            </div>
          </div>

          {/* Récapitulatif tarifaire live */}
          <div className="panel overflow-hidden">
            <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
              <p className="inline-flex items-center gap-2 font-display text-[13px] font-bold uppercase tracking-[0.12em] text-foreground/75">
                <ReceiptText className="h-4 w-4 text-foreground-faint" strokeWidth={2} />
                {t.booking.duration}
              </p>
              {checking ? (
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-foreground-faint">
                  <span className="h-3 w-3 animate-spin rounded-full border-[1.5px] border-red/50 border-t-transparent" aria-hidden="true" />
                  {t.booking.checkAvail}
                </span>
              ) : available === false ? (
                <Badge tone="danger" dot>{t.booking.unavailable}</Badge>
              ) : price ? (
                <Badge tone="success" dot>
                  {price.days} {price.days > 1 ? t.booking.days : t.booking.day}
                </Badge>
              ) : null}
            </div>

            {available === false ? (
              <p className="px-5 py-5 text-[13px] leading-6 text-foreground-soft">{t.booking.unavailableMsg}</p>
            ) : price ? (
              <div className="px-5 py-4">
                <div className="mb-4 border-b border-border pb-3 text-[12px] leading-5 text-foreground-soft">
                  <div className="flex items-start justify-between gap-3">
                    <span>{t.booking.depart}</span>
                    <span className="text-right font-medium text-foreground">{startDate} · {startTime}<br />{pickup}</span>
                  </div>
                  <div className="mt-2 flex items-start justify-between gap-3">
                    <span>{t.booking.retour}</span>
                    <span className="text-right font-medium text-foreground">{endDate} · {endTime}<br />{dropoff}</span>
                  </div>
                </div>
                <dl className="space-y-2.5 text-[13px]">
                  <Row label={`${t.booking.vehicleHT} · ${price.days} ${price.days > 1 ? t.booking.days : t.booking.day}`} value={formatMAD(price.subtotalHT)} />
                  <Row label={t.booking.optionsHT} value={formatMAD(price.optionsHT)} muted />
                  {selectedOptionDetails.length > 0 && (
                    <dd className="flex flex-wrap gap-1.5 pb-1">
                      {selectedOptionDetails.map((o) => (
                        <span key={o.id} className="rounded-full border border-border bg-warm-white px-2 py-0.5 text-[11px] font-medium text-foreground-soft">
                          {optionLabel(o.id, t)}
                        </span>
                      ))}
                    </dd>
                  )}
                  <Row label={`${t.booking.tva} ${(price.tvaRate * 100).toFixed(0)}%`} value={formatMAD(price.tvaAmount)} muted />
                  <div className="flex items-baseline justify-between gap-3 border-t border-border pt-3">
                    <dt className="text-[13px] font-bold uppercase tracking-[0.06em] text-foreground">{t.booking.totalTTC}</dt>
                    <dd className="font-display text-[22px] font-extrabold tracking-[-0.02em] text-red tnum">
                      {formatMAD(price.totalTTC)}
                    </dd>
                  </div>
                </dl>
                <p className="mt-3 flex items-center gap-1.5 border-t border-border pt-3 text-[11.5px] leading-5 text-foreground-faint">
                  <Gauge className="h-3.5 w-3.5 shrink-0" />
                  {t.booking.estimatedDeposit} : <strong className="font-semibold text-foreground-soft tabular-nums">{formatMAD(price.depositAmount)}</strong> — {t.booking.returned}
                </p>
              </div>
            ) : (
              <div className="space-y-2.5 px-5 py-4" aria-hidden="true">
                {[70, 55, 45, 60].map((w, i) => (
                  <div key={i} className="skeleton h-3.5 rounded-md" style={{ width: `${w}%` }} />
                ))}
                <div className="skeleton mt-4 h-6 w-2/3 rounded-md" />
              </div>
            )}
          </div>
        </div>
      </aside>
    </form>
  );
}

function Row({ label, value, muted }: { label: string; value: string; muted?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className={cn("text-[13px]", muted ? "text-foreground-faint" : "text-foreground-soft")}>{label}</dt>
      <dd className={cn("text-[13px] tabular-nums", muted ? "text-foreground-soft" : "font-semibold text-foreground")}>{value}</dd>
    </div>
  );
}

function StepLabel({ n, id, title, optional }: { n: number; id: string; title: string; optional?: boolean }) {
  const { t } = useI18n();
  return (
    <div className="mb-5 flex items-center gap-3.5">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-surface font-display text-[13px] font-extrabold text-red shadow-[inset_0_0_0_3px_rgba(200,16,30,0.05)] tnum">
        {n}
      </span>
      <div>
        <h3 id={id} className="font-display text-[18px] font-bold tracking-[-0.02em] text-foreground">{title}</h3>
        {optional && <p className="text-[11.5px] text-foreground-faint">{t.booking.optional}</p>}
      </div>
    </div>
  );
}
