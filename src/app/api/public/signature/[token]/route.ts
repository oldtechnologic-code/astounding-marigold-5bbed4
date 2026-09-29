import { NextResponse } from "next/server";
import { verifySignatureToken } from "@/lib/signature-token";
import { getReservationForSignatureToken, isRepositoryUnavailableError } from "@/lib/repo";
import { rateLimit, getClientIp } from "@/lib/rate-limit";

// GET /api/public/signature/[token] — Récupère le contrat à signer.
// Le token est validé (HMAC) avant de renvoyer les données.
export async function GET(
  req: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;

  const rl = await rateLimit(`signature-get:${getClientIp(req)}:${token.slice(0, 32)}`, 30);
  if (!rl.ok) {
    return NextResponse.json({ error: "Trop de requêtes. Réessayez dans quelques instants." }, { status: 429 });
  }

  let reference: string | null = null;
  try {
    reference = verifySignatureToken(token);
  } catch (e) {
    console.error("[signature:get] configuration signature invalide", e);
    return NextResponse.json({ error: "Service de signature temporairement indisponible" }, { status: 503 });
  }
  if (!reference) {
    return NextResponse.json({ error: "Lien de signature invalide ou expiré" }, { status: 400 });
  }

  try {
    const reservation = await getReservationForSignatureToken(reference);
    if (!reservation) {
      return NextResponse.json({ error: "Réservation introuvable" }, { status: 404 });
    }

    return NextResponse.json({
      reference: reservation.reference,
      vehicle: reservation.vehicle
        ? {
            brand: reservation.vehicle.brand,
            model: reservation.vehicle.model,
            plate: reservation.vehicle.plate,
            year: reservation.vehicle.year,
            color: reservation.vehicle.color,
            fuelType: reservation.vehicle.fuelType,
            transmission: reservation.vehicle.transmission,
          }
        : null,
      startDate: reservation.startDate,
      endDate: reservation.endDate,
      days: reservation.days,
      pickupLocation: reservation.pickupLocation,
      dropoffLocation: reservation.dropoffLocation,
      subtotalHT: reservation.subtotalHT,
      tvaAmount: reservation.tvaAmount,
      totalTTC: reservation.totalTTC,
      depositAmount: reservation.depositAmount,
      status: reservation.status,
      alreadySigned: Boolean((reservation as any).clientSignature),
      signedAt: (reservation as any).signedAt ?? null,
    });
  } catch (e) {
    if (isRepositoryUnavailableError(e)) {
      return NextResponse.json({ error: "Service de signature temporairement indisponible" }, { status: 503 });
    }
    console.error("[signature:get] erreur inattendue", e);
    return NextResponse.json({ error: "Une erreur technique est survenue." }, { status: 500 });
  }
}
