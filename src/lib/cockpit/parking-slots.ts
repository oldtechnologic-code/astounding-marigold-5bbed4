import type { ParkingVehicle } from "./dashboard-types";

const statusOrder: Record<string, number> = {
  available: 0, rented: 1, maintenance: 2, reserved: 3, out_of_service: 4,
};

/** Stable within each status; all vehicles remain reachable in the scrolling row. */
export function parkingSlots(vehicles: readonly ParkingVehicle[]) {
  return [...vehicles].sort((a, b) =>
    (statusOrder[a.status] ?? 5) - (statusOrder[b.status] ?? 5)
    || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}
