import { NextResponse } from "next/server";
import { serveVehicleImage } from "@/lib/serve-vehicle-image";

/**
 * GET /api/public/vehicles/[id]/image/[version]
 *
 * `version` = `<updatedAt_ms>-<md5>`. Elle n'est pas une clé de lecture :
 * elle change quand la photo change, pour que le navigateur, le CDN et
 * l'optimiseur Next (qui ne s'invalident pas tout seuls) lâchent l'ancienne.
 */
export const dynamic = "force-dynamic";

const VERSION = /^[0-9]{1,16}-[a-f0-9]{12}$/;

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string; version: string }> }
) {
  const { id, version } = await params;
  if (!VERSION.test(version)) return new NextResponse(null, { status: 400 });
  return serveVehicleImage(id, req, { versioned: true });
}
