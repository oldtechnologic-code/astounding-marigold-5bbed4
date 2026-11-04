import { NextResponse } from "next/server";
import { z } from "zod";
import { searchFleetAvailability, isRepositoryUnavailableError } from "@/lib/repo";
import { rateLimit, getClientIp } from "@/lib/rate-limit";
import { parseDateOnly, validateRentalPeriod } from "@/lib/validation";
import { moroccoDateTimeToMs } from "@/lib/morocco-time";
import type { AvailabilitySearchResponse } from "@/lib/types";

/**
 * GET /api/public/search — recherche de disponibilité sur toute la flotte.
 */
export const dynamic = "force-dynamic";

const schema = z.object({
  startDate: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "date attendue"),
  endDate: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "date attendue"),
  /* Heure de prise en charge choisie (HH:MM, heure du Maroc), facultative :
     elle ne sert QU'AU contrôle « dans le passé ». La période tarifée et la
     disponibilité restent calendaires (PICKUP_HOUR), comme avant. */
  startTime: z.string().trim().regex(/^\d{2}:\d{2}$/, "heure attendue").optional(),
  pickup: z.string().trim().max(200).optional().default(""),
  dropoff: z.string().trim().max(200).optional().default(""),
  sort: z.enum(["price_asc", "price_desc", "year_desc"]).optional().default("price_asc"),
});

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const parsed = schema.safeParse({
    startDate: searchParams.get("startDate"),
    endDate: searchParams.get("endDate"),
    startTime: searchParams.get("startTime") ?? undefined,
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
  const rl = await rateLimit("search", getClientIp(req), 40);
  if (!rl.ok) {
    return NextResponse.json({ error: "Trop de requêtes" }, { status: 429 });
  }

  const { startDate, endDate, startTime, pickup, dropoff, sort } = parsed.data;
  const start = parseDateOnly(startDate);
  const end = parseDateOnly(endDate);
  /* Instant réel de prise en charge (date + heure, heure du Maroc = UTC +
     MOROCCO_UTC_OFFSET_MINUTES) : c'est lui qui est comparé à « maintenant ».
     Sans heure, l'ancien comportement (borne calendaire) est conservé ; une
     heure impossible (25:00) donne un Date invalide, refusé par la validation. */
  const pickupAt = startTime ? new Date(moroccoDateTimeToMs(startDate, startTime)) : start;
  const period =
    start && end && pickupAt
      ? validateRentalPeriod(start, end, new Date(), pickupAt)
      : { error: "Dates invalides" };
  if ("error" in period) {
    return NextResponse.json({ error: period.error }, { status: 400 });
  }

  try {
    const { fleetCount, busyCount, results } = await searchFleetAvailability(
      period.start,
      period.end,
      sort
    );

    const body: AvailabilitySearchResponse = {
      period: { startDate, endDate, days: period.days },
      pickupLocation: pickup,
      dropoffLocation: dropoff,
      fleetCount,
      busyCount,
      results,
    };

    return NextResponse.json(body, { headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch (e) {
    if (isRepositoryUnavailableError(e)) {
      return NextResponse.json(
        { error: "Service de recherche temporairement indisponible. Réessayez dans quelques minutes." },
        { status: 503 }
      );
    }
    console.error("[search] erreur inattendue", e);
    return NextResponse.json({ error: "Une erreur technique est survenue." }, { status: 500 });
  }
}
