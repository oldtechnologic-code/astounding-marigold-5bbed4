import { NextResponse } from "next/server";
import { serveVehicleImage } from "@/lib/serve-vehicle-image";

/**
 * GET /api/public/vehicles/[id]/image/[version]
 *
 * `version` = `updatedAt` du véhicule en millisecondes (source :
 * lib/vehicle-image-url.ts). Elle n'est pas une clé de lecture : elle
 * change quand la fiche change (photo comprise), pour que le navigateur,
 * le CDN et l'optimiseur Next — qui ne s'invalident pas tout seuls —
 * lâchent l'ancienne image.
 *
 * L'ancien format `<updatedAt_ms>-<md5(imageUrl)>` reste accepté le temps
 * que les HTML déjà en cache expirent ; le md5 obligeait Postgres à lire
 * la data URL base64 entière, il n'est plus calculé.
 */
export const dynamic = "force-dynamic";

/** `<updatedAt ms>` (format courant) ou `<ms>-<md5>` (legacy). */
const VERSION = /^(?:[0-9]{1,16}|[0-9]{1,16}-[a-f0-9]{12})$/;

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string; version: string }> }
) {
  const { id, version } = await params;
  if (!VERSION.test(version)) {
    return new NextResponse(null, { status: 400, headers: { "Cache-Control": "no-store" } });
  }
  return serveVehicleImage(id, req, { version });
}
