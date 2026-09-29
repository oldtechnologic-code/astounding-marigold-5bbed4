import { NextResponse } from "next/server";
import { z } from "zod";
import { getReservationByReference, isRepositoryUnavailableError } from "@/lib/repo";
import { sendContractSigningLink } from "@/lib/email";
import { signatureUrl } from "@/lib/signature-token";
import { rateLimit, getClientIp } from "@/lib/rate-limit";
import { isProduction, timingSafeEqualString } from "@/lib/security";

const schema = z.object({
  reference: z.string().trim().min(1).max(80),
  secret: z.string().max(500).optional(),
});

// POST /api/public/signature/send — Renvoie le lien de signature par email au client.
// Protégé par SIGNATURE_SEND_SECRET + rate limit.
export async function POST(req: Request) {
  // Rate limit : 5 requêtes / minute / IP
  const rl = await rateLimit(`signature-send:${getClientIp(req)}`, 5);
  if (!rl.ok) {
    return NextResponse.json({ error: "Trop de requêtes. Réessayez dans quelques instants." }, { status: 429 });
  }

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Requête invalide" }, { status: 400 });
  }

  const expectedSecret = process.env.SIGNATURE_SEND_SECRET;
  if (!expectedSecret && isProduction()) {
    console.error("[signature-send] SIGNATURE_SEND_SECRET manquant en production");
    return NextResponse.json({ error: "Service de signature temporairement indisponible" }, { status: 503 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Référence manquante" }, { status: 400 });
  }

  if (expectedSecret && !timingSafeEqualString(parsed.data.secret, expectedSecret)) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  try {
    const reservation = await getReservationByReference(parsed.data.reference, { includeClient: true });
    if (!reservation) {
      return NextResponse.json({ error: "Réservation introuvable" }, { status: 404 });
    }

    const ok = await sendContractSigningLink(reservation, signatureUrl(reservation.reference));
    return NextResponse.json({ ok, reference: reservation.reference });
  } catch (e) {
    if (isRepositoryUnavailableError(e)) {
      return NextResponse.json({ error: "Service de signature temporairement indisponible" }, { status: 503 });
    }
    console.error("[signature-send] erreur inattendue", e);
    return NextResponse.json({ error: "Une erreur technique est survenue." }, { status: 500 });
  }
}
