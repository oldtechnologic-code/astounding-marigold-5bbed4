import { NextResponse } from "next/server";
import { z } from "zod";
import { getVehicleById, checkAvailability, computePricing, isRepositoryUnavailableError } from "@/lib/repo";
import { rateLimit, getClientIp } from "@/lib/rate-limit";
import { parseIsoDateTime, validateRentalPeriod } from "@/lib/validation";

export const dynamic = "force-dynamic";

const schema = z.object({
  vehicleId: z.string().trim().min(1).max(100),
  startDate: z.string().trim().min(1).max(64),
  endDate: z.string().trim().min(1).max(64),
  // Extras supprimés — le champ reste accepté (vide par défaut) pour rétrocompatibilité
  options: z.string().trim().max(800).optional().default(""),
});

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const parsed = schema.safeParse({
    vehicleId: searchParams.get("vehicleId"),
    startDate: searchParams.get("startDate"),
    endDate: searchParams.get("endDate"),
    options: searchParams.get("options") ?? "",
  });
  if (!parsed.success) {
    return NextResponse.json({ error: "Paramètres invalides" }, { status: 400 });
  }

  const rl = await rateLimit("availability", getClientIp(req), 60);
  if (!rl.ok) {
    return NextResponse.json({ error: "Trop de requêtes" }, { status: 429 });
  }

  const { vehicleId, startDate, endDate } = parsed.data;
  const start = parseIsoDateTime(startDate);
  const end = parseIsoDateTime(endDate);
  const period = start && end ? validateRentalPeriod(start, end) : { error: "Dates invalides" };
  if ("error" in period) {
    return NextResponse.json({ error: period.error }, { status: 400 });
  }

  // Les anciennes options restent acceptées pour compatibilité, mais sont ignorées.
  // Les totaux viennent exclusivement du calcul TTC canonique.
  const options: string[] = [];

  try {
    const vehicle = await getVehicleById(vehicleId);
    if (!vehicle) {
      return NextResponse.json({ error: "Véhicule introuvable" }, { status: 404 });
    }

    const pricing = computePricing(vehicle.category, period.start, period.end, options);

    const available = await checkAvailability(vehicle.id, period.start, period.end);

    return NextResponse.json({
      available,
      vehicle: {
        id: vehicle.id,
        brand: vehicle.brand,
        model: vehicle.model,
        category: vehicle.category,
      },
      pricing,
    }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch (e) {
    if (isRepositoryUnavailableError(e)) {
      return NextResponse.json(
        { error: "Service de disponibilité temporairement indisponible. Réessayez dans quelques minutes." },
        { status: 503 }
      );
    }
    console.error("[availability] erreur inattendue", e);
    return NextResponse.json({ error: "Une erreur technique est survenue." }, { status: 500 });
  }
}
