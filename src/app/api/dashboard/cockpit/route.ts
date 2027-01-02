import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/api-auth";
import { receivablesWhere, unbilledWhere } from "@/lib/cockpit/receivables";
import { canAccess, PERMISSIONS } from "@/lib/permissions";
import { ajouterJours, cleJour, FUSEAU_MAROC, instantEnMaroc, jourCivilMaroc } from "@/lib/date-maroc";
import type {
  ActionItemData, DashboardSnapshot, DashboardWarning, FleetSlice, KpiData, Locale, MovementRow, PlanningRow, SearchIndexEntry,
} from "@/lib/cockpit/dashboard-types";
import { comparableDelta, formatMAD, lateLabel, occupancyRate, availabilityRate, returnSeverity } from "@/lib/cockpit/dashboard-cockpit";
import { dashboardPeriod, daysDiff, parseDashboardPeriod, planningDays, todayWindow } from "@/lib/cockpit/dashboard-period";
import { reservationRevenue } from "@/lib/cockpit/reservation-revenue";

/* ============================================================
   GET /api/dashboard/cockpit?period=month|previous|week
   ------------------------------------------------------------
   Renvoie un `DashboardSnapshot` complet, prêt à rendre.

   · Les fenêtres financières (période courante / période de
     comparaison) suivent le jour civil de Casablanca
     (`dashboard-period.ts`) : le filtre `?period=` ne s'applique
     QU'AU montant TTC — jamais au jour opérationnel.
   · Les compteurs du jour (départs / retours) sont des `count`
     non plafonnés sur le jour civil de Casablanca ; les listes
     d'aperçu restent plafonnées (`take`) et incluent les retards
     des jours précédents.
   · Chaque lecture est isolée : une source en échec ne casse que
     les sections qui en dépendent, jamais tout l'écran, et se
     signale par une clé publique de `warnings` (jamais un message
     d'exception). Une source interdite au rôle n'est ni interrogée
     ni signalée.
   ============================================================ */

const FR_AR = (fr: string, ar: string): Record<Locale, string> => ({ fr, ar });
const frDate = new Intl.DateTimeFormat("fr-FR", { timeZone: FUSEAU_MAROC });
const arDate = new Intl.DateTimeFormat("ar-MA", { timeZone: FUSEAU_MAROC });

function clientName(client: { companyName: string | null; firstName: string; lastName: string }) {
  return client.companyName || `${client.firstName} ${client.lastName}`;
}

export async function GET(req: NextRequest) {
  // Même garde que le reste de l'API : le tableau de bord expose des
  // montants, des impayés et des coordonnées clients. Jamais en public.
  const guard = await requireUser(req);
  if (!guard.ok) return guard.response;
  const { role: userRole, agency } = guard.user;
  const can = (module: string) => canAccess(userRole, module);
  if (!Object.hasOwn(PERMISSIONS, userRole) || !can("dashboard")) {
    return NextResponse.json({ error: "Accès au tableau de bord non autorisé." }, { status: 403 });
  }
  const canVehicles = can("vehicles"), canReservations = can("reservations"), canClients = can("clients"), canInvoices = can("invoices");
  const canMovements = canReservations && canVehicles && canClients;
  const canPlanning = can("calendar") && canMovements;
  const canBlacklist = can("blacklist");
  const movementSelect = {
    id: true, totalTTC: true, paidAmount: true,
    vehicle: { select: { plate: true, brand: true, model: true } },
    client: { select: { firstName: true, lastName: true, companyName: true, phone: true, blacklisted: canBlacklist } },
  } as const;

  const now = new Date();
  const { period, current, reference, compareLabel } = dashboardPeriod(now, parseDashboardPeriod(req.nextUrl.searchParams.get("period")));
  const today = todayWindow(now);
  const day = jourCivilMaroc(now);
  const planningEnd = instantEnMaroc(ajouterJours(day, 7));
  const docsEnd = instantEnMaroc(ajouterJours(day, 31)); // jusqu'à J+30 inclus
  const departuresDue = { status: { in: ["confirmed", "pending"] }, startDate: today };
  const returnsDue = { status: "active", endDate: today };
  // « En retard » = retour prévu avant aujourd'hui — même seuil que la
  // liste des retours (`offsetDays < 0`), pas « avant maintenant » (un
  // retour prévu aujourd'hui n'est pas en retard).
  const overdueDue = { status: "active", endDate: { lt: today.gte } };
  // La vérité comptable du KPI et du relevé est le même ensemble de factures.
  const unpaidInvoicesDue = receivablesWhere(db.invoice, "outstanding", now);
  const overdueInvoicesDue = receivablesWhere(db.invoice, "overdue", now);
  const missedDepartures = {
    status: "confirmed", actualStartDate: null, startDate: { lt: now },
  } satisfies Prisma.ReservationWhereInput;
  // Les réservations sans facture restent un indicateur séparé, jamais inclus
  // dans le KPI des factures. Cette lecture n'a lieu que si le rôle y a accès.
  const unbilledDue = unbilledWhere(db.reservation);
  const warnings = new Set<DashboardWarning>();

  // Une source interdite n'est ni interrogée ni signalée comme défaillante.
  // `any` par défaut : sans lui, l'inférence du `Promise.all` hétérogène
  // ci-dessous (20 lectures Prisma génériques) dégrade les tuples en `{}`.
  async function read<T = any>(allowed: boolean, keys: DashboardWarning[], query: () => PromiseLike<T>): Promise<T | null> {
    if (!allowed) return null;
    try {
      return await query();
    } catch {
      for (const key of keys) warnings.add(key);
      return null;
    }
  }
  const paidWhere = (createdAt: typeof current) => ({ paymentStatus: { in: ["paid", "partial"] }, createdAt });
  const revenueSelect = { createdAt: true, paymentStatus: true, paidAmount: true, totalTTC: true } as const;

  /* Les montants et leur courbe utilisent les mêmes réservations. Les
     lectures décoratives indépendantes sont placées en fin de Promise.all. */
  const [vehicles, planningVehicles, amount, comparison, activeCount, departureCount, returnCount, overdueCount,
    departureRows, returnRows, overdueRows, invoiceBalance, invoices, unbilledBalance, maintenance, infractions, claims,
    searchVehicles, searchClients, searchReservations, overdueInvoices, missedRows, futureReturnRows, fleetReturns] = await Promise.all([
    read(canVehicles, ["fleet", "kpis.occupancy", "kpis.available", "actions.document"], () => db.vehicle.findMany({
      select: { id: true, plate: true, brand: true, model: true, status: true, insuranceExpiry: true, technicalInspection: true, vignetteExpiry: true },
      orderBy: { plate: "asc" },
    })),
    read(canPlanning, ["planning"], () => db.vehicle.findMany({
      select: {
        id: true, plate: true, brand: true, model: true, status: true,
        reservations: {
          where: { startDate: { lt: planningEnd }, OR: [{ status: "active" }, { status: "confirmed", endDate: { gte: today.gte } }] },
          select: { status: true, startDate: true, endDate: true, client: { select: { firstName: true, lastName: true, companyName: true } } },
          orderBy: { startDate: "asc" }, take: 1,
        },
      }, orderBy: { plate: "asc" },
    })),
    read(canReservations, ["kpis.revenue"], () => db.reservation.findMany({
      where: paidWhere(current), select: { ...revenueSelect, reference: true },
    })),
    read(canReservations, ["kpis.revenue.delta"], () => db.reservation.findMany({ where: paidWhere(reference), select: revenueSelect })),
    read(canReservations, ["kpis.active"], () => db.reservation.count({ where: { status: "active" } })),
    read(canReservations, ["todayCounts.departures"], () => db.reservation.count({ where: departuresDue })),
    read(canReservations, ["todayCounts.returns"], () => db.reservation.count({ where: returnsDue })),
    read(canReservations, [], () => db.reservation.count({ where: overdueDue })),
    read(canMovements, ["movements.departures"], () => db.reservation.findMany({
      where: departuresDue, select: { ...movementSelect, startDate: true, signedAt: true },
      orderBy: [{ startDate: "asc" }, { id: "asc" }], take: 10,
    })),
    read(canMovements, ["movements.returns"], () => db.reservation.findMany({
      where: returnsDue, select: { ...movementSelect, endDate: true, reference: true },
      orderBy: [{ endDate: "asc" }, { id: "asc" }], take: 8,
    })),
    read(canMovements, ["movements.overdueReturns", "actions.late_return"], () => db.reservation.findMany({
      where: overdueDue, select: { ...movementSelect, endDate: true, reference: true },
      orderBy: [{ endDate: "asc" }, { id: "asc" }], take: 8,
    })),
    read(canInvoices, ["kpis.unpaid"], () => db.invoice.aggregate({
      where: unpaidInvoicesDue, _sum: { totalTTC: true, paidAmount: true }, _count: true,
    })),
    read(canInvoices, ["actions.unpaid"], () => db.invoice.findMany({
      where: unpaidInvoicesDue,
      select: { id: true, number: true, clientName: canClients, totalTTC: true, paidAmount: true, issueDate: true, dueDate: true },
      orderBy: [{ dueDate: { sort: "asc", nulls: "last" } }, { issueDate: "asc" }, { id: "asc" }], take: 6,
    })),
    read(canReservations, ["kpis.unbilledReservations"], () => db.reservation.aggregate({
      where: unbilledDue, _sum: { totalTTC: true, paidAmount: true }, _count: true,
    })),
    read(can("maintenance"), ["actions.maintenance"], () => db.maintenanceRecord.findMany({
      where: { status: "scheduled", scheduledDate: { lt: now } },
      select: { id: true, title: true, scheduledDate: true, ...(canVehicles && { vehicle: { select: { plate: true, brand: true, model: true } } }) },
      orderBy: { scheduledDate: "asc" }, take: 4,
    })),
    read(can("infractions"), ["actions.infraction"], () => db.infraction.findMany({
      where: { deletedAt: null, status: { notIn: ["CLOSED", "CANCELLED", "PAID"] } },
      select: { id: true, reference: true, amount: true, amountPaid: true, offenseDate: true, ...(canVehicles && { vehicle: { select: { plate: true } } }) },
      orderBy: { offenseDate: "asc" }, take: 4,
    })),
    read(can("sinistres") && Boolean(agency?.trim()), ["actions.claim"], () => db.sinistre.findMany({
      where: { agencyId: agency, deletedAt: null, statut: { in: ["brouillon", "declare_assureur"] } },
      select: { id: true, reference: true, statut: true, dateHeure: true, montantEstime: true, ...(canVehicles && { vehicle: { select: { brand: true, model: true, plate: true } } }) },
      orderBy: { dateHeure: "asc" }, take: 3,
    })),
    read(canVehicles, ["searchIndex"], () => db.vehicle.findMany({ select: { id: true, plate: true, brand: true, model: true, mileage: true }, take: 40 })),
    read(canClients, ["searchIndex"], () => db.client.findMany({ select: { id: true, firstName: true, lastName: true, companyName: true, phone: true }, take: 40 })),
    read(canReservations, ["searchIndex"], () => db.reservation.findMany({ select: { id: true, reference: true, startDate: true, endDate: true }, orderBy: { createdAt: "desc" }, take: 20 })),
    read(canInvoices, ["kpis.overdueInvoices"], () => db.invoice.aggregate({
      where: overdueInvoicesDue, _sum: { totalTTC: true, paidAmount: true }, _count: true,
    })),
    read(canReservations, ["actions.late_departure"], () => db.reservation.findMany({
      where: missedDepartures, select: {
        id: true, reference: true, startDate: true,
        ...(canVehicles && { vehicle: { select: { brand: true, model: true, plate: true } } }),
      },
      orderBy: [{ startDate: "asc" }, { id: "asc" }], take: 8,
    })),
    read(canMovements, [], () => db.reservation.findMany({
      where: { status: "active", endDate: { gte: today.lt } },
      select: { ...movementSelect, endDate: true, reference: true },
      orderBy: [{ endDate: "asc" }, { id: "asc" }], take: 1,
    })),
    read(canVehicles && canReservations, [], () => db.reservation.findMany({
      where: { status: "active" }, select: { id: true, vehicleId: true, endDate: true },
      orderBy: [{ endDate: "asc" }, { id: "asc" }],
    })),
  ]);

  // Only authorized reservation data is attached, and only to its vehicle.
  const fleetReturnByVehicle = new Map<string, { id: string; endDate: Date }>();
  for (const row of fleetReturns ?? []) {
    if (row.vehicleId && row.id && row.endDate instanceof Date && !Number.isNaN(row.endDate.getTime()) && !fleetReturnByVehicle.has(row.vehicleId)) {
      fleetReturnByVehicle.set(row.vehicleId, row);
    }
  }

  const fullName = guard.user.name?.trim() || guard.user.email.split("@")[0];
  const firstName = fullName.split(/\s+/)[0] ?? fullName;
  const role = guard.user.role === "admin" ? FR_AR("Administrateur", "المدير")
    : guard.user.role === "comptable" ? FR_AR("Comptable", "المحاسب") : FR_AR("Agent", "الموظف");

  const fleet: FleetSlice[] = [];
  const planningRows: PlanningRow[] = [];
  const docsDue: Array<{ id: string; vehicleId: string; label: Record<Locale, string>; brand: string; model: string; plate: string; date: Date }> = [];
  const kpis: KpiData[] = [];

  /* ---------------- Revenus — fenêtre pilotée par `?period=` ---------------- */
  if (amount !== null) {
    const value = amount.reduce((sum, row) => sum + reservationRevenue(row), 0);
    const previous = comparison?.reduce((sum, row) => sum + reservationRevenue(row), 0);
    // Le total et la série proviennent du même ensemble de dossiers.
    const span = period.key === "week" ? 7 : daysDiff(current.gte, new Date(current.lt.getTime() - 1)) + 1;
    const days = span >= 2 ? Array.from({ length: Math.min(span, 40) }, () => 0) : null;
    for (const row of amount) {
      const index = daysDiff(current.gte, row.createdAt);
      if (days && index >= 0 && index < days.length) days[index] += reservationRevenue(row);
    }
    kpis.push({
      id: "revenue", label: FR_AR("Montant encaissé des réservations", "المبلغ المحصل من الحجوزات"), value, format: "mad",
      delta: previous != null ? comparableDelta(value, previous) ?? undefined : undefined,
      deltaUnit: "pct", compareLabel: comparison ? compareLabel : undefined,
      spark: days, reservationCount: amount.length, foot: FR_AR("Par date de création · selon le statut actuel", "حسب تاريخ الإنشاء · وفق حالة الدفع الحالية"),
      prevTotal: previous,
      shortLabel: FR_AR("Réservations encaissées", "الحجوزات المحصلة"),
    });
  }

  /* ---------------- Flotte ---------------- */
  if (vehicles !== null) {
    const count = (status: string) => vehicles.filter((v) => v.status === status).length;
    const rented = count("rented"), atelier = count("maintenance"), out = count("out_of_service"), available = count("available"), total = vehicles.length;
    const usable = Math.max(0, total - atelier - out);
    fleet.push(
      { id: "rented", label: FR_AR("Louée", "مكتراة"), count: rented, tone: "info" },
      { id: "reserved", label: FR_AR("Réservée", "محجوزة"), count: count("reserved"), tone: "brand" },
      { id: "available", label: FR_AR("Disponible", "متوفرة"), count: available, tone: "success" },
      { id: "maintenance", label: FR_AR("Maintenance", "صيانة"), count: atelier, tone: "warning" },
      { id: "out", label: FR_AR("Hors service", "خارج الخدمة"), count: out, tone: "danger" },
    );
    kpis.push({
      id: "occupancy", label: FR_AR("Taux d’occupation", "نسبة الإشغال"),
      value: occupancyRate({ rented, maintenance: atelier, outOfService: out, total }), format: "pct",
      compareLabel: FR_AR(`${rented} ${rented === 1 ? "loué" : "loués"} sur ${usable} ${usable === 1 ? "véhicule utilisable" : "véhicules utilisables"}`, `${rented} مكتراة من ${usable} مركبة قابلة للاستعمال`),
      spark: null,
      foot: FR_AR("Atelier et hors service exclus du dénominateur.", "تُستثنى مركبات الورشة وخارج الخدمة من المقام."),
      occupiedCount: rented, usableVehicles: usable, totalVehicles: total,
      shortLabel: FR_AR("Occupation", "الإشغال"),
    }, {
      id: "available", label: FR_AR("Disponibles aujourd’hui", "متوفرة اليوم"), value: available, format: "count",
      compareLabel: FR_AR(`sur ${total} véhicules`, `من ${total} مركبة`), tone: "success", spark: null,
      totalActive: total, availabilityRate: availabilityRate({ available, total }), shortLabel: FR_AR("Disponibles", "متوفرة"),
    });
    for (const vehicle of vehicles) {
      const checks: Array<[Record<Locale, string>, Date | null]> = [
        [FR_AR("Assurance", "التأمين"), vehicle.insuranceExpiry],
        [FR_AR("Visite technique", "الفحص التقني"), vehicle.technicalInspection],
        [FR_AR("Vignette", "الضريبة السنوية"), vehicle.vignetteExpiry],
      ];
      for (const [label, date] of checks) {
        if (date && date >= today.gte && date < docsEnd) {
          docsDue.push({ id: `${vehicle.id}-${label.fr}`, vehicleId: vehicle.id, label, brand: vehicle.brand, model: vehicle.model, plate: vehicle.plate, date });
        }
      }
    }
  }

  /* ---------------- Planning 7 jours ---------------- */
  for (const vehicle of planningVehicles ?? []) {
    if (planningRows.length >= 8) break;
    const row = { id: vehicle.id, plate: vehicle.plate, vehicle: `${vehicle.brand} ${vehicle.model}` };
    const rental = vehicle.reservations[0];
    if (rental) {
      const start = Math.max(0, daysDiff(now, rental.startDate));
      planningRows.push({
        ...row, start, end: Math.max(start, Math.min(6, daysDiff(now, rental.endDate))),
        state: rental.status === "active" ? "rented" : "reserved", late: rental.endDate < today.gte, client: clientName(rental.client),
      });
    } else if (vehicle.status === "maintenance") {
      planningRows.push({ ...row, start: 0, end: 0, state: "maintenance", client: "Atelier" });
    }
  }

  /* ---------------- Factures impayées (KPI) ---------------- */
  const unbilledReservations = unbilledBalance !== null ? {
    amount: Math.max(0, (unbilledBalance._sum.totalTTC ?? 0) - (unbilledBalance._sum.paidAmount ?? 0)),
    count: unbilledBalance._count ?? 0,
  } : undefined;
  if (invoiceBalance !== null) {
    const balance = Math.max(0, (invoiceBalance._sum.totalTTC ?? 0) - (invoiceBalance._sum.paidAmount ?? 0));
    const count = invoiceBalance._count ?? 0;
    const unbilledFoot = unbilledReservations?.count
      ? FR_AR(
          `À date · ${unbilledReservations.count} réservation${unbilledReservations.count > 1 ? "s" : ""} non facturée${unbilledReservations.count > 1 ? "s" : ""} : ${formatMAD(unbilledReservations.amount)}.`,
          `حتى اليوم · ${unbilledReservations.count} حجز غير مفوتر: ${formatMAD(unbilledReservations.amount)}.`,
        )
      : FR_AR("À date · factures émises uniquement.", "حتى اليوم · الفواتير الصادرة فقط.");
    kpis.push({
      id: "unpaid", label: FR_AR("Factures à encaisser", "فواتير واجبة التحصيل"), value: balance, format: "mad",
      compareLabel: FR_AR(count > 1 ? `${count} factures impayées` : `${count} facture impayée`, `${count} فاتورة غير مسددة`),
      spark: null, tone: "neutral", unpaidCount: count,
      foot: unbilledFoot,
      shortLabel: FR_AR("Factures à encaisser", "فواتير للتحصيل"),
    });
  }
  if (activeCount !== null) {
    kpis.push({
      id: "active", label: FR_AR("Locations en cours", "كراءات جارية"), value: activeCount, format: "count",
      compareLabel: vehicles ? FR_AR(`sur ${vehicles.length} véhicules`, `من ${vehicles.length} مركبة`) : undefined,
      spark: null, tone: "info",
      overdueCount: overdueCount ?? undefined,
      foot: overdueCount ? FR_AR(`À date · dont ${overdueCount} en retard`, `حتى اليوم · منها ${overdueCount} متأخرة`) : FR_AR("À date", "حتى اليوم"),
      shortLabel: FR_AR("En cours", "جارية"),
    });
  }

  /* ---------------- Mouvements du jour (aperçus plafonnés) ---------------- */
  const departures: MovementRow[] = (departureRows ?? []).map((r) => {
    const balance = Math.max(0, r.totalTTC - r.paidAmount);
    return {
      id: r.id, kind: "departure", at: r.startDate.toISOString(), plate: r.vehicle.plate, vehicle: `${r.vehicle.brand} ${r.vehicle.model}`,
      client: clientName(r.client), phone: r.client.phone, balance, flagged: r.client.blacklisted, offsetDays: 0,
      status: r.signedAt ? { tone: "success", label: FR_AR("Contrat signé", "العقد موقّع") }
        : balance > 0 ? { tone: "warning", label: FR_AR("À encaisser", "للتحصيل") } : { tone: "info", label: FR_AR("À signer", "للتوقيع") },
    };
  });
  const returnRow = (r: (NonNullable<typeof returnRows>)[number]): MovementRow => {
    const offsetDays = daysDiff(now, r.endDate);
    return {
      id: r.id, reference: r.reference, kind: "return", at: r.endDate.toISOString(), plate: r.vehicle.plate, vehicle: `${r.vehicle.brand} ${r.vehicle.model}`,
      client: clientName(r.client), phone: r.client.phone, balance: Math.max(0, r.totalTTC - r.paidAmount), flagged: r.client.blacklisted,
      offsetDays, lateLabel: lateLabel(-offsetDays), status: offsetDays < 0
        ? { tone: "danger", label: FR_AR("En retard", "متأخر") } : { tone: "warning", label: FR_AR("Retour attendu", "عودة منتظرة") },
    };
  };
  const returns: MovementRow[] = [...(returnRows ?? []), ...(overdueRows ?? [])].map(returnRow);
  const nextReturn = futureReturnRows?.[0] ? returnRow(futureReturnRows[0]) : undefined;

  /* ---------------- Centre d'action ---------------- */
  const actions: ActionItemData[] = [];
  const ageOf = (date: Date) => Math.max(0, daysDiff(date, now));
  for (const invoice of invoices ?? []) {
    const balance = Math.max(0, invoice.totalTTC - invoice.paidAmount);
    const invoiceDueInDays = invoice.dueDate ? daysDiff(now, invoice.dueDate) : undefined;
    const age = Math.max(0, -(invoiceDueInDays ?? 0));
    actions.push({
      id: `inv-${invoice.id}`, recordId: invoice.id, kind: "unpaid",
      severity: invoiceDueInDays !== undefined && invoiceDueInDays < 0 ? "high" : "medium",
      title: invoice.clientName?.trim() ? `${invoice.number} · ${invoice.clientName.trim()}` : invoice.number,
      detail: FR_AR(`Émise le ${frDate.format(invoice.issueDate)}`, `صدرت في ${arDate.format(invoice.issueDate)}`),
      amount: balance, ageDays: age, invoiceDueInDays,
      actionLabel: FR_AR("Consulter la facture", "عرض الفاتورة"), action: "open", target: "invoices",
    });
  }
  for (const record of maintenance ?? []) {
    const age = ageOf(record.scheduledDate);
    actions.push({
      id: `maint-${record.id}`, kind: "maintenance", severity: age >= 7 ? "critical" : "high",
      title: record.vehicle ? `${record.vehicle.brand} ${record.vehicle.model} · ${record.vehicle.plate}` : record.title,
      detail: FR_AR(`${record.title} · prévue le ${frDate.format(record.scheduledDate)}`, `${record.title} · الموعد المقرر ${arDate.format(record.scheduledDate)}`),
      ageDays: age, actionLabel: FR_AR("Voir la maintenance", "عرض الصيانة"), action: "open", target: "maintenance",
    });
  }
  for (const infraction of infractions ?? []) {
    const amount = Math.max(0, infraction.amount - infraction.amountPaid), age = ageOf(infraction.offenseDate);
    actions.push({
      id: `inf-${infraction.id}`, kind: "infraction", severity: amount >= 1000 ? "high" : "medium",
      title: infraction.vehicle ? `${infraction.reference} · ${infraction.vehicle.plate}` : infraction.reference,
      detail: FR_AR(`Dossier ouvert · infraction du ${frDate.format(infraction.offenseDate)}`, `ملف مفتوح · مخالفة بتاريخ ${arDate.format(infraction.offenseDate)}`),
      amount, ageDays: age, actionLabel: FR_AR("Ouvrir", "فتح"), action: "open", target: "infractions",
    });
  }
  for (const claim of claims ?? []) {
    actions.push({
      id: `claim-${claim.id}`, kind: "claim", severity: "medium",
      title: claim.vehicle ? `${claim.reference} · ${claim.vehicle.brand} ${claim.vehicle.model}` : claim.reference,
      ...(claim.vehicle?.plate ? { vehiclePlate: claim.vehicle.plate } : {}),
      detail: claim.statut === "brouillon" ? FR_AR("Dossier en brouillon", "مسودة ملف") : FR_AR("Déclaré à l’assureur", "تم التصريح لشركة التأمين"),
      amount: Number(claim.montantEstime) || 0, ageDays: ageOf(claim.dateHeure), actionLabel: FR_AR("Voir les sinistres", "عرض الحوادث"),
      action: "open", target: "sinistres",
    });
  }
  for (const doc of docsDue.sort((a, b) => a.date.getTime() - b.date.getTime()).slice(0, 3)) {
    const inDays = daysDiff(now, doc.date);
    actions.push({
      id: `doc-${doc.id}`, recordId: doc.vehicleId, kind: "document", severity: inDays <= 7 ? "high" : "medium",
      title: FR_AR(
        `${doc.brand} ${doc.model} · ${doc.label.fr} · ${doc.plate}`,
        `${doc.brand} ${doc.model} · ${doc.label.ar} · ${doc.plate}`,
      ),
      detail: FR_AR(
        inDays === 0 ? "Échéance aujourd’hui" : `Échéance dans ${inDays} jours`,
        inDays === 0 ? "الاستحقاق اليوم" : `الاستحقاق بعد ${inDays} يومًا`,
      ),
      ageDays: 0, inDays, actionLabel: FR_AR("Voir les véhicules", "عرض المركبات"), action: "open", target: "vehicles",
    });
  }
  for (const row of returns) {
    if (row.offsetDays >= 0) continue;
    const age = -row.offsetDays;
    actions.push({
      id: `ret-${row.id}`, recordId: row.id, kind: "late_return", severity: returnSeverity(age), title: `${row.vehicle} · ${row.plate}`,
      detail: FR_AR(`${row.client} · retour prévu le ${frDate.format(new Date(row.at))}`, `${row.client} · موعد الإرجاع ${arDate.format(new Date(row.at))}`),
      amount: row.balance, ageDays: age, actionLabel: FR_AR("Voir les réservations", "عرض الحجوزات"), action: "open", target: "reservations",
    });
  }

  for (const row of missedRows ?? []) {
    const vehicle = row.vehicle ? ` · ${row.vehicle.brand} ${row.vehicle.model} · ${row.vehicle.plate}` : "";
    actions.push({
      id: `dep-${row.id}`, recordId: row.id, kind: "late_departure", severity: "high",
      title: `${row.reference}${vehicle}`,
      detail: FR_AR(`Départ prévu le ${frDate.format(row.startDate)} · clés non remises`,
        `موعد الانطلاق ${arDate.format(row.startDate)} · لم تُسلّم المفاتيح`),
      ageDays: ageOf(row.startDate), actionLabel: FR_AR("Ouvrir la réservation", "فتح الحجز"), action: "open", target: "reservations",
    });
  }

  /* ---------------- Recherche (index léger) ---------------- */
  const searchIndex: SearchIndexEntry[] = [];
  for (const v of searchVehicles ?? []) searchIndex.push({ id: `v-${v.id}`, kind: "vehicle", label: `${v.brand} ${v.model}`, meta: `${v.mileage.toLocaleString("fr-FR")} km`, plate: v.plate });
  for (const c of searchClients ?? []) searchIndex.push({ id: `c-${c.id}`, kind: "client", label: clientName(c), meta: c.phone });
  for (const r of searchReservations ?? []) searchIndex.push({ id: `r-${r.id}`, kind: "reservation", label: r.reference, meta: `${frDate.format(r.startDate)} → ${frDate.format(r.endDate)}` });

  const snapshot: DashboardSnapshot = {
    source: "live", user: { firstName, fullName, role, agency: agency?.trim() || "—" }, now: now.toISOString(),
    kpis, actions, fleet, planning: { days: planningDays(now), rows: planningRows }, movements: { departures, returns },
    ...(vehicles !== null && { parkingVehicles: vehicles.map(({ id, plate, status, brand, model }) => {
      const rental = status === "rented" ? fleetReturnByVehicle.get(id) : undefined;
      return { id, plate, status, ...(brand && { brand }), ...(model && { model }),
        ...(rental && { returnAt: rental.endDate.toISOString(), reservationId: rental.id }) };
    }) }),
    ...(amount !== null && { revenueReservations: amount.map(row => ({
      reference: row.reference, day: cleJour(jourCivilMaroc(row.createdAt)), amount: reservationRevenue(row),
    })) }),
    ...(nextReturn && { nextReturn }),
    todayCounts: { departures: departureCount, returns: returnCount }, notices: [], searchIndex, period,
    ...(unbilledReservations && { unbilledReservations }),
    ...(overdueInvoices && { overdueInvoices: {
      amount: (overdueInvoices._sum.totalTTC ?? 0) - (overdueInvoices._sum.paidAmount ?? 0),
      count: overdueInvoices._count ?? 0,
    } }), warnings: [...warnings].sort(),
  };
  return NextResponse.json(snapshot, { headers: { "Cache-Control": "no-store" } });
}
