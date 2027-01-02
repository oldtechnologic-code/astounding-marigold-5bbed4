import type { ParkingVehicle } from "./dashboard-types";

export const PARKING_COLUMNS = 4;
export const PARKING_LIMIT = 12;

/** Keep the order independent of status. Only displace occupants when an
 * available vehicle outside the first twelve needs to be shown. */
export function parkingSlots(vehicles: readonly ParkingVehicle[]) {
  const stable = [...vehicles].sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  const shown = stable.slice(0, PARKING_LIMIT);
  const extraAvailable = stable.slice(PARKING_LIMIT).filter(vehicle => vehicle.status === "available");
  // Retain the earliest occupants when several bays can be used.
  if (extraAvailable.length > 0) {
    const replaceable = shown.flatMap((vehicle, i) => vehicle.status === "available" ? [] : [i]);
    replaceable.slice(-extraAvailable.length).forEach((slot, i) => { shown[slot] = extraAvailable[i]; });
  }
  const size = Math.max(2, Math.ceil(shown.length / PARKING_COLUMNS)) * PARKING_COLUMNS;
  return Array.from({ length: size }, (_, i) => shown[i] ?? null);
}
