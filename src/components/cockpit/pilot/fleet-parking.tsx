import type { FleetSlice } from "@/lib/cockpit/dashboard-types";

/** Au-delà, les segments deviennent illisibles : la barre proportionnelle prend le relais. */
export const PARKING_LIMIT = 28;

/** Le parc en segments : un par véhicule, coloré par statut. */
export function FleetParking({ fleet }: { fleet: readonly FleetSlice[] }) {
  const bays = fleet.flatMap(slice => Array.from({ length: slice.count }, () => slice.id));
  return <span className="fleet-parking" aria-hidden="true"
    style={{ "--bays": bays.length > 14 ? Math.ceil(bays.length / 2) : Math.max(bays.length, 7) } as React.CSSProperties}>
    {bays.map((id, index) => <span key={index} className="fleet-bay" data-fleet={id} />)}
  </span>;
}
