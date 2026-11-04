import { NextResponse } from "next/server";
import { q } from "@/lib/db";
import { isDemoMode } from "@/lib/demo-mode";

/**
 * Endpoint de santé public (étape 5 — observabilité).
 *
 * Réponse strictement limitée à trois champs — jamais de version, de
 * variable d'environnement ni de message d'erreur (surface d'information
 * minimale pour un endpoint non authentifié, appelé par des sondes
 * externes) :
 *   { ok: boolean, db: "up" | "down", mode: "normal" | "demo" }
 *
 * 200 si la base répond à un `SELECT 1` dans les 2 secondes, 503 sinon.
 * Jamais de cache : `dynamic = "force-dynamic"`.
 */
export const dynamic = "force-dynamic";

const DB_CHECK_TIMEOUT_MS = 2000;

async function isDatabaseUp(): Promise<boolean> {
  const queryUp = q("SELECT 1")
    .then(() => true)
    .catch(() => false);
  const timeout = new Promise<boolean>((resolve) => {
    setTimeout(() => resolve(false), DB_CHECK_TIMEOUT_MS);
  });
  return Promise.race([queryUp, timeout]);
}

export async function GET() {
  const up = await isDatabaseUp();
  const body = {
    ok: up,
    db: up ? ("up" as const) : ("down" as const),
    mode: isDemoMode() ? ("demo" as const) : ("normal" as const),
  };
  return NextResponse.json(body, { status: up ? 200 : 503 });
}
