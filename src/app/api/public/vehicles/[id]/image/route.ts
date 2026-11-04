import { serveVehicleImage } from "@/lib/serve-vehicle-image";

/**
 * GET /api/public/vehicles/[id]/image
 * Ancienne URL, sans version — conservée pour le HTML déjà en cache.
 * Les pages neuves utilisent /image/<version> : la version n'est pas une
 * clé de lecture, elle autorise seulement un cache `immutable` d'un an.
 *
 * Réponse conditionnelle : l'ETag est dérivé de `updatedAt` (jamais du
 * blob). Un client qui revalide reçoit 304 sans que la photo soit lue.
 */
export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return serveVehicleImage(id, req);
}
