import { NextResponse } from "next/server";
import { getVehicles, PUBLIC_FLEET_MAX_ROWS } from "@/lib/repo";

/**
 * GET /api/public/vehicles — flotte publique (lecture seule, même base).
 * Aucune plaque exposée, aucune photo transférée : `imageUrl` est l'URL du
 * endpoint image (`/api/public/vehicles/<id>/image/<version>`), pas la data
 * URL base64. Le client qui suit cette URL la reçoit une fois, puis la
 * garde un an (`immutable`) — la revalidation par ETag ne relit jamais le blob.
 *
 * Pagination : `?limit=` (1..200, défaut 100) et `?offset=` (>= 0). La
 * requête SQL est toujours bornée (LIMIT/OFFSET), jamais un SELECT de table.
 *
 * Cache : ce endpoint est le rafraîchissement du statut côté client (toutes
 * les 30 s par visiteur). Il était `no-store`, donc chaque visiteur, chaque
 * onglet, déclenchait une requête base. `s-maxage=30` laisse le CDN absorber
 * tout le trafic et rafraîchit au rythme du poll : la fraîcheur perçue est
 * identique (30 s), la charge base divisée par le nombre de visiteurs.
 */
export const dynamic = "force-dynamic";

const DEFAULT_LIMIT = 100;

function readInt(raw: string | null, fallback: number): number {
  const n = Number.parseInt(raw ?? "", 10);
  return Number.isFinite(n) ? n : fallback;
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const limit = Math.min(
    Math.max(readInt(searchParams.get("limit"), DEFAULT_LIMIT), 1),
    PUBLIC_FLEET_MAX_ROWS
  );
  const offset = Math.max(readInt(searchParams.get("offset"), 0), 0);

  const vehicles = await getVehicles({ includeUnavailable: true, limit, offset });
  const safe = vehicles.map(({ plate: _plate, ...v }) => v);
  return NextResponse.json(safe, {
    headers: {
      "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60",
      "X-Fleet-Limit": String(limit),
      "X-Fleet-Offset": String(offset),
    },
  });
}
