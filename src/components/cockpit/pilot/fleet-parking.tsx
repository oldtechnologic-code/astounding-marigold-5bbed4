"use client";

import { ArrowRight, CalendarDays, CircleOff, KeyRound, Wrench } from "lucide-react";
import type { FleetSlice, Locale, ParkingVehicle } from "@/lib/cockpit/dashboard-types";
import { formatCount } from "@/lib/cockpit/dashboard-cockpit";
import { FLEET_STATUS_LABEL } from "@/lib/cockpit/fleet-rules";
import { PARKING_COLUMNS, PARKING_LIMIT, parkingSlots } from "@/lib/cockpit/parking-slots";

const labels = {
  available: { fr: "Disponibles", ar: "متاحة" },
  rented: { fr: "Loués", ar: "مؤجرة" },
  maintenance: FLEET_STATUS_LABEL.maintenance,
  reserved: FLEET_STATUS_LABEL.reserved,
  out: FLEET_STATUS_LABEL.out,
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
  const Icon = status === "rented" ? KeyRound : status === "maintenance" ? Wrench
    : status === "reserved" ? CalendarDays : CircleOff;
  return <span className="parking-car" aria-hidden="true">
    {status === "available" ? <><i className="parking-windshield" /><i className="parking-rear-window" /></>
      : <Icon size={16} strokeWidth={2.25} />}
  </span>;
}

export function FleetParking({ vehicles, lang, onOpenVehicle, onOpenFleet, onFleetStatus }: {
  vehicles?: readonly ParkingVehicle[];
  lang: Locale;
  onOpenVehicle?: (id: string) => void;
  onOpenFleet?: () => void;
  onFleetStatus?: (status: FleetSlice["id"]) => void;
}) {
  const fr = lang === "fr";
  const slots = parkingSlots(vehicles ?? []);
  const total = vehicles?.length ?? 0;
  const rowCount = slots.length / PARKING_COLUMNS;
  const counts = new Map<ReturnType<typeof displayStatus>, number>();
  for (const vehicle of vehicles ?? []) {
    const status = displayStatus(vehicle.status);
    counts.set(status, (counts.get(status) ?? 0) + 1);
  }
  const count = (id: FleetSlice["id"]) => counts.get(id) ?? 0;
  const available = count("available");
  const rented = count("rented");
  const percent = new Intl.NumberFormat(fr ? "fr-MA" : "ar-MA", { style: "percent" });
  const badge = total > 0 && rented === total ? (fr ? "Tout est loué" : "الكل مؤجر")
    : fr ? `${percent.format(total ? rented / total : 0)} louées`
      : `${percent.format(total ? rented / total : 0)} مؤجرة`;
  const extras = (["reserved", "out"] as const).filter(id => vehicles && count(id) > 0);

  return <div className="parking-board">
    <header className="parking-heading">
      <h3 className="parking-title" id="pilot-kpi-available">{fr ? "Disponibilité de la flotte" : "توفر الأسطول"}</h3>
      {vehicles && <span className="parking-badge">{badge}</span>}
    </header>
    <p className="parking-reading">
      <bdi>{vehicles ? formatCount(available) : "—"}</bdi>
      <span>{vehicles ? fr ? `sur ${formatCount(total)} ${total === 1 ? "voiture prête" : "voitures prêtes"}`
        : `من ${formatCount(total)} مركبة جاهزة`
        : fr ? "Données de flotte indisponibles" : "بيانات الأسطول غير متاحة"}</span>
    </p>
    <div className="parking-lot">
      {Array.from({ length: rowCount }, (_, row) =>
        <div key={row} className="parking-row">
          {slots.slice(row * PARKING_COLUMNS, (row + 1) * PARKING_COLUMNS).map((vehicle, col) => {
            if (!vehicle) return <span className="parking-bay" key={`empty-${col}`} aria-hidden="true" />;
            const status = displayStatus(vehicle.status);
            const label = status === "rented" && fr ? "Loué" : status === "reserved" && fr ? "Réservé"
              : status === "unknown" ? (fr ? "Statut inconnu" : "حالة غير معروفة") : FLEET_STATUS_LABEL[status][lang];
            const Tag = onOpenVehicle ? "button" : "span";
            return <Tag type={onOpenVehicle ? "button" : undefined} className="parking-bay" data-status={status} key={vehicle.id}
              aria-label={`${vehicle.plate} · ${label}`} onClick={onOpenVehicle ? () => onOpenVehicle(vehicle.id) : undefined}>
              <ParkingCar status={status} />
              <span>{label}</span>
            </Tag>;
          })}
        </div>
      )}
    </div>
    <div className="parking-counts">
      {(["available", "rented", "maintenance"] as const).map(id => {
        const Tag = vehicles && onFleetStatus ? "button" : "div";
        return <Tag key={id} type={Tag === "button" ? "button" : undefined}
          className="parking-count" data-status={id} onClick={Tag === "button" ? () => onFleetStatus?.(id) : undefined}>
          <bdi>{vehicles ? formatCount(count(id)) : "—"}</bdi>
          <span><i aria-hidden="true" />{labels[id][lang]}</span>
        </Tag>;
      })}
    </div>
    {extras.length > 0 && onFleetStatus && <div className="parking-extra-status">
      {extras.map(id => <button key={id} type="button" onClick={() => onFleetStatus(id)}>{labels[id][lang]} · {formatCount(count(id))}</button>)}
    </div>}
    {total > PARKING_LIMIT && onOpenFleet && <button type="button" className="parking-fleet-link" onClick={onOpenFleet}>
      {fr ? "Voir toute la flotte" : "عرض الأسطول بالكامل"} <ArrowRight className="pilot-dir" size={16} aria-hidden="true" />
    </button>}
  </div>;
}
