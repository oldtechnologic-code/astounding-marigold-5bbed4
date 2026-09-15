import { NextResponse } from "next/server";
import { z } from "zod";
import { periodBounds, searchFleetAvailability } from "@/lib/repo";
import { rateLimit, getClientIp } from "@/lib/rate-limit";
import type { AvailabilitySearchResponse } from "@/lib/types";

/**
 * GET /api/public/search — recherche de disponibilité sur toute la flotte.
 *
 * C'est le point d'entrée du moteur d'accueil : le client ne choisit plus un
 * véhicule à l'avance, il envoie une période (dates seules) et deux lieux, et
 * reçoit les véhicules libres, déjà tarifiés pour la période. Lecture seule,
 * aucune plaque exposée, aucun état écrit.
 *
 * `startDate` / `endDate` sont des dates calendaires (YYYY-MM-DD) : pas d'heure
 * côté client, donc pas d'heure côté contrat — la journée est ouverte et
 * refermée à l'heure conventionnelle de l'agence (PICKUP_HOUR).
 */
export const dynamic = "force-dynamic";

const MAX_DAYS = 365;

const schema = z.object({
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "date attendue"),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "date attendue"),
  pickup: z.string().trim().max(160).optional().default(""),
  dropoff: z.string().trim().max(160).optional().default(""),
  sort: z.enum(["price_asc", "price_desc", "year_desc"]).optional().default("price_asc"),
});

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const parsed = schema.safeParse({
    startDate: searchParams.get("startDate"),
    endDate: searchParams.get("endDate"),
    pickup: searchParams.get("pickup") ?? "",
    dropoff: searchParams.get("dropoff") ?? "",
    sort: searchParams.get("sort") ?? undefined,
  });
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dates invalides — la date de retour doit suivre la date de départ." },
      { status: 400 }
    );
  }

  // Rate limit : 40 recherches / minute / IP (la requête balaie la flotte).
  const rl = rateLimit(`search:${getClientIp(req)}`, 40);
  if (!rl.ok) {
    return NextResponse.json({ error: "Trop de requêtes" }, { status: 429 });
  }

  const { startDate, endDate, pickup, dropoff, sort } = parsed.data;
  const bounds = periodBounds(startDate, endDate);
  if (!bounds) {
    return NextResponse.json(
      { error: "Dates invalides — la date de retour doit suivre la date de départ." },
      { status: 400 }
    );
  }
  if (bounds.days > MAX_DAYS) {
    return NextResponse.json(
      { error: `Durée maximale en ligne : ${MAX_DAYS} jours. Contactez-nous pour une longue durée.` },
      { status: 400 }
    );
  }

  const { fleetCount, busyCount, results } = await searchFleetAvailability(
    bounds.start,
    bounds.end,
    sort
  );

  const body: AvailabilitySearchResponse = {
    period: { startDate, endDate, days: bounds.days },
    pickupLocation: pickup,
    dropoffLocation: dropoff,
    fleetCount,
    busyCount,
    results,
  };

  return NextResponse.json(body, { headers: { "Cache-Control": "no-store, max-age=0" } });
}
