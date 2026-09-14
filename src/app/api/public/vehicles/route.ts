import { NextResponse } from "next/server";
import { getVehicles } from "@/lib/repo";

/** GET /api/public/vehicles — flotte publique (lecture seule, même base). Aucune plaque exposée. */
// This endpoint is intentionally uncached: it is the read-only refresh used
// by the public fleet UI to reflect the management system's current status.
export const dynamic = "force-dynamic";

export async function GET() {
  const vehicles = await getVehicles({ includeUnavailable: true });
  const safe = vehicles.map(({ plate: _plate, ...v }) => v);
  return NextResponse.json(safe, {
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
}
