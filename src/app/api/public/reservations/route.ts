import { reservationCustomerSchema } from "@/lib/reservation-customer";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createReservation, isRepositoryUnavailableError } from "@/lib/repo";
import { rateLimit, getClientIp } from "@/lib/rate-limit";
import { sendReservationConfirmation } from "@/lib/email";
import { parseIsoDateTime, validateRentalPeriod } from "@/lib/validation";
import { toReservationApiDto } from "@/lib/public-reservation";
import { sendAlert } from "@/lib/notify";
import { errorMessage, logEvent } from "@/lib/log";

// Extras supprimés — on accepte un tableau vide pour rétrocompatibilité mais on l'ignore
const schema = z.object({
  vehicleId: z.string().trim().min(1).max(100),
  startDate: z.string().trim().min(1).max(64),
  endDate: z.string().trim().min(1).max(64),
  pickupLocation: z.string().trim().min(1).max(200),
  dropoffLocation: z.string().trim().min(1).max(200),
  // Champ historique "options" (extras) : toujours accepté (vide) pour ne pas casser les anciens appels,
  // mais valeur ignorée — backend force 0, voir createReservation.
  options: z.array(z.string()).optional().default([]),
}).and(reservationCustomerSchema);

export async function POST(req: Request) {
  const rl = await rateLimit("reservations", getClientIp(req), 10);
  if (!rl.ok) {
    return NextResponse.json(
      { error: "Trop de requêtes. Réessayez dans quelques instants." },
      { status: 429 }
    );
  }

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Requête invalide" }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    const fieldErrors = parsed.error.flatten().fieldErrors;
    return NextResponse.json(
      { error: "Champs manquants ou invalides", details: fieldErrors, fieldErrors },
      { status: 400 }
    );
  }
  const d = parsed.data;

  const start = parseIsoDateTime(d.startDate);
  const end = parseIsoDateTime(d.endDate);
  const period = start && end ? validateRentalPeriod(start, end) : { error: "Dates invalides" };
  if ("error" in period) {
    return NextResponse.json({ error: period.error }, { status: 400 });
  }

  try {
    const reservation = await createReservation({
      vehicleId: d.vehicleId,
      startDate: period.start.toISOString(),
      endDate: period.end.toISOString(),
      pickupLocation: d.pickupLocation,
      dropoffLocation: d.dropoffLocation,
      firstName: d.firstName,
      lastName: d.lastName,
      phone: d.phone,
      email: d.email,
      cin: d.cin,
      passportNumber: d.passportNumber,
      licenseNumber: d.licenseNumber,
      licenseCountry: d.licenseCountry,
      nationality: d.nationality,
      address: d.address,
      city: d.city,
      options: null, // extras retirés — toujours null, rétrocompat 0
      message: d.message,
    });

    try {
      const adminAppUrl = process.env.ADMIN_APP_URL;
      if (adminAppUrl) {
        await sendAlert(
          `Nouvelle réservation ${reservation.reference} sur le site. Ouvrez l'application pour la traiter : ${adminAppUrl}`,
        );
      }
    } catch (e) {
      logEvent("NOTIFY_WHATSAPP_FAILED", "warn", {
        reference: reservation.reference,
        context: "green-api",
        error: errorMessage(e),
      });
    }

    try {
      await sendReservationConfirmation(reservation);
    } catch (e) {
      logEvent("NOTIFY_EMAIL_FAILED", "error", {
        reference: reservation.reference,
        context: "reservation-confirmation",
        error: errorMessage(e),
      });
    }

    return NextResponse.json({ ok: true, reservation: toReservationApiDto(reservation) }, {
      status: 201,
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  } catch (e: any) {
    if (isRepositoryUnavailableError(e)) {
      return NextResponse.json(
        { error: "Service de réservation temporairement indisponible. Réessayez dans quelques minutes." },
        { status: 503 }
      );
    }
    if (e?.code === "UNAVAILABLE") {
      return NextResponse.json(
        { error: "Ce véhicule n'est pas disponible sur la période demandée.", code: "UNAVAILABLE" },
        { status: 409 }
      );
    }
    if (e?.code === "BLACKLISTED") {
      return NextResponse.json(
        { error: "Cette demande ne peut pas être finalisée en ligne. Contactez l'agence.", code: "BLACKLISTED" },
        { status: 403 }
      );
    }
    if (e?.code === "VEHICLE_NOT_FOUND") {
      return NextResponse.json({ error: "Véhicule introuvable" }, { status: 404 });
    }
    console.error("[reservations] erreur inattendue", e);
    return NextResponse.json(
      { error: "Une erreur technique est survenue. Réessayez dans quelques instants." },
      { status: 500 }
    );
  }
}
