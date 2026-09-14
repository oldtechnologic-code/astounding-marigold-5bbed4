"use client";

import Link from "next/link";
import { useState } from "react";
import { Fuel, Settings2, Users, DoorOpen, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatMAD, formatNumber } from "@/lib/format";
import { useI18n } from "@/components/site/i18n-provider";
import type { PublicVehicle } from "@/lib/types";
import { Badge, BadgeOnDark } from "@/components/ui/badge";
import { vehicleSlug } from "@/lib/utils";

const FUEL_LABEL: Record<string, string> = {
  essence: "Essence",
  diesel: "Diesel",
  hybride: "Hybride",
  électrique: "Électrique",
  electric: "Électrique",
};
const TRANS_LABEL: Record<string, string> = {
  manuelle: "Manuelle",
  automatique: "Automatique",
};

/** Statut de flotte — point discret, teintes sourdes (jamais agressives). */
function statusDot(status: string): string {
  if (status === "available") return "bg-emerald-400";
  if (status === "rented") return "bg-sky-300";
  if (status === "maintenance") return "bg-amber-300";
  if (status === "reserved") return "bg-violet-300";
  return "bg-zinc-400";
}

export function statusTone(status: string): "success" | "info" | "amber" | "violet" | "danger" {
  if (status === "available") return "success";
  if (status === "rented") return "info";
  if (status === "maintenance") return "amber";
  if (status === "reserved") return "violet";
  return "danger";
}

export function statusLabelFrom(status: string, t: any): string {
  const map: Record<string, string> = {
    available: t?.vehicleStatus?.available ?? "Disponible",
    rented: t?.vehicleStatus?.rented ?? "En location",
    maintenance: t?.vehicleStatus?.maintenance ?? "En maintenance",
    reserved: t?.vehicleStatus?.reserved ?? "Réservé",
  };
  return map[status] ?? t?.vehicleStatus?.out ?? "Hors service";
}

/**
 * Média véhicule — photo réelle si disponible, monogramme sinon.
 * Squelette de chargement jusqu'à l'événement load.
 */
export function VehicleImage({
  vehicle,
  className,
  sizes,
}: {
  vehicle: PublicVehicle;
  className?: string;
  sizes?: string;
}) {
  const [loaded, setLoaded] = useState(false);
  // Photo réelle si : URL http(s), route interne (/api/public/vehicles/<id>/image
  // → base64 décodé côté serveur) ou data URL directe.
  const hasPhoto =
    !!vehicle.imageUrl &&
    (vehicle.imageUrl.startsWith("http") ||
      vehicle.imageUrl.startsWith("/") ||
      vehicle.imageUrl.startsWith("data:"));

  return (
    <div className={cn("relative overflow-hidden bg-surface-muted", className)}>
      {hasPhoto ? (
        <>
          {!loaded && <div className="skeleton absolute inset-0" aria-hidden="true" />}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={vehicle.imageUrl!}
            alt={`${vehicle.brand} ${vehicle.model}`}
            loading="lazy"
            sizes={sizes}
            onLoad={() => setLoaded(true)}
            className={cn(
              "h-full w-full object-cover transition-[transform,opacity] duration-500 ease-out group-hover:scale-[1.03]",
              loaded ? "opacity-100" : "opacity-0"
            )}
          />
        </>
      ) : (
        <div className="relative flex h-full w-full items-center justify-center bg-[linear-gradient(160deg,#1c1c1e_0%,#111113_100%)]">
          <div className="absolute inset-0 opacity-[0.05] [background-image:radial-gradient(circle_at_24%_28%,#ffffff_0,transparent_42%)]" aria-hidden="true" />
          <div className="relative flex flex-col items-center gap-1.5">
            <span className="font-display text-[1.6rem] font-extrabold tracking-[0.06em] text-ivory/85">
              {vehicle.brand.charAt(0)}
              {vehicle.model.charAt(0)}
            </span>
            <span className="text-[9px] font-semibold uppercase tracking-[0.24em] text-ivory/35">
              {vehicle.color || "AHMED-RED-CARS"}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Carte véhicule — surface blanche, filet chaud, ombre basse.
 * Le prix est le seul accent typographique fort du bloc.
 */
export function VehicleCard({ vehicle }: { vehicle: PublicVehicle }) {
  const { t } = useI18n();
  const href = `/vehicules/${vehicleSlug(vehicle)}`;
  const bookable = vehicle.status === "available" || vehicle.status === "reserved";

  return (
    <Link
      href={href}
      className="group panel panel-interactive flex flex-col overflow-hidden focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-red/30"
      aria-label={`${vehicle.brand} ${vehicle.model}`}
    >
      <div className="relative">
        <VehicleImage vehicle={vehicle} className="aspect-[16/10] w-full" sizes="(max-width:768px) 100vw, 33vw" />
        <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
          <BadgeOnDark dotClassName={statusDot(vehicle.status)}>
            {statusLabelFrom(vehicle.status, t)}
          </BadgeOnDark>
          <span className="rounded-full border border-white/12 bg-black/45 px-2.5 py-1 text-[11px] font-medium text-white/85 backdrop-blur-md">
            {vehicle.category.name}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-display text-[17px] font-bold leading-snug tracking-[-0.015em] text-foreground">
          {vehicle.brand} {vehicle.model}
        </h3>
        <p className="mt-1 text-xs tabular-nums text-foreground-faint">
          {vehicle.year} · {vehicle.color || "—"} · <span dir="ltr">{vehicle.plate}</span>
        </p>

        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-[12px] text-foreground-soft">
          <span className="inline-flex items-center gap-1.5">
            <Fuel className="h-3.5 w-3.5 text-foreground-faint" strokeWidth={1.9} />
            {FUEL_LABEL[vehicle.fuelType] || vehicle.fuelType}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Settings2 className="h-3.5 w-3.5 text-foreground-faint" strokeWidth={1.9} />
            {TRANS_LABEL[vehicle.transmission] || vehicle.transmission}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5 text-foreground-faint" strokeWidth={1.9} />
            {vehicle.seats} {t.vehicleDetail.seats}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <DoorOpen className="h-3.5 w-3.5 text-foreground-faint" strokeWidth={1.9} />
            {vehicle.doors} {t.vehicleDetail.doors}
          </span>
        </div>

        <div className="flex-1" aria-hidden="true" />
        <div className="mt-5 flex items-end justify-between gap-3 border-t border-border pt-4">
          <div>
            <p className="text-[10.5px] font-medium uppercase tracking-[0.1em] text-foreground-faint">
              {t.common.from}
            </p>
            <p className="mt-0.5 font-display text-[21px] font-extrabold leading-none tracking-[-0.02em] text-foreground tnum">
              {formatMAD(vehicle.category.basePriceDay)}
              <span className="ml-1 align-middle text-[11px] font-medium text-foreground-faint">
                {t.common.perDay}
              </span>
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 pb-0.5 text-[13px] font-semibold text-red transition-colors group-hover:text-red-deep">
            {bookable ? t.common.reserve : t.common.seeDetails}
            <ArrowRight className="rtl-flip h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
          </span>
        </div>
      </div>
    </Link>
  );
}

/** Badge de statut sur fond clair (fiche véhicule). */
export function VehicleStatusBadge({ status }: { status: string }) {
  const { t } = useI18n();
  return (
    <Badge tone={statusTone(status)} dot>
      {statusLabelFrom(status, t)}
    </Badge>
  );
}
