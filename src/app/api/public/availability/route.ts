import { NextResponse } from "next/server";
import { z } from "zod";
import { getVehicleById, checkAvailability, computePricing, isRepositoryUnavailableError } from "@/lib/repo";
import { rateLimit, getClientIp } from "@/lib/rate-limit";
import {
  FIRST_BOOKING_MIN_DAYS,
  applyFirstBookingDiscount,
} from "@/lib/first-reservation";
import { MAX_OPTION_SELECTIONS, isKnownOptionId, uniqueOptionIds } from "@/lib/options";
import { parseIsoDateTime, validateRentalPeriod } from "@/lib/validation";

const schema = z.object({
  vehicleId: z.string().trim().min(1).max(100),
  startDate: z.string().trim().min(1).max(64),
  endDate: z.string().trim().min(1).max(64),
  options: z.string().trim().max(800).optional().default(""),
  firstReservation: z.enum(["0", "1"]).optional(),
});

function parseOptionsParam(raw: string): string[] | null {
  if (!raw) return [];
  const ids = raw.split(",").map((s) => s.trim()).filter(Boolean);
  if (ids.length > MAX_OPTION_SELECTIONS) return null;
  if (!ids.every(isKnownOptionId)) return null;
  return uniqueOptionIds(ids);
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const parsed = schema.safeParse({
    vehicleId: searchParams.get("vehicleId"),
    startDate: searchParams.get("startDate"),
    endDate: searchParams.get("endDate"),
    options: searchParams.get("options") ?? "",
    firstReservation: searchParams.get("firstReservation") ?? undefined,
  });
  if (!parsed.success) {
    return NextResponse.json({ error: "Paramètres invalides" }, { status: 400 });
  }

  // Rate limit : 60 requêtes / minute / IP, avant accès DB.
  const rl = await rateLimit(`availability:${getClientIp(req)}`, 60);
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

  const options = parseOptionsParam(parsed.data.options);
  if (!options) {
    return NextResponse.json({ error: "Options invalides" }, { status: 400 });
  }

  try {
    const vehicle = await getVehicleById(vehicleId);
    if (!vehicle) {
      return NextResponse.json({ error: "Véhicule introuvable" }, { status: 404 });
    }

    // RÉDUCTION « PREMIÈRE RÉSERVATION » — affichage uniquement ;
    // l'éligibilité réelle est vérifiée à l'enregistrement.
    let pricing = computePricing(vehicle.category, period.start, period.end, options);
    const firstBookingDiscount =
      parsed.data.firstReservation === "1" &&
      pricing.days >= FIRST_BOOKING_MIN_DAYS;
    if (firstBookingDiscount) {
      pricing = applyFirstBookingDiscount(pricing);
    }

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
      firstBookingDiscount,
    });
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
