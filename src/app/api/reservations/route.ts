import { NextRequest, NextResponse } from "next/server";
import { logAction } from "@/lib/audit";
import { db } from "@/lib/db";
import { notifyNewReservation } from "@/lib/notifications";

// GET /api/reservations — Liste avec filtres
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const vehicleId = searchParams.get("vehicleId");
  const clientId = searchParams.get("clientId");

  const where: any = {};
  if (status && status !== "all") where.status = status;
  if (vehicleId) where.vehicleId = vehicleId;
  if (clientId) where.clientId = clientId;

  const reservations = await db.reservation.findMany({
    where,
    include: {
      vehicle: { include: { category: true } },
      client: true,
    },
    orderBy: { startDate: "desc" },
  });

  return NextResponse.json(reservations);
}

// POST /api/reservations — Création avec calcul TVA auto
export async function POST(req: NextRequest) {
  const body = await req.json();

  // 1. Charger le véhicule + catégorie
  const vehicle = await db.vehicle.findUnique({
    where: { id: body.vehicleId },
    include: { category: true },
  });
  if (!vehicle) {
    return NextResponse.json({ error: "Véhicule introuvable" }, { status: 404 });
  }

  // 2. Vérifier disponibilité
  const startDate = new Date(body.startDate);
  const endDate = new Date(body.endDate);
  const conflicting = await db.reservation.findFirst({
    where: {
      vehicleId: body.vehicleId,
      status: { in: ["pending", "confirmed", "active"] },
      OR: [
        { AND: [{ startDate: { lte: startDate } }, { endDate: { gte: startDate } }] },
        { AND: [{ startDate: { lte: endDate } }, { endDate: { gte: endDate } }] },
        { AND: [{ startDate: { gte: startDate } }, { endDate: { lte: endDate } }] },
      ],
    },
  });
  if (conflicting) {
    return NextResponse.json(
      { error: "Véhicule non disponible sur cette période", conflict: conflicting },
      { status: 409 }
    );
  }

  // 3. Calcul des jours
  const diffMs = endDate.getTime() - startDate.getTime();
  const days = Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));

  // 4. Tarif dégressif selon catégorie
  const cat = vehicle.category;
  let dailyPriceHT = cat.basePriceDay;
  if (days >= 7 && cat.price7plusDays) dailyPriceHT = cat.price7plusDays;
  else if (days >= 3 && cat.price3to6Days) dailyPriceHT = cat.price3to6Days;

  const subtotalHT = dailyPriceHT * days;
  const tvaRate = 0.20;
  const tvaAmount = Math.round(subtotalHT * tvaRate);
  const totalTTC = subtotalHT + tvaAmount;
  const depositAmount = body.depositAmount ? parseInt(body.depositAmount) : Math.round(dailyPriceHT * 2);

  // 5. Référence auto
  const count = await db.reservation.count();
  const reference = `RES-${new Date().getFullYear()}-${String(count + 1).padStart(4, "0")}`;

  // 6. Création
  const reservation = await db.reservation.create({
    data: {
      reference,
      vehicleId: body.vehicleId,
      clientId: body.clientId,
      startDate,
      endDate,
      dailyPriceHT,
      days,
      subtotalHT,
      tvaRate,
      tvaAmount,
      totalTTC,
      depositAmount,
      status: body.status || "confirmed",
      paymentMethod: body.paymentMethod || null,
      paymentStatus: body.paymentStatus || "unpaid",
      paidAmount: body.paidAmount ? parseInt(body.paidAmount) : 0,
      mileageLimit: body.mileageLimit ? parseInt(body.mileageLimit) : null,
      options: body.options || null,
    },
    include: {
      vehicle: { include: { category: true } },
      client: true,
    },
  });

  // Si la réservation est "active" et qu'on a un statut, on met à jour le véhicule
  if (reservation.status === "active") {
    await db.vehicle.update({
      where: { id: body.vehicleId },
      data: { status: "rented" },
    });
  }

  await logAction({ action: "create", entity: "reservation", entityId: reservation.id, entityLabel: reservation.reference });

  // Notification best-effort (in-app + e-mail + WhatsApp) : ne bloque ni ne
  // fait jamais échouer la création de la réservation.
  try {
    await notifyNewReservation({
      reference: reservation.reference,
      vehicleLabel: `${reservation.vehicle.brand} ${reservation.vehicle.model} (${reservation.vehicle.plate})`,
      clientName:
        reservation.client.type === "company" && reservation.client.companyName
          ? reservation.client.companyName
          : `${reservation.client.firstName} ${reservation.client.lastName}`,
      amount: reservation.totalTTC,
      currency: "MAD",
      startDate: reservation.startDate,
      endDate: reservation.endDate,
    });
  } catch (err) {
    console.error("[reservations] notification nouvelle réservation:", err);
  }

  return NextResponse.json(reservation, { status: 201 });
}
