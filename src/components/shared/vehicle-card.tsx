"use client";

import { cn } from "@/lib/utils";
import { VEHICLE_STATUS, FUEL_TYPES, TRANSMISSION_TYPES } from "@/lib/constants";
import { Fuel, Settings2, Users, DoorOpen, Calendar } from "lucide-react";
import { formatNumber, formatDate } from "@/lib/format";
import { VehicleImage } from "@/components/shared/vehicle-image";
import { BrandEmblem } from "@/components/shared/brand-emblem";

interface Vehicle {
  id: string;
  plate: string;
  brand: string;
  model: string;
  year: number;
  color?: string | null;
  fuelType: string;
  transmission: string;
  seats: number;
  doors: number;
  mileage: number;
  status: string;
  // La photo n'est plus dans le payload (colonne omise globalement, cf.
  // lib/db.ts) : elle est servie via /api/vehicles/[id]/image (VehicleImage).
  updatedAt?: Date | string | null;
  // Tarifs spécifiques (prioritaires sur la catégorie si renseignés)
  priceDay?: number | null;
  price3to6Days?: number | null;
  price7plusDays?: number | null;
  category: { name: string; basePriceDay: number };
  insuranceExpiry?: Date | string | null;
  technicalInspection?: Date | string | null;
  vignetteExpiry?: Date | string | null;
}

/** Prix journalier effectif : tarif spécifique au véhicule, sinon tarif catégorie. */
export function effectivePriceDay(vehicle: {
  priceDay?: number | null;
  category: { basePriceDay: number };
}): number {
  return vehicle.priceDay ?? vehicle.category.basePriceDay;
}


export function VehicleCard({ vehicle, onClick }: { vehicle: Vehicle; onClick?: () => void }) {
  const status = VEHICLE_STATUS[vehicle.status as keyof typeof VEHICLE_STATUS] || VEHICLE_STATUS.available;

  return (
    <div
      onClick={onClick}
      className={cn(
        // Carte véhicule : photo arrondie, filet 1 px, double ombre courte qui
        // se renforce légèrement au survol (référence Airbnb). Le sombre garde
        // son élévation historique.
        "group relative cursor-pointer overflow-hidden rounded-xl border border-border bg-card shadow-sm dark:shadow-xs transition-all duration-200 hover:border-n300 hover:shadow-md",
        "flex flex-col"
      )}
    >
      {/* Image / Placeholder (photo servie par /api/vehicles/[id]/image ;
          fallback dégradé + initiales si le véhicule n'a pas de photo) */}
      <div className="relative h-32 overflow-hidden">
        <VehicleImage
          vehicle={vehicle}
          alt={`${vehicle.brand} ${vehicle.model}`}
          className="h-full w-full object-cover transition-transform group-hover:scale-105"
        />
        {/* Statut — niveau 5 : pastille sémantique */}
        <div className="absolute left-3 top-3">
          <span className={cn("status-chip h-badge backdrop-blur", status.color)}>
            <span className={cn("h-1.5 w-1.5 rounded-full", status.dot)} />
            {status.label}
          </span>
        </div>
        {/* Catégorie — contexte discret sur l'image */}
        <div className="absolute right-3 top-3">
          <span className="rounded-full bg-ink/75 px-2.5 py-1 text-[11px] font-medium text-paper-raised/95 backdrop-blur">
            {vehicle.category.name}
          </span>
        </div>
      </div>

      {/* Contenu */}
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            {/* N2 — le nom du véhicule est LA donnée de la carte + emblème officiel si dispo */}
            <h3 className="h-data-1 flex items-center gap-1.5 truncate">
              <BrandEmblem brand={vehicle.brand} className="vehicle-brand-emblem vehicle-card-brand-emblem" />
              <span className="truncate">{vehicle.brand} {vehicle.model}</span>
            </h3>
            {/* N4 — année · couleur : contexte */}
            <p className="h-meta mt-1">
              {vehicle.year} · {vehicle.color || "—"}
            </p>
          </div>
          {/* N6 — immatriculation : identifiable mais discrète */}
          <span className="plate-chip mt-0.5">{vehicle.plate}</span>
        </div>

        {/* Caractéristiques — N4 : métadonnées techniques */}
        <div className="h-meta mt-3 grid grid-cols-2 gap-x-2 gap-y-1.5">
          <div className="flex items-center gap-1.5">
            <Fuel className="h-3.5 w-3.5 shrink-0 text-n500" />
            <span>{FUEL_TYPES[vehicle.fuelType as keyof typeof FUEL_TYPES] || vehicle.fuelType}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Settings2 className="h-3.5 w-3.5 shrink-0 text-n500" />
            <span>{TRANSMISSION_TYPES[vehicle.transmission as keyof typeof TRANSMISSION_TYPES] || vehicle.transmission}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5 shrink-0 text-n500" />
            <span className="tabular-nums">{vehicle.seats} places</span>
          </div>
          <div className="flex items-center gap-1.5">
            <DoorOpen className="h-3.5 w-3.5 shrink-0 text-n500" />
            <span className="tabular-nums">{vehicle.doors} portes</span>
          </div>
        </div>

        {/* Kilométrage — N4 avec valeur N3 */}
        <div className="mt-3 flex items-center gap-1.5 border-t border-border/60 pt-3">
          <Calendar className="h-3.5 w-3.5 text-n500" />
          <span className="h-meta">Kilométrage :</span>
          <span className="h-data-2 tabular-nums">{formatNumber(vehicle.mileage)} km</span>
        </div>

        {/* Prix — la donnée financière domine son étiquette */}
        <div className="mt-3 flex items-end justify-between">
          <div>
            <span className="h-eyebrow">Tarif / jour HT</span>
            <p className="h-amount-lg mt-1">
              {formatNumber(effectivePriceDay(vehicle))} <span className="h-meta font-normal">MAD</span>
            </p>
          </div>
          <div className="h-ref text-right">
            {vehicle.priceDay != null ? (
              <span className="status-chip h-badge tone-info">Prix spécifique</span>
            ) : (
              <>+TVA 20%</>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
