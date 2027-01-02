"use client";

import { useId, type ReactNode } from "react";
import { CalendarDays, CircleOff, Wrench } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { FleetSlice, Locale, ParkingVehicle } from "@/lib/cockpit/dashboard-types";
import { formatCount } from "@/lib/cockpit/dashboard-cockpit";
import { FLEET_STATUS_LABEL } from "@/lib/cockpit/fleet-rules";
import { parkingSlots } from "@/lib/cockpit/parking-slots";

const labels = {
  available: { fr: "Disponibles", ar: "متاحة" },
  rented: { fr: "Loués", ar: "مؤجرة" },
  maintenance: FLEET_STATUS_LABEL.maintenance,
  reserved: FLEET_STATUS_LABEL.reserved,
  out: FLEET_STATUS_LABEL.out,
  unknown: { fr: "Statut inconnu", ar: "حالة غير معروفة" },
};

function displayStatus(status: string) {
  switch (status) {
    case "available":
    case "rented":
    case "reserved":
    case "maintenance": return status;
    case "out_of_service": return "out";
    default: return "unknown";
  }
}

function ParkingCar({ status }: { status: ReturnType<typeof displayStatus> }) {
  const gradient = useId();
  const outline = "M15 1C23 1 26.5 4 27 12V37C27 45 23 47 15 47S3 45 3 37V12C3.5 4 7 1 15 1Z";
  const Icon = status === "maintenance" ? Wrench : status === "reserved" ? CalendarDays : CircleOff;
  return <svg className="parking-car" data-status={status} width="26" height="42" viewBox="0 0 30 48" aria-hidden="true">
    <defs><linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
      <stop stopColor="#FFFFFF" /><stop offset="1" stopColor="#CBC7FF" />
    </linearGradient></defs>
    {status === "available" && <path d="M3.5 17L0 20.5L3.5 21ZM26.5 17L30 20.5L26.5 21Z" fill={`url(#${gradient})`} style={{ fill: `url(#${gradient})` }} />}
    <path d={outline} fill={status === "available" ? `url(#${gradient})` : status === "maintenance" ? "rgba(242,176,30,.18)" : "none"}
      stroke={status === "maintenance" ? "#F2B01E" : status === "available" ? "none" : "rgba(255,255,255,.4)"}
      style={status === "available" ? { fill: `url(#${gradient})` } : undefined}
      strokeWidth={status === "maintenance" ? "2" : "1.5"} strokeDasharray={status === "rented" ? "4 3" : undefined} />
    {status === "available" ? <path d="M7 16Q15 12.5 23 16L21.5 23Q15 21 8.5 23ZM8.5 35Q15 37 21.5 35L23 39Q15 43 7 39Z" fill="#3F36C5" />
      : status !== "rented" && <Icon x="7" y="16" width="16" height="16" stroke={status === "maintenance" ? "#F2B01E" : "#fff"} strokeWidth="2" />}
  </svg>;
}

export function FleetParking({ vehicles, lang, onOpenVehicle, onOpenFleet, onFleetStatus, tools }: {
  vehicles?: readonly ParkingVehicle[];
  lang: Locale;
  onOpenVehicle?: (id: string) => void;
  onOpenFleet?: () => void;
  onFleetStatus?: (status: FleetSlice["id"]) => void;
  tools?: ReactNode;
}) {
  const fr = lang === "fr";
  const slots = parkingSlots(vehicles ?? []);
  const total = vehicles?.length ?? 0;
  const counts = new Map<ReturnType<typeof displayStatus>, number>();
  for (const vehicle of slots) {
    const status = displayStatus(vehicle.status);
    counts.set(status, (counts.get(status) ?? 0) + 1);
  }
  const count = (id: ReturnType<typeof displayStatus>) => counts.get(id) ?? 0;
  const legend = (["available", "rented", "maintenance", "reserved", "out", "unknown"] as const)
    .filter(id => ["available", "rented", "maintenance"].includes(id) || count(id) > 0);
  const summary = vehicles ? legend.map(id => `${labels[id][lang]} : ${formatCount(count(id))}`).join(", ")
    : fr ? "Données de flotte indisponibles" : "بيانات الأسطول غير متاحة";
  const vehicleLabel = (vehicle: ParkingVehicle) => {
    const status = displayStatus(vehicle.status);
    const label = status === "rented" && fr ? "Loué" : status === "reserved" && fr ? "Réservé"
      : status === "unknown" ? labels.unknown[lang] : FLEET_STATUS_LABEL[status][lang];
    return `${vehicle.plate} · ${label}`;
  };

  return <div className="parking-board">
    <header className="parking-heading">
      <h3 className="parking-title" id="pilot-kpi-available">{fr ? "Disponibilité de la flotte" : "توفر الأسطول"}</h3>
      <p className="parking-reading"><bdi>{vehicles ? formatCount(count("available")) : "—"}</bdi>
        {vehicles && <span>{fr ? `/ ${formatCount(total)} disponibles` : `/ ${formatCount(total)} متاحة`}</span>}
      </p>
    </header>

    <div className="parking-lot" role="group" aria-label={summary}>
      {!vehicles || total === 0 ? <p className="parking-empty">{vehicles
        ? (fr ? "Aucun véhicule dans la flotte" : "لا توجد مركبات في الأسطول")
        : (fr ? "Données de flotte indisponibles" : "بيانات الأسطول غير متاحة")}</p>
        : total <= 16 ? Array.from({ length: Math.ceil(total / 8) }, (_, row) =>
          <div className="parking-row" key={row}>
            {slots.slice(row * 8, (row + 1) * 8).map(vehicle => {
              const Tag = onOpenVehicle ? "button" : "span";
              return <Tag type={onOpenVehicle ? "button" : undefined} className="parking-bay" key={vehicle.id}
                aria-label={vehicleLabel(vehicle)} onClick={onOpenVehicle ? () => onOpenVehicle(vehicle.id) : undefined}>
                <ParkingCar status={displayStatus(vehicle.status)} />
              </Tag>;
            })}
          </div>)
        : <Popover>
          <PopoverTrigger asChild><button type="button" className="parking-proportions" aria-label={summary}>
            {legend.map(id => count(id) > 0 && <span key={id} data-status={id} style={{ flexGrow: count(id) }} />)}
          </button></PopoverTrigger>
          <PopoverContent className="parking-vehicle-list" align="center" collisionPadding={12} dir={fr ? "ltr" : "rtl"}>
            <h4>{fr ? "Véhicules de la flotte" : "مركبات الأسطول"}</h4>
            <div>{slots.map(vehicle => <button key={vehicle.id} type="button" onClick={() => onOpenVehicle?.(vehicle.id)}
              disabled={!onOpenVehicle}>{vehicleLabel(vehicle)}</button>)}</div>
            {onOpenFleet && <button type="button" className="parking-open-fleet" onClick={onOpenFleet}>
              {fr ? "Voir toute la flotte" : "عرض الأسطول بالكامل"}
            </button>}
          </PopoverContent>
        </Popover>}
    </div>

    <div className="parking-counts">
      {legend.map(id => {
        const Tag = vehicles && onFleetStatus && id !== "unknown" ? "button" : "div";
        return <Tag key={id} type={Tag === "button" ? "button" : undefined} data-compact="true"
          className="parking-count" data-status={id} onClick={Tag === "button" ? () => onFleetStatus?.(id as FleetSlice["id"]) : undefined}>
          <i aria-hidden="true"><span /></i><span>{labels[id][lang]}</span><bdi>{vehicles ? formatCount(count(id)) : "—"}</bdi>
        </Tag>;
      })}
    </div>
    {tools && <Popover>
      <PopoverTrigger asChild><button type="button" className="parking-tools-trigger">
        {fr ? "Occupation et disponibilité" : "الإشغال والتوفر"}
      </button></PopoverTrigger>
      <PopoverContent className="parking-tools-popover" align="start" collisionPadding={12} dir={fr ? "ltr" : "rtl"}>
        {tools}
      </PopoverContent>
    </Popover>}
  </div>;
}
