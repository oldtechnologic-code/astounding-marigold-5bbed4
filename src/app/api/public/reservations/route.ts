import { NextResponse } from "next/server";
import { z } from "zod";
import { createReservation, isRepositoryUnavailableError } from "@/lib/repo";
import { rateLimit, getClientIp } from "@/lib/rate-limit";
import { sendReservationConfirmation } from "@/lib/email";
import { MAX_OPTION_SELECTIONS, isKnownOptionId, uniqueOptionIds } from "@/lib/options";
import { parseIsoDateTime, validateRentalPeriod, PHONE_REGEX } from "@/lib/validation";
import { toReservationApiDto } from "@/lib/public-reservation";
import { sendAlert } from "@/lib/notify";
import { errorMessage, logEvent } from "@/lib/log";

const emptyToUndefined = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);
const optString = (max: number) => z.preprocess(emptyToUndefined, z.string().trim().max(max).optional());

const optionIdSchema = z
  .string()
  .trim()
  .min(1)
  .max(50)
  .refine(isKnownOptionId, "Option inconnue");

const schema = z.object({
  vehicleId: z.string().trim().min(1).max(100),
  startDate: z.string().trim().min(1).max(64),
  endDate: z.string().trim().min(1).max(64),
  pickupLocation: z.string().trim().min(1).max(200),
  dropoffLocation: z.string().trim().min(1).max(200),
  firstName: z.string().trim().min(1).max(80),
  lastName: z.string().trim().min(1).max(80),
  phone: z.string().trim().min(6).max(20).regex(PHONE_REGEX, "Téléphone invalide"),
  email: z.preprocess(emptyToUndefined, z.string().trim().email().max(254).optional()),
  cin: optString(40),
  passportNumber: optString(40),
  licenseNumber: optString(40),
  licenseCountry: optString(80),
  nationality: optString(80),
  address: optString(200),
  city: optString(80),
  options: z.array(optionIdSchema).max(MAX_OPTION_SELECTIONS).optional().default([]).transform(uniqueOptionIds),
  message: optString(2000),
});

export async function POST(req: Request) {
  // Rate limit avant lecture/traitement lourd : 10 requêtes / minute / IP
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
    return NextResponse.json(
      { error: "Champs manquants ou invalides", details: parsed.error.flatten().fieldErrors },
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
      options: d.options.length ? JSON.stringify(d.options) : null,
      message: d.message,
    });

    // Alerte agence best-effort : aucune donnée personnelle n'est transmise.
    // Le timeout de sendAlert garantit que Green API ne bloque pas la requête.
    try {
      const adminAppUrl = process.env.ADMIN_APP_URL;
      if (adminAppUrl) {
        await sendAlert(
          `Nouvelle réservation ${reservation.reference} sur le site. Ouvrez l'application pour la traiter : ${adminAppUrl}`,
        );
      }
    } catch (e) {
      // Une alerte ne doit jamais faire échouer une réservation — mais
      // l'échec reste observable (défense en profondeur : sendAlert n'échappe
      // normalement jamais, il logge lui-même NOTIFY_WHATSAPP_FAILED).
      logEvent("NOTIFY_WHATSAPP_FAILED", "warn", {
        reference: reservation.reference,
        context: "green-api",
        error: errorMessage(e),
      });
    }

    // Emails transactionnels au client (best-effort) :
    // confirmation de réservation uniquement — le lien de signature est
    // désormais envoyé par l'application de gestion (pas d'auto-envoi).
    // Un échec d'envoi ne doit jamais invalider la réservation.
    try {
      await sendReservationConfirmation(reservation);
    } catch (e) {
      // Best-effort : log structuré (le client voit déjà la page de
      // confirmation) — la réservation reste valide.
      logEvent("NOTIFY_EMAIL_FAILED", "error", {
        reference: reservation.reference,
        context: "reservation-confirmation",
        error: errorMessage(e),
      });
    }

    return NextResponse.json({ ok: true, reservation: toReservationApiDto(reservation) }, { status: 201 });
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
