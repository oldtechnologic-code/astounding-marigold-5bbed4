import { NextResponse } from "next/server";
import { z } from "zod";
import { getUpcomingReservations, isRepositoryUnavailableError } from "@/lib/repo";
import { sendReservationReminder } from "@/lib/email";
import { isProduction, timingSafeEqualString } from "@/lib/security";
import { logEvent, errorMessage } from "@/lib/log";

/**
 * Déduplication des rappels email.
 *
 * Verrou Upstash Redis (API REST, déjà utilisée dans src/lib/rate-limit.ts) :
 * `SET reminder:<référence>:<date de début AAAA-MM-JJ> "1" NX EX 604800`.
 * Si le SET réussit (verrou posé), on envoie. Sinon (clé déjà posée), la
 * réservation a déjà été rappelée pour ce créneau : on saute.
 * La date de début fait partie de la clé : une réservation déplacée (nouvelle
 * date de début) peut donc être rappelée à nouveau.
 *
 * En développement, sans Upstash configuré (ou s'il est injoignable), on
 * retombe sur un Set en mémoire (comportement historique, best-effort,
 * perdu au redémarrage — acceptable hors production).
 *
 * En production, sans Upstash (non configuré ou injoignable), on N'ENVOIE
 * PAS : un rappel manquant est préférable à un doublon. On journalise
 * REMINDER_DEDUPE_UNAVAILABLE au niveau critique et on répond quand même
 * ok:true avec sent:0 (pas d'erreur HTTP : le cron ne doit pas « échouer »
 * et déclencher des alertes/retries agressifs pour cette situation connue).
 */

const REMINDER_LOCK_TTL_SECONDS = 604_800; // 7 jours

// Repli mémoire (développement uniquement) — identique à l'ancien
// comportement avant l'introduction du verrou Redis.
const g = globalThis as unknown as { __reminderLock?: Set<string> };
if (!g.__reminderLock) g.__reminderLock = new Set();

const querySchema = z.object({
  withinHours: z.coerce.number().int().min(1).max(168).default(48),
});

function bearerSecret(req: Request): string | null {
  const header = req.headers.get("authorization") || "";
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  return match?.[1] ?? null;
}

/** Date de début au format AAAA-MM-JJ (UTC), utilisée dans la clé du verrou. */
function startDateKey(startDate: Date | string): string {
  const d = typeof startDate === "string" ? new Date(startDate) : startDate;
  return d.toISOString().slice(0, 10);
}

function reminderLockKey(reference: string, startDate: Date | string): string {
  return `reminder:${reference}:${startDateKey(startDate)}`;
}

interface UpstashConfig {
  url: string;
  token: string;
}

function getUpstashConfig(): UpstashConfig | null {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  return { url, token };
}

async function upstashCommand(config: UpstashConfig, command: (string | number)[]): Promise<unknown> {
  const res = await fetch(`${config.url.replace(/\/$/, "")}/pipeline`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.token}`,
    },
    body: JSON.stringify([command]),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Upstash HTTP ${res.status}`);
  const data = await res.json();
  if (Array.isArray(data) && data[0]?.error) {
    throw new Error(`Upstash error: ${data[0].error}`);
  }
  return Array.isArray(data) ? data[0]?.result : undefined;
}

type LockOutcome = "acquired" | "duplicate" | "unavailable";

/** Pose le verrou de déduplication pour une clé donnée. */
async function acquireReminderLock(key: string): Promise<LockOutcome> {
  const config = getUpstashConfig();
  if (!config) {
    if (isProduction()) return "unavailable";
    return acquireMemoryLock(key);
  }
  try {
    const result = await upstashCommand(config, ["SET", key, "1", "NX", "EX", REMINDER_LOCK_TTL_SECONDS]);
    return result === "OK" ? "acquired" : "duplicate";
  } catch (e) {
    if (isProduction()) return "unavailable";
    console.error("[cron:reminders] Upstash indisponible, repli mémoire (dev uniquement)", e);
    return acquireMemoryLock(key);
  }
}

function acquireMemoryLock(key: string): LockOutcome {
  if (g.__reminderLock!.has(key)) return "duplicate";
  g.__reminderLock!.add(key);
  return "acquired";
}

/** Libère le verrou (envoi échoué) pour permettre un nouvel essai au prochain cron. */
async function releaseReminderLock(key: string): Promise<void> {
  const config = getUpstashConfig();
  if (!config) {
    g.__reminderLock!.delete(key);
    return;
  }
  try {
    await upstashCommand(config, ["DEL", key]);
  } catch (e) {
    // Best-effort : si le DEL échoue, la clé expirera d'elle-même (TTL 7 j).
    console.error("[cron:reminders] échec DEL verrou (expirera via TTL)", e);
  }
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
    let dedupeUnavailableLogged = false;

    for (const r of reservations) {
      if (!r.client?.email) {
        skipped++;
        continue;
      }

      const lockKey = reminderLockKey(r.reference, r.startDate);
      const lock = await acquireReminderLock(lockKey);

      if (lock === "duplicate") {
        skipped++;
        continue;
      }
      if (lock === "unavailable") {
        skipped++;
        if (!dedupeUnavailableLogged) {
          dedupeUnavailableLogged = true;
          logEvent("REMINDER_DEDUPE_UNAVAILABLE", "critical", {
            context: "cron-reminders",
          });
        }
        continue;
      }

      const ok = await sendReservationReminder(r);
      if (ok) {
        sent++;
        logEvent("REMINDER_SENT", "info", { reference: r.reference });
      } else {
        await releaseReminderLock(lockKey);
        skipped++;
        logEvent("REMINDER_FAILED", "error", { reference: r.reference });
      }
    }

    return NextResponse.json({ ok: true, withinHours, sent, skipped });
  } catch (e) {
    if (isRepositoryUnavailableError(e)) {
      return NextResponse.json({ ok: false, error: "Base de données temporairement indisponible" }, { status: 503 });
    }
    console.error("[cron:reminders] erreur inattendue", errorMessage(e));
    return NextResponse.json({ ok: false, error: "Erreur technique" }, { status: 500 });
  }
}
