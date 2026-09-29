import { NextResponse } from "next/server";
import { getVehicles, PUBLIC_FLEET_MAX_ROWS, isRepositoryUnavailableError } from "@/lib/repo";
import { rateLimit, getClientIp } from "@/lib/rate-limit";

/**
 * GET /api/public/vehicles — flotte publique (lecture seule, même base).
 */
export const dynamic = "force-dynamic";

const DEFAULT_LIMIT = 100;

function readInt(raw: string | null, fallback: number): number {
  const n = Number.parseInt(raw ?? "", 10);
  return Number.isFinite(n) ? n : fallback;
}

export async function GET(req: Request) {
  // Route pollée par le frontend : limiter avant toute requête DB.
  const rl = await rateLimit(`vehicles:${getClientIp(req)}`, 120);
  if (!rl.ok) {
    return NextResponse.json({ error: "Trop de requêtes" }, { status: 429 });
  }

  const { searchParams } = new URL(req.url);
  const limit = Math.min(
    Math.max(readInt(searchParams.get("limit"), DEFAULT_LIMIT), 1),
    PUBLIC_FLEET_MAX_ROWS
  );
  const offset = Math.max(readInt(searchParams.get("offset"), 0), 0);

  try {
    const vehicles = await getVehicles({ includeUnavailable: true, limit, offset });
    const safe = vehicles.map(({ plate: _plate, ...v }) => v);
    return NextResponse.json(safe, {
      headers: {
        "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60",
        "X-Fleet-Limit": String(limit),
        "X-Fleet-Offset": String(offset),
      },
    });
  } catch (e) {
    if (isRepositoryUnavailableError(e)) {
      return NextResponse.json(
        { error: "Service flotte temporairement indisponible. Réessayez dans quelques minutes." },
        { status: 503 }
      );
    }
    console.error("[vehicles] erreur inattendue", e);
    return NextResponse.json({ error: "Une erreur technique est survenue." }, { status: 500 });
  }
}
