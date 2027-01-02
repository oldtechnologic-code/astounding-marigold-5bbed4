"use client";

import { useEffect, useState, type ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { daysDiff } from "@/lib/cockpit/dashboard-period";
import type { FleetSlice, Locale, ParkingVehicle } from "@/lib/cockpit/dashboard-types";
import { MoroccanPlate } from "./moroccan-plate";

const ranks: Record<string, number> = { available: 0, rented: 1, maintenance: 2, reserved: 3, out_of_service: 4 };

export function sortCompactFleet(vehicles: readonly ParkingVehicle[]): ParkingVehicle[] {
  return [...vehicles].sort((a, b) => {
    const rank = (ranks[a.status] ?? 5) - (ranks[b.status] ?? 5);
    if (rank) return rank;
    if (a.status === "rented" && b.status === "rented") {
      const left = Date.parse(a.returnAt ?? ""), right = Date.parse(b.returnAt ?? "");
      const diff = (Number.isFinite(left) ? left : Infinity) - (Number.isFinite(right) ? right : Infinity);
      if (diff) return diff;
    }
    return a.plate.localeCompare(b.plate) || a.id.localeCompare(b.id);
  });
}

export function compactFleetAction(vehicle: ParkingVehicle, handlers: {
  onOpenVehicle?: (id: string) => void;
  onReserveVehicle?: (id: string) => void;
  onOpenReservation?: (id: string) => void;
}): (() => void) | undefined {
  if (vehicle.status === "available" && handlers.onReserveVehicle) return () => handlers.onReserveVehicle!(vehicle.id);
  if (vehicle.status === "rented" && handlers.onOpenReservation && vehicle.reservationId) {
    return () => handlers.onOpenReservation!(vehicle.reservationId!);
  }
  // Keep the existing vehicle detail accessible when a reservation cannot be opened.
  return handlers.onOpenVehicle ? () => handlers.onOpenVehicle!(vehicle.id) : undefined;
}

function statusText(vehicle: ParkingVehicle, now: Date, fr: boolean) {
  if (vehicle.status === "available") return { primary: fr ? "Libre" : "متاحة" };
  if (vehicle.status === "maintenance") return { primary: fr ? "Atelier" : "الورشة" };
  if (vehicle.status === "reserved") return { primary: fr ? "Réservé" : "محجوزة" };
  if (vehicle.status === "out_of_service") return { primary: fr ? "Hors service" : "خارج الخدمة" };
  if (vehicle.status !== "rented") return { primary: fr ? "Indisponible" : "غير متاحة" };
  const date = new Date(vehicle.returnAt ?? "");
  if (Number.isNaN(date.getTime())) return { primary: fr ? "Retour —" : "عودة —" };
  if (date.getTime() < now.getTime()) return { primary: fr ? "En retard" : "متأخرة", overdue: true };
  const day = daysDiff(now, date);
  const locale = fr ? "fr-MA" : "ar-MA";
  const time = new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "Africa/Casablanca", numberingSystem: "latn" }).format(date);
  const label = day === 0 ? (fr ? "aujourd’hui" : "اليوم") : day === 1 ? (fr ? "demain" : "غداً")
    : new Intl.DateTimeFormat(locale, { ...(day < 7 ? { weekday: "short" as const } : { day: "numeric" as const, month: "short" as const }), timeZone: "Africa/Casablanca" }).format(date);
  return { primary: time, secondary: label };
}

export function FleetCompact({ vehicles, now, lang, onOpenVehicle, onOpenFleet, onReserveVehicle, onOpenReservation, onFleetStatus, tools }: {
  vehicles?: readonly ParkingVehicle[]; now: string; lang: Locale;
  onOpenVehicle?: (id: string) => void; onOpenFleet?: () => void;
  onReserveVehicle?: (id: string) => void; onOpenReservation?: (id: string) => void;
  onFleetStatus?: (status: FleetSlice["id"]) => void; tools?: ReactNode;
}) {
  const fr = lang === "fr";
  const [clock, setClock] = useState<string | null>(null);
  useEffect(() => {
    const timer = window.setInterval(() => setClock(new Date().toISOString()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  const referenceTime = clock && Date.parse(clock) > Date.parse(now) ? clock : now;
  const sorted = sortCompactFleet(vehicles ?? []);
  const count = (status: string) => sorted.filter(v => v.status === status).length;
  const available = count("available"), rented = count("rented"), maintenance = count("maintenance");
  const summary = fr ? `${available} libres, ${rented} loués, ${maintenance} à l’atelier` : `${available} متاحة، ${rented} مؤجرة، ${maintenance} في الورشة`;
  const statuses = [
    { id: "available" as const, label: fr ? "Disponibles" : "متاحة", value: available },
    { id: "rented" as const, label: fr ? "Loués" : "مؤجرة", value: rented },
    { id: "maintenance" as const, label: fr ? "Maintenance" : "الصيانة", value: maintenance },
    { id: "reserved" as const, label: fr ? "Réservés" : "محجوزة", value: count("reserved") },
    { id: "out" as const, label: fr ? "Hors service" : "خارج الخدمة", value: count("out_of_service") },
  ];
  return <div className="fleet-compact">
    <header className="fleet-compact-heading">
      <div><h3 id="pilot-kpi-available">{fr ? "Disponibilité de la flotte" : "توفر الأسطول"}</h3>
        <p>{vehicles ? (fr ? `${rented} ${rented === 1 ? "loué" : "loués"}, ${maintenance} à l’atelier` : `${rented} مؤجرة، ${maintenance} في الورشة`) : (fr ? "Données indisponibles" : "البيانات غير متاحة")}</p></div>
      <div className="fleet-compact-count"><bdi>{vehicles ? available : "—"}</bdi>{vehicles && <><span>/{vehicles.length}</span><small>{fr ? "libres" : "متاحة"}</small></>}</div>
    </header>
    {vehicles && sorted.length > 0 && <div className="fleet-compact-bar" role="img" aria-label={summary}>
      {sorted.map(v => <span key={v.id} data-status={v.status} />)}
    </div>}
    {!vehicles || !sorted.length ? <p className="fleet-compact-empty">{vehicles ? (fr ? "Aucun véhicule dans la flotte" : "لا توجد مركبات في الأسطول") : (fr ? "Données de flotte indisponibles" : "بيانات الأسطول غير متاحة")}</p>
      : <div className="fleet-compact-grid">{sorted.slice(0, 8).map(vehicle => {
        const status = statusText(vehicle, new Date(referenceTime), fr);
        const name = [vehicle.brand, vehicle.model].filter(Boolean).join(" ") || (fr ? "Véhicule" : "مركبة");
        const action = compactFleetAction(vehicle, { onReserveVehicle, onOpenReservation, onOpenVehicle });
        return <button type="button" className="fleet-compact-vehicle" key={vehicle.id} disabled={!action}
          aria-label={`${name} · ${vehicle.plate} · ${status.primary}${status.secondary ? ` ${status.secondary}` : ""}`} onClick={action || undefined}>
          <span className="fleet-compact-identity"><b title={name}>{name}</b><MoroccanPlate plate={vehicle.plate} size="sm" /></span>
          <span className="fleet-compact-status" data-status={vehicle.status} data-overdue={status.overdue || undefined}>
            <bdi>{status.primary}</bdi>{status.secondary && <small>{status.secondary}</small>}
          </span>
        </button>;
      })}</div>}
    {vehicles && sorted.length > 8 && onOpenFleet && <button type="button" className="fleet-compact-more" onClick={onOpenFleet}>{fr ? `Voir les ${sorted.length} véhicules` : `عرض المركبات ${sorted.length}`}</button>}
    {tools && <Popover><PopoverTrigger asChild><button type="button" className="fleet-compact-tools">{fr ? "Occupation et disponibilité" : "الإشغال والتوفر"}<ChevronRight size={18} aria-hidden="true" /></button></PopoverTrigger>
      <PopoverContent className="parking-tools-popover" align="start" collisionPadding={12} dir={fr ? "ltr" : "rtl"}>
        {tools}
        {onFleetStatus && vehicles && <div className="fleet-compact-filters">{statuses.filter(s => s.value > 0).map(s => <button key={s.id} type="button" onClick={() => onFleetStatus(s.id)}>{s.label} · {s.value}</button>)}</div>}
      </PopoverContent></Popover>}
  </div>;
}
