import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Fuel, Settings2, Users, DoorOpen, Calendar, ShieldCheck, Check } from "lucide-react";
import { getVehicleBySlug } from "@/lib/repo";
import { vehicleSlug } from "@/lib/utils";
import { buildMetadata } from "@/lib/seo";
import { formatMAD, formatNumber } from "@/lib/format";
import { VehicleImage } from "@/components/site/vehicle-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/site/page-header";

type Params = Promise<{ slug: string }>;

const FUEL_LABEL: Record<string, string> = { essence: "Essence", diesel: "Diesel", hybride: "Hybride", électrique: "Électrique" };
const TRANS_LABEL: Record<string, string> = { manuelle: "Manuelle", automatique: "Automatique" };

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const vehicle = await getVehicleBySlug(slug);
  if (!vehicle) return buildMetadata({ title: "Véhicule", description: "" });
  return buildMetadata({
    title: `${vehicle.brand} ${vehicle.model} — Location ${vehicle.year}`,
    description: `Louez la ${vehicle.brand} ${vehicle.model} (${vehicle.year}) chez AHMED-RED-CARS. ${vehicle.category.name} · ${FUEL_LABEL[vehicle.fuelType] || vehicle.fuelType} · ${TRANS_LABEL[vehicle.transmission] || vehicle.transmission} · ${vehicle.seats} places. À partir de ${formatMAD(vehicle.category.basePriceDay)}/jour.`,
    path: `/vehicules/${slug}`,
  });
}

export default async function VehicleDetailPage({ params }: { params: Params }) {
  const { slug } = await params;
  const vehicle = await getVehicleBySlug(slug);
  if (!vehicle) notFound();

  const specs = [
    { label: "Carburant", value: FUEL_LABEL[vehicle.fuelType] || vehicle.fuelType, icon: Fuel },
    { label: "Transmission", value: TRANS_LABEL[vehicle.transmission] || vehicle.transmission, icon: Settings2 },
    { label: "Places", value: `${vehicle.seats}`, icon: Users },
    { label: "Portes", value: `${vehicle.doors}`, icon: DoorOpen },
    { label: "Année", value: `${vehicle.year}`, icon: Calendar },
    { label: "Kilométrage", value: `${formatNumber(vehicle.mileage)} km`, icon: Calendar },
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: `${vehicle.brand} ${vehicle.model}`,
    description: `${vehicle.category.name} ${vehicle.year}`,
    image: vehicle.imageUrl ? [vehicle.imageUrl] : undefined,
    brand: { "@type": "Brand", name: vehicle.brand },
    offers: {
      "@type": "Offer",
      priceCurrency: "MAD",
      price: vehicle.category.basePriceDay,
      availability: vehicle.status === "available" ? "https://schema.org/InStock" : "https://schema.org/LimitedAvailability",
    },
  };

  return (
    <>
      <PageHeader eyebrow="Détail du véhicule" title={`${vehicle.brand} ${vehicle.model}`} description={`${vehicle.category.name} · ${vehicle.year} · ${TRANSLB(vehicle.transmission)}`} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1.4fr_1fr]">
          {/* Galerie */}
          <div>
            <div className="overflow-hidden rounded-3xl border border-border">
              <VehicleImage vehicle={vehicle} className="aspect-[16/10] w-full" />
            </div>
            <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="overflow-hidden rounded-2xl border border-border">
                  <VehicleImage vehicle={vehicle} className="aspect-[16/11] w-full" />
                </div>
              ))}
            </div>

            {/* Description */}
            {vehicle.description && (
              <div className="mt-8 rounded-3xl border border-border bg-card p-7">
                <h3 className="font-display text-lg font-bold text-navy">À propos de ce véhicule</h3>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{vehicle.description}</p>
              </div>
            )}

            {/* Équipements */}
            <div className="mt-8 rounded-3xl border border-border bg-card p-7">
              <h3 className="font-display text-lg font-bold text-navy">Équipements & confort</h3>
              <div className="mt-4 grid grid-cols-2 gap-3 text-sm text-muted-foreground sm:grid-cols-3">
                {["Climatisation", "Airbags", "ABS", "Bluetooth", "Régulateur de vitesse", "Direction assistée"].map((f) => (
                  <span key={f} className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-emerald-500" /> {f}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Infos + réservation */}
          <div className="lg:sticky lg:top-28 lg:self-start">
            <div className="rounded-3xl border border-border bg-card p-7">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl font-extrabold text-navy">{vehicle.brand} {vehicle.model}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">{vehicle.year} · {vehicle.color || "—"} · {vehicle.plate}</p>
                </div>
                <Badge tone={vehicle.status === "available" ? "green" : vehicle.status === "rented" ? "blue" : vehicle.status === "maintenance" ? "amber" : "red"}>
                  {vehicle.status === "available" ? "Disponible" : vehicle.status === "rented" ? "En location" : vehicle.status === "maintenance" ? "En maintenance" : "Hors service"}
                </Badge>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3">
                {specs.map((s) => (
                  <div key={s.label} className="flex items-center gap-3 rounded-2xl border border-border bg-background p-3">
                    <s.icon className="h-5 w-5 text-[#ff2a36]" />
                    <div>
                      <div className="text-xs text-muted-foreground">{s.label}</div>
                      <div className="text-sm font-semibold text-navy">{s.value}</div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-6 rounded-2xl border border-[#ff2a36]/20 bg-background p-5">
                <div className="flex items-end justify-between">
                  <div>
                    <div className="text-xs text-muted-foreground">Tarif à partir de</div>
                    <div className="font-display text-3xl font-extrabold text-[#ff2a36] neon-red">{formatMAD(vehicle.category.basePriceDay)}</div>
                    <div className="text-xs text-muted-foreground">/ jour HT · TVA 20%</div>
                  </div>
                  <div className="text-right text-xs text-muted-foreground">
                    <div>3 à 6 jours</div>
                    <div className="font-semibold text-navy">{vehicle.category.price3to6Days ? formatMAD(vehicle.category.price3to6Days) : "—"} /j</div>
                    <div className="mt-1">7 jours +</div>
                    <div className="font-semibold text-navy">{vehicle.category.price7plusDays ? formatMAD(vehicle.category.price7plusDays) : "—"} /j</div>
                  </div>
                </div>
              </div>

              <Link href={`/reservation/${vehicleSlug(vehicle)}`} className="mt-6 block">
                <Button variant="red" size="lg" className="w-full">Réserver ce véhicule</Button>
              </Link>
            </div>

            <div className="mt-6 rounded-3xl border border-border bg-card p-7">
              <h3 className="flex items-center gap-2 font-display text-lg font-bold text-navy">
                <ShieldCheck className="h-5 w-5 text-[#ff2a36]" /> Conditions de location
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-muted-foreground">
                <li className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" /> CIN ou passeport + permis de conduire valide</li>
                <li className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" /> Âge minimum 21 ans, permis détenu depuis 1 an</li>
                <li className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" /> Caution estimée : {formatMAD(vehicle.category.basePriceDay * 2)} (rendue au retour)</li>
                <li className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" /> Kilométrage selon formule (souvent illimité)</li>
                <li className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" /> TVA 20% incluse sur le total</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

function TRANSLB(t: string) {
  return t === "automatique" ? "Automatique" : "Manuelle";
}
