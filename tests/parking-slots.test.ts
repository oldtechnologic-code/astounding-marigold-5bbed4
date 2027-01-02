import { describe, expect, it } from "vitest";
import { parkingSlots } from "@/lib/cockpit/parking-slots";

describe("Parking compact de la flotte", () => {
  it("regroupe les statuts demandés tout en conservant un ordre stable à statut égal", () => {
    const cars = [
      { id: "b", plate: "2", status: "rented" },
      { id: "d", plate: "4", status: "maintenance" },
      { id: "a", plate: "1", status: "available" },
      { id: "c", plate: "3", status: "available" },
      { id: "e", plate: "5", status: "reserved" },
    ];
    expect(parkingSlots(cars).map(car => car.id)).toEqual(["a", "c", "b", "d", "e"]);
    expect(parkingSlots([...cars].reverse()).map(car => car.id)).toEqual(["a", "c", "b", "d", "e"]);
  });

  it("ne masque aucun véhicule dans une flotte de plus de douze", () => {
    const cars = Array.from({ length: 14 }, (_, i) => ({
      id: String(i).padStart(2, "0"), plate: String(i), status: i % 2 ? "rented" : "available",
    }));
    const result = parkingSlots(cars);
    expect(result).toHaveLength(14);
    expect(new Set(result.map(car => car.id))).toEqual(new Set(cars.map(car => car.id)));
    expect(result.slice(0, 7).every(car => car.status === "available")).toBe(true);
  });
});
