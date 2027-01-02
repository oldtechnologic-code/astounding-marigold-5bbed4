import { describe, expect, it } from "vitest";
import { parkingSlots } from "@/lib/cockpit/parking-slots";

const fleet = (size: number) => Array.from({ length: size }, (_, i) => ({
  id: String(i + 1).padStart(2, "0"),
  plate: `${i + 1}-A-1`,
  status: "rented",
}));

describe("Parking de la flotte", () => {
  it("conserve les places si l’ordre de réponse ou les statuts changent", () => {
    const vehicles = fleet(8);
    const first = parkingSlots(vehicles).map(vehicle => vehicle?.id);
    const refreshed = vehicles.map((vehicle, i) => i === 3 ? { ...vehicle, status: "available" } : vehicle).reverse();
    expect(parkingSlots(refreshed).map(vehicle => vehicle?.id)).toEqual(first);
  });

  it("réserve la priorité aux disponibles au-delà de 12 sans déplacer les autres occupants", () => {
    const vehicles = fleet(14);
    vehicles[0].status = "available";
    vehicles[12].status = "available";
    vehicles[13].status = "available";
    const slots = parkingSlots(vehicles);
    expect(slots.slice(0, 10)).toEqual(vehicles.slice(0, 10));
    expect(slots.slice(10)).toEqual([vehicles[12], vehicles[13]]);
  });
});
