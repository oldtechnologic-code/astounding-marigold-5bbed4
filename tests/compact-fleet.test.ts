import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { FleetCompact, compactFleetAction, sortCompactFleet } from "@/components/cockpit/pilot/fleet-compact";
import type { ParkingVehicle } from "@/lib/cockpit/dashboard-types";

const vehicles: ParkingVehicle[] = [
  { id: "m", plate: "11111-أ-1", brand: "Seat", model: "Ateca", status: "maintenance" },
  { id: "late", plate: "22222-ب-1", brand: "Opel", model: "Astra", status: "rented", returnAt: "2027-01-02T10:00:00Z", reservationId: "r-late" },
  { id: "free", plate: "33333-ط-1", brand: "Dacia", model: "Logan", status: "available" },
  { id: "future", plate: "44444-د-1", brand: "Peugeot", model: "208", status: "rented", returnAt: "2027-01-04T12:00:00Z", reservationId: "r-future" },
  { id: "unknown", plate: "55555-أ-1", status: "other" },
];
const render = (items?: ParkingVehicle[]) => renderToStaticMarkup(createElement(FleetCompact, {
  vehicles: items, now: "2027-01-02T12:00:00Z", lang: "fr", onOpenVehicle: () => {}, onOpenFleet: () => {},
  onReserveVehicle: () => {}, onOpenReservation: () => {}, tools: createElement("p", null, "Outils"),
}));

describe("carte compacte de flotte", () => {
  it("trie les véhicules selon leur statut et le prochain retour, sans modifier la source", () => {
    expect(sortCompactFleet(vehicles).map(v => v.id)).toEqual(["free", "late", "future", "m", "unknown"]);
    expect(vehicles[0].id).toBe("m");
  });
  it("annonce les véritables statuts, la plaque et le retard dès l’heure prévue", () => {
    const html = render(vehicles);
    expect(html).toContain("2 loués, 1 à l’atelier");
    expect(html).toContain("Dacia Logan · 33333-ط-1 · Libre");
    expect(html).toContain("En retard");
    expect(html).toContain("Atelier");
    expect(html).toContain("Indisponible");
    expect(html).not.toContain("parking-car");
  });
  it("ouvre une réservation préremplie, le dossier loué ou la fiche atelier selon le statut", () => {
    const onReserveVehicle = vi.fn(), onOpenReservation = vi.fn(), onOpenVehicle = vi.fn();
    const handlers = { onReserveVehicle, onOpenReservation, onOpenVehicle };
    for (const vehicle of vehicles.slice(0, 3)) compactFleetAction(vehicle, handlers)?.();
    expect(onReserveVehicle).toHaveBeenCalledWith("free");
    expect(onOpenReservation).toHaveBeenCalledWith("r-late");
    expect(onOpenVehicle).toHaveBeenCalledWith("m");
    compactFleetAction({ id: "x", plate: "x", status: "rented" }, handlers)?.();
    expect(onOpenVehicle).toHaveBeenCalledWith("x");
    expect(compactFleetAction(vehicles[2], {})).toBeUndefined();
  });
  it("limite les cases à huit mais conserve un segment par véhicule", () => {
    const many = Array.from({ length: 9 }, (_, i) => ({ id: String(i), plate: `${i}-A-1`, status: "available" }));
    const html = render(many);
    expect(html.match(/class="fleet-compact-vehicle"/g)).toHaveLength(8);
    expect(html.match(/data-status="available"/g)).toHaveLength(17);
    expect(html).toContain("Voir les 9 véhicules");
  });
  it("distingue une flotte vide de données indisponibles", () => {
    expect(render([])).toContain("Aucun véhicule dans la flotte");
    expect(render(undefined)).toContain("Données de flotte indisponibles");
  });
});
