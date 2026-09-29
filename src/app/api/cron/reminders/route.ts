import { NextResponse } from "next/server";
import { z } from "zod";
import { getUpcomingReservations, isRepositoryUnavailableError } from "@/lib/repo";
import { sendReservationReminder } from "@/lib/email";
import { isProduction, timingSafeEqualString } from "@/lib/security";

// Les réservations déjà rappelées dans cette instance (déduplication).
const reminded = new Set<string>();

const querySchema = z.object({
  withinHours: z.coerce.number().int().min(1).max(168).default(48),
});

function bearerSecret(req: Request): string | null {
  const header = req.headers.get("authorization") || "";
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  return match?.[1] ?? null;
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const parsed = querySchema.safeParse({
    withinHours: url.searchParams.get("withinHours") ?? undefined,
  });
  if (!parsed.success) {
    return NextResponse.json({ error: "Paramètres invalides" }, { status: 400 });
  }
  const { withinHours } = parsed.data;

  const expected = process.env.CRON_SECRET;
  if (!expected && isProduction()) {
    console.error("[cron:reminders] CRON_SECRET non défini en production");
    return NextResponse.json({ error: "Service temporairement indisponible" }, { status: 503 });
  }
  if (expected && !timingSafeEqualString(bearerSecret(req), expected)) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }
  if (!expected) {
    console.warn("[cron:reminders] CRON_SECRET non défini — accès local non protégé");
  }

  try {
    const reservations = await getUpcomingReservations(withinHours);
    let sent = 0;
    let skipped = 0;
    for (const r of reservations) {
      if (!r.client?.email) {
        skipped++;
        continue;
      }
      // Déduplication par référence (évite les doubles rappels au même cycle).
      if (reminded.has(r.reference)) {
        skipped++;
        continue;
      }
      const ok = await sendReservationReminder(r);
      if (ok) {
        reminded.add(r.reference);
        sent++;
      } else {
        skipped++;
      }
    }
    return NextResponse.json({ ok: true, withinHours, sent, skipped });
  } catch (e) {
    if (isRepositoryUnavailableError(e)) {
      return NextResponse.json({ ok: false, error: "Base de données temporairement indisponible" }, { status: 503 });
    }
    console.error("[cron:reminders] erreur inattendue", e);
    return NextResponse.json({ ok: false, error: "Erreur technique" }, { status: 500 });
  }
}
