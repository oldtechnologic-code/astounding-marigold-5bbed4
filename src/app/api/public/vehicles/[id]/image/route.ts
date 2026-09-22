import { serveVehicleImage } from "@/lib/serve-vehicle-image";

/**
 * GET /api/public/vehicles/[id]/image
 * Ancienne URL, sans version. Conservée pour les pages déjà en cache.
 * Cache court : les pages neuves utilisent /image/<version>.
 */
export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return serveVehicleImage(id, req, { versioned: false });
}
