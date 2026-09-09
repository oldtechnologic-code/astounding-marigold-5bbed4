"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { formatSlug, cn } from "@/lib/utils";
import { formatMAD } from "@/lib/format";
import { pickupLocations, vehicleOptions } from "@/lib/content";
import type { PublicVehicle, PricingResult } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input, Select, FieldLabel } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

function optionLabel(id: string): string {
  const opt = vehicleOptions.find((o) => o.id === id);
  return opt ? opt.label : id;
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
// FORMULAIRE RAPIDE — hero (recherche → page réservation)
// ============================================================
export function VehicleSearchForm({ vehicles }: { vehicles: PublicVehicle[] }) {
  const router = useRouter();
  const [vehicleId, setVehicleId] = useState(vehicles[0]?.id || "");
  const [startDate, setStartDate] = useState(toDateInput(new Date()));
  const [endDate, setEndDate] = useState(toDateInput(addDays(new Date(), 2)));
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("09:00");
  const [pickup, setPickup] = useState(pickupLocations[0]);
  const [dropoff, setDropoff] = useState(pickupLocations[0]);

  const vehicle = vehicles.find((v) => v.id === vehicleId) || vehicles[0];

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

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-3xl border border-[#ff2a36]/20 bg-black/50 p-4 shadow-2xl shadow-black/40 backdrop-blur-xl sm:p-6"
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div className="lg:col-span-3">
          <FieldLabel className="text-navy">Véhicule</FieldLabel>
          <Select value={vehicleId} onChange={(e) => setVehicleId(e.target.value)}>
            {vehicles.map((v) => (
              <option key={v.id} value={v.id}>
                {v.brand} {v.model} · {v.category.name} · {formatMAD(v.category.basePriceDay)}/j
              </option>
            ))}
          </Select>
        </div>

        <div>
          <FieldLabel>Départ</FieldLabel>
          <Input type="date" value={startDate} min={toDateInput(new Date())} onChange={(e) => setStartDate(e.target.value)} />
        </div>
        <div>
          <FieldLabel>Heure départ</FieldLabel>
          <Input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
        </div>
        <div>
          <FieldLabel>Retour</FieldLabel>
          <Input type="date" value={endDate} min={startDate} onChange={(e) => setEndDate(e.target.value)} />
        </div>
        <div>
          <FieldLabel>Heure retour</FieldLabel>
          <Input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
        </div>
        <div>
          <FieldLabel>Lieu de prise en charge</FieldLabel>
          <Select value={pickup} onChange={(e) => setPickup(e.target.value)}>
            {pickupLocations.map((l) => (
              <option key={l} value={l}>{l}</option>
            ))}
          </Select>
        </div>
        <div>
          <FieldLabel>Lieu de restitution</FieldLabel>
          <Select value={dropoff} onChange={(e) => setDropoff(e.target.value)}>
            {pickupLocations.map((l) => (
              <option key={l} value={l}>{l}</option>
            ))}
          </Select>
        </div>
      </div>

      <Button type="submit" variant="red" size="lg" className="mt-4 w-full">
        Rechercher le tarif & réserver
      </Button>
    </form>
  );
}

// ============================================================
// FORMULAIRES COMPLET — page réservation
// ============================================================
export function BookingForm({
  vehicle,
  preset,
}: {
  vehicle: PublicVehicle;
  preset?: { start?: string; end?: string; pickup?: string; dropoff?: string };
}) {
  const router = useRouter();
  const [startDate, setStartDate] = useState(toDateInput(new Date()));
  const [endDate, setEndDate] = useState(toDateInput(addDays(new Date(), 2)));
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("09:00");
  const [pickup, setPickup] = useState(preset?.pickup || pickupLocations[0]);
  const [dropoff, setDropoff] = useState(preset?.dropoff || pickupLocations[0]);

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
  const [available, setAvailable] = useState<boolean | null>(null);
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
        }
      } catch {
        if (!cancelled) { setAvailable(null); setPrice(null); }
      } finally {
        if (!cancelled) setChecking(false);
      }
    }, 300);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [vehicle, startISO, endISO, options]);

  const toggleOption = (o: string) => {
    setOptions((prev) => (prev.includes(o) ? prev.filter((x) => x !== o) : [...prev, o]));
  };
  void optionLabel;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!datesValid) {
      setError("La date de retour doit être après la date de départ.");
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

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {/* Étape 1 : période */}
      <section>
        <StepLabel n={1} title="Période de location" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <FieldLabel>Date de départ</FieldLabel>
            <Input type="date" value={startDate} min={toDateInput(new Date())} onChange={(e) => setStartDate(e.target.value)} />
          </div>
          <div>
            <FieldLabel>Heure de départ</FieldLabel>
            <Input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
          </div>
          <div>
            <FieldLabel>Date de retour</FieldLabel>
            <Input type="date" value={endDate} min={startDate} onChange={(e) => setEndDate(e.target.value)} />
          </div>
          <div>
            <FieldLabel>Heure de retour</FieldLabel>
            <Input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
          </div>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <FieldLabel>Lieu de prise en charge</FieldLabel>
            <Select value={pickup} onChange={(e) => setPickup(e.target.value)}>
              {pickupLocations.map((l) => <option key={l} value={l}>{l}</option>)}
            </Select>
          </div>
          <div>
            <FieldLabel>Lieu de restitution</FieldLabel>
            <Select value={dropoff} onChange={(e) => setDropoff(e.target.value)}>
              {pickupLocations.map((l) => <option key={l} value={l}>{l}</option>)}
            </Select>
          </div>
        </div>

        {/* Résumé tarif */}
        <div className="mt-5 rounded-2xl border border-border bg-muted p-5">
          {checking ? (
            <div className="flex items-center gap-3 text-sm text-muted-foreground">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#ff2a36] border-t-transparent" />
              Vérification de la disponibilité…
            </div>
          ) : available === false ? (
            <div className="flex items-center gap-2 text-sm font-semibold text-red-600">
              <Badge tone="red">Non disponible</Badge> Ce véhicule est déjà réservé sur cette période.
            </div>
          ) : price ? (
            <div className="space-y-2 text-sm">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div><div className="text-muted-foreground">Durée</div><div className="font-semibold">{price.days} jour{price.days > 1 ? "s" : ""}</div></div>
                <div><div className="text-muted-foreground">Véhicule HT</div><div className="font-semibold">{formatMAD(price.subtotalHT)}</div></div>
                <div><div className="text-muted-foreground">Options HT</div><div className="font-semibold">{formatMAD(price.optionsHT)}</div></div>
                <div><div className="text-muted-foreground">TVA 20%</div><div className="font-semibold">{formatMAD(price.tvaAmount)}</div></div>
              </div>
              {options.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {options.map((o) => (
                    <span key={o} className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs text-muted-foreground border border-[#ff2a36]/20">
                      {optionLabel(o)}
                    </span>
                  ))}
                </div>
              )}
              <div className="flex items-center justify-between rounded-xl bg-white/5 border border-[#ff2a36]/20 px-4 py-3">
                <span className="font-semibold">Total TTC</span>
                <span className="font-display text-xl font-extrabold text-[#ff2a36]">{formatMAD(price.totalTTC)}</span>
              </div>
              <div className="text-xs text-muted-foreground">
                Caution estimée : {formatMAD(price.depositAmount)} (rendue au retour)
              </div>
            </div>
          ) : null}
        </div>
      </section>

      {/* Étape 2 : options */}
      <section>
        <StepLabel n={2} title="Options" optional />
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {vehicleOptions.map((o) => (
            <button
              type="button"
              key={o.id}
              onClick={() => toggleOption(o.id)}
              className={cn(
                "flex items-center justify-between rounded-2xl border px-4 py-3 text-left text-sm font-medium transition-colors",
                options.includes(o.id)
                  ? "border-[#ff2a36] bg-[#ff2a36] text-white shadow-lg shadow-[#ff2a36]/30 glow-red"
                  : "border-border bg-card text-muted-foreground hover:border-[#ff2a36]/40"
              )}
            >
              <span>{o.label}</span>
              <span className={cn("text-xs", options.includes(o.id) ? "text-white/70" : "text-muted-foreground")}>
                +{formatMAD(o.pricePerDayHT)}/j
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Étape 3 : informations client */}
      <section>
        <StepLabel n={3} title="Vos informations" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <FieldLabel>Prénom *</FieldLabel>
            <Input value={firstName} onChange={(e) => setFirstName(e.target.value)} required placeholder="Youssef" />
          </div>
          <div>
            <FieldLabel>Nom *</FieldLabel>
            <Input value={lastName} onChange={(e) => setLastName(e.target.value)} required placeholder="El Amrani" />
          </div>
          <div>
            <FieldLabel>Téléphone *</FieldLabel>
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} required placeholder="+212 6 61 23 45 67" />
          </div>
          <div>
            <FieldLabel>Email</FieldLabel>
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="vous@email.com" />
          </div>
          <div>
            <FieldLabel>CIN</FieldLabel>
            <Input value={cin} onChange={(e) => setCin(e.target.value)} placeholder="N° CIN (Maroc)" />
          </div>
          <div>
            <FieldLabel>Passeport</FieldLabel>
            <Input value={passport} onChange={(e) => setPassport(e.target.value)} placeholder="N° passeport (étranger)" />
          </div>
          <div>
            <FieldLabel>N° permis</FieldLabel>
            <Input value={license} onChange={(e) => setLicense(e.target.value)} placeholder="N° de permis" />
          </div>
          <div>
            <FieldLabel>Pays du permis</FieldLabel>
            <Input value={licenseCountry} onChange={(e) => setLicenseCountry(e.target.value)} />
          </div>
          <div>
            <FieldLabel>Nationalité</FieldLabel>
            <Input value={nationality} onChange={(e) => setNationality(e.target.value)} />
          </div>
          <div>
            <FieldLabel>Ville</FieldLabel>
            <Input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Casablanca" />
          </div>
          <div className="sm:col-span-2">
            <FieldLabel>Adresse</FieldLabel>
            <Input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Rue, n°…" />
          </div>
          <div className="sm:col-span-2">
            <FieldLabel>Message (optionnel)</FieldLabel>
            <Input value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Précisions, demandes particulières…" />
          </div>
        </div>
      </section>

      {error && (
        <div className="rounded-2xl border border-[#ff2a36]/30 bg-[#ff2a36]/10 p-4 text-sm font-medium text-[#ff5a63]">
          {error}
        </div>
      )}

      <Button
        type="submit"
        variant="red"
        size="lg"
        disabled={submitting || available === false}
        className="w-full"
      >
        {submitting ? "Envoi de la demande…" : available === false ? "Non disponible" : "Confirmer la réservation"}
      </Button>
      {available === false && (
        <p className="text-center text-sm text-muted-foreground">Modifiez vos dates ou choisissez un autre véhicule.</p>
      )}
    </form>
  );
}

function StepLabel({ n, title, optional }: { n: number; title: string; optional?: boolean }) {
  return (
    <div className="mb-4 flex items-center gap-3">
      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-navy font-display text-sm font-bold text-white">
        {n}
      </span>
      <div>
        <h3 className="font-display text-lg font-bold text-navy">{title}</h3>
        {optional && <p className="text-xs text-muted-foreground">Facultatif</p>}
      </div>
    </div>
  );
}
