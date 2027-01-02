import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import type { DashboardSnapshot } from "@/lib/cockpit/dashboard-types";

// Remplacés avant l'import de la route : aucun PrismaClient ni connexion réelle.
const { db, requireUser } = vi.hoisted(() => ({
  db: {
    reservation: { aggregate: vi.fn(), count: vi.fn(), findMany: vi.fn(), fields: { paidAmount: "paidAmount" } },
    vehicle: { findMany: vi.fn() }, client: { findMany: vi.fn() }, invoice: { aggregate: vi.fn(), findMany: vi.fn(), fields: { paidAmount: "invoice-paidAmount" } },
    maintenanceRecord: { findMany: vi.fn() }, infraction: { findMany: vi.fn() }, sinistre: { findMany: vi.fn() },
  },
  requireUser: vi.fn(),
}));
vi.mock("@/lib/db", () => ({ db }));
vi.mock("@/lib/api-auth", () => ({ requireUser }));
import { GET } from "@/app/api/dashboard/cockpit/route";

const now = new Date("2025-11-23T23:30:00Z"); // déjà le 24 à Casablanca
const gte = new Date("2025-11-23T23:00:00Z"), lt = new Date("2025-11-24T23:00:00Z");
const reads = [db.vehicle.findMany, db.client.findMany, db.reservation.findMany, db.invoice.findMany,
  db.maintenanceRecord.findMany, db.infraction.findMany, db.sinistre.findMany];
const secret = new Error("private connection diagnostics");
const paid = (totalTTC: number, createdAt = gte) => ({ reference: "R-PAID", createdAt, paymentStatus: "paid", paidAmount: totalTTC, totalTTC });
const row = { id: "r", totalTTC: 100, paidAmount: 80, startDate: gte, endDate: gte, signedAt: null,
  vehicle: { plate: "1-A-1", brand: "Test", model: "A" }, client: { firstName: "Test", lastName: "Client", phone: "", companyName: null, blacklisted: false } };
const signIn = (role: "admin" | "agent" | "comptable", agency = "Casa") =>
  requireUser.mockResolvedValue({ ok: true, user: { name: "Test", email: "test@example.invalid", role, agency } });
const request = (query = "") => GET(new NextRequest(`http://localhost/api/dashboard/cockpit${query}`));
const body = async (query = ""): Promise<DashboardSnapshot> => (await request(query)).json();

describe("Snapshot live du cockpit", () => {
  beforeEach(() => {
    vi.useFakeTimers(); vi.setSystemTime(now); vi.resetAllMocks();
    signIn("admin");
    for (const read of reads) read.mockResolvedValue([]);
    db.reservation.count.mockResolvedValue(0);
    db.reservation.aggregate.mockResolvedValue({ _count: 0, _sum: { totalTTC: null, paidAmount: null } });
    db.invoice.aggregate.mockResolvedValue({ _count: 0, _sum: { totalTTC: null, paidAmount: null } });
  });
  afterEach(() => vi.useRealTimers());

  it("renvoie le refus d’authentification sans consulter Prisma", async () => {
    const denied = new Response(null, { status: 401 });
    requireUser.mockResolvedValueOnce({ ok: false, response: denied });
    expect(await request("?period=week")).toBe(denied);
    for (const read of [...reads, db.reservation.count, db.reservation.aggregate, db.invoice.aggregate]) expect(read).not.toHaveBeenCalled();
  });

  it("associe uniquement les retours actifs autorisés à leurs véhicules loués", async () => {
    db.vehicle.findMany.mockResolvedValueOnce([
      { id: "v1", plate: "1-A-1", brand: "Opel", model: "Astra", status: "rented" },
      { id: "v2", plate: "2-A-1", brand: "Dacia", model: "Logan", status: "available" },
    ]);
    db.reservation.findMany.mockImplementation(async q => q.select.vehicleId ? [
      { id: "r1", vehicleId: "v1", endDate: lt },
      { id: "r2", vehicleId: "v2", endDate: lt },
    ] : []);
    const data = await body();
    expect(data.parkingVehicles?.[0]).toMatchObject({ brand: "Opel", model: "Astra", returnAt: lt.toISOString(), reservationId: "r1" });
    expect(data.parkingVehicles?.[1]).not.toHaveProperty("reservationId");
    expect(db.reservation.findMany).toHaveBeenCalledWith({ where: { status: "active" }, select: { id: true, vehicleId: true, endDate: true }, orderBy: [{ endDate: "asc" }, { id: "asc" }] });
  });

  it("n’interroge ni le planning ni les sinistres pour un agent sans calendrier ni agence", async () => {
    signIn("agent", "");
    db.vehicle.findMany.mockResolvedValueOnce([{ id: "v", plate: row.vehicle.plate, status: "available" }]);
    db.reservation.findMany.mockImplementation(async q => q.select.reference && q.select.startDate
      ? [{ id: "r", reference: "R-1", startDate: gte, endDate: lt }] : []);
    const data = await body();
    expect(db.vehicle.findMany.mock.calls.every(([q]) => !("reservations" in q.select))).toBe(true);
    expect(db.sinistre.findMany).not.toHaveBeenCalled();
    expect(db.invoice.findMany).not.toHaveBeenCalled();
    expect(db.invoice.aggregate).not.toHaveBeenCalled();
    expect(data.user.agency).toBe("—");
    expect(data.fleet.find(s => s.id === "available")?.count).toBe(1);
    expect(data.parkingVehicles).toEqual([{ id: "v", plate: row.vehicle.plate, status: "available" }]);
    expect(data.planning.rows).toEqual([]);
    expect(data.searchIndex).toContainEqual({ id: "r-r", kind: "reservation", label: "R-1", meta: "24/11/2025 → 25/11/2025" });
    expect(data.warnings).toEqual([]);
  });

  it("affiche les dossiers du comptable sans lire de véhicule ni supposer un solde ou une déclaration", async () => {
    signIn("comptable", "Rabat");
    db.infraction.findMany.mockResolvedValue([{ id: "f", reference: "PV-1", amount: 300, amountPaid: 300, offenseDate: now }]);
    db.sinistre.findMany.mockResolvedValue([{ id: "s", reference: "S-1", statut: "brouillon", montantEstime: 250, dateHeure: now }]);
    db.invoice.findMany.mockResolvedValue([{ id: "i", number: "F-1", totalTTC: 100, paidAmount: 0, issueDate: now }]);
    db.invoice.aggregate.mockResolvedValueOnce({ _sum: { totalTTC: 100, paidAmount: 0 }, _count: 1 });
    const data = await body();
    expect(db.vehicle.findMany).not.toHaveBeenCalled();
    expect(data.parkingVehicles).toBeUndefined();
    expect(data.revenueReservations).toBeUndefined();
    expect(db.reservation.findMany).not.toHaveBeenCalled();
    expect(db.maintenanceRecord.findMany).not.toHaveBeenCalled();
    expect(db.infraction.findMany.mock.calls[0][0].select).not.toHaveProperty("vehicle");
    const claimQuery = db.sinistre.findMany.mock.calls[0][0];
    expect(claimQuery.where.agencyId).toBe("Rabat");
    expect(claimQuery.select).not.toHaveProperty("vehicle");
    expect(data.actions.find(a => a.kind === "unpaid")?.title).toBe("F-1");
    expect(db.invoice.aggregate).toHaveBeenCalledWith({
      where: { deletedAt: null, paymentStatus: { in: ["unpaid", "partial"] }, status: { not: "cancelled" }, totalTTC: { gt: db.invoice.fields.paidAmount } },
      _sum: { totalTTC: true, paidAmount: true }, _count: true,
    });
    expect(data.kpis.find(k => k.id === "unpaid")).toMatchObject({ value: 100, label: { fr: "Factures à encaisser" }, unpaidCount: 1 });
    expect(data.unbilledReservations).toBeUndefined();
    expect(data.actions.find(a => a.kind === "infraction")).toMatchObject({ title: "PV-1", amount: 0, detail: { fr: "Dossier ouvert · infraction du 24/11/2025" } });
    expect(data.actions.find(a => a.kind === "claim")).toMatchObject({ title: "S-1", detail: { fr: "Dossier en brouillon" } });
    expect(data.actions.find(a => a.kind === "claim")).not.toHaveProperty("vehiclePlate");
    expect(data.warnings).toEqual([]);
  });

  it("transmet la plaque du véhicule lié au sinistre uniquement avec le droit véhicule", async () => {
    db.sinistre.findMany.mockResolvedValue([
      { id: "s", reference: "S-1", statut: "brouillon", montantEstime: 250, dateHeure: now,
        vehicle: { brand: "Hyundai", model: "i10", plate: "45678-ه-9" } },
      { id: "t", reference: "S-2", statut: "brouillon", montantEstime: 0, dateHeure: now, vehicle: null },
    ]);
    const data = await body();
    expect(db.sinistre.findMany.mock.calls[0][0].select.vehicle.select.plate).toBe(true);
    expect(data.actions.find(a => a.id === "claim-s")).toMatchObject({ title: "S-1 · Hyundai i10", vehiclePlate: "45678-ه-9" });
    expect(data.actions.find(a => a.id === "claim-t")).not.toHaveProperty("vehiclePlate");
  });

  it("préserve le total exact lorsque seule la liste des factures échoue", async () => {
    db.invoice.aggregate.mockResolvedValueOnce({ _sum: { totalTTC: 250, paidAmount: 50 }, _count: 2 });
    db.invoice.findMany.mockRejectedValueOnce(secret);
    const data = await body();
    expect(data.warnings).toContain("actions.unpaid");
    expect(data.warnings).not.toContain("kpis.unpaid");
    expect(data.kpis.find(k => k.id === "unpaid")).toMatchObject({ value: 200, unpaidCount: 2 });
  });

  it("préserve la liste des factures lorsque seul l’agrégat du total échoue", async () => {
    db.invoice.aggregate.mockRejectedValueOnce(secret);
    db.invoice.findMany.mockResolvedValueOnce([{ id: "i", number: "F-1", totalTTC: 100, paidAmount: 0, issueDate: now }]);
    const data = await body();
    expect(data.warnings).toContain("kpis.unpaid");
    expect(data.warnings).not.toContain("actions.unpaid");
    expect(data.kpis.find(k => k.id === "unpaid")).toBeUndefined();
    expect(data.actions.find(action => action.kind === "unpaid")?.title).toBe("F-1");
  });

  it("sépare un zéro connu d’un échec et ne met pas en cache la réponse", async () => {
    const response = await request();
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    const data: DashboardSnapshot = await response.json();
    expect(data).toMatchObject({ source: "live", warnings: [], period: { key: "month" }, todayCounts: { departures: 0, returns: 0 } });
    expect(data.kpis.map(k => k.value)).toEqual([0, 0, 0, 0, 0]);
    expect(data.kpis.find(k => k.id === "revenue")).not.toHaveProperty("delta");
    expect(data.kpis.find(k => k.id === "revenue")?.reservationCount).toBe(0);
  });

  it("borne la série au mois complet et distingue une lecture indisponible de zéro", async () => {
    const previous = await body("?period=previous");
    expect(previous.kpis.find(k => k.id === "revenue")?.spark).toHaveLength(31); // octobre
    db.reservation.findMany.mockImplementation(async q => {
      if (q.select?.createdAt && q.select?.totalTTC) throw secret;
      return [];
    });
    const unavailable = await body();
    expect(unavailable.kpis.find(k => k.id === "revenue")).toBeUndefined();
    expect(unavailable.warnings).toContain("kpis.revenue");
  });

  it("charge le prochain retour actif futur sans changer les mouvements du jour", async () => {
    const tomorrow = new Date("2025-11-26T12:00:00Z");
    db.reservation.findMany.mockImplementation(async q => q.where?.status === "active" && q.where?.endDate?.gte?.getTime() === lt.getTime()
      ? [{ ...row, endDate: tomorrow, reference: "R-NEXT" }] : []);
    const data = await body();
    expect(data.nextReturn).toMatchObject({ id: "r", kind: "return", reference: "R-NEXT", offsetDays: 2 });
    expect(data.movements.returns).toEqual([]);
    expect(data.todayCounts?.returns).toBe(0);
    expect(db.reservation.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { status: "active", endDate: { gte: lt } }, take: 1,
      orderBy: [{ endDate: "asc" }, { id: "asc" }],
    }));
  });

  it("compte une réservation gratuite sans la confondre avec une période vide", async () => {
    db.reservation.findMany.mockImplementation(async q =>
      q.select?.createdAt && q.select?.totalTTC ? [paid(0, now)] : []);
    const data = await body();
    expect(data.kpis.find(k => k.id === "revenue")).toMatchObject({ value: 0, reservationCount: 1 });
    expect(data.revenueReservations).toEqual([{ reference: "R-PAID", day: "2025-11-24", amount: 0 }]);
  });

  it("compte le total payé, le montant partiel et rien pour l’impayé selon la date de création", async () => {
    const createdAt = new Date("2025-11-10T12:00:00Z");
    const entries = [
      { createdAt, paymentStatus: "paid", totalTTC: 5000, paidAmount: 0, status: "confirmed" },
      { createdAt, paymentStatus: "partial", totalTTC: 5000, paidAmount: 3000, status: "pending" },
      { createdAt, paymentStatus: "unpaid", totalTTC: 5000, paidAmount: 0, status: "active" },
      { createdAt, paymentStatus: "paid", totalTTC: 1500, paidAmount: 1500, status: "cancelled" },
      { createdAt: new Date("2025-10-15T12:00:00Z"), paymentStatus: "paid", totalTTC: 900, paidAmount: 900, status: "completed" },
    ];
    db.reservation.findMany.mockImplementation(async q => {
      if (!q.select?.createdAt || !q.select?.totalTTC) return [];
      return entries.filter(e => q.where.paymentStatus.in.includes(e.paymentStatus)
        && e.createdAt >= q.where.createdAt.gte && e.createdAt < q.where.createdAt.lt);
    });
    const snapshot = await body();
    const initial = snapshot.kpis.find(k => k.id === "revenue")!;
    expect(snapshot.revenueReservations?.map(row => row.amount)).toEqual([5000, 3000, 1500]);
    expect(initial).toMatchObject({ value: 9500, reservationCount: 3, prevTotal: 900 });
    expect(initial.spark?.reduce((a, b) => a + b, 0)).toBe(initial.value);
    entries[2].paymentStatus = "paid";
    entries[1].paymentStatus = "paid";
    const changed = (await body()).kpis.find(k => k.id === "revenue")!;
    expect(changed).toMatchObject({ value: 16500, reservationCount: 4 });
    expect(changed.spark?.reduce((a, b) => a + b, 0)).toBe(changed.value);
  });

  it("interroge les bonnes fenêtres de création pour chaque période, sans déplacer le jour opérationnel", async () => {
    const starts = { month: "2025-10-31T23:00:00Z", previous: "2025-09-30T23:00:00Z", week: "2025-11-17T23:00:00Z" };
    const refs = { month: ["2025-09-30T23:00:00Z", "2025-10-23T23:30:00Z"], previous: ["2025-08-31T23:00:00Z", starts.previous], week: ["2025-11-10T23:00:00Z", "2025-11-16T23:30:00Z"] };
    for (const key of ["month", "previous", "week"] as const) {
      db.reservation.count.mockClear();
      db.reservation.findMany.mockClear().mockImplementation(async q => q.select?.createdAt && q.select?.totalTTC
        ? [paid(q.where.createdAt.lt.getTime() === (key === "previous" ? new Date(starts.month) : now).getTime() ? 120 : 100)] : []);
      const data = await body(`?period=${key}`);
      const to = key === "previous" ? new Date(starts.month) : now;
      const [refStart, refEnd] = refs[key];
      const revenueQuery = (gte: Date, lt: Date, withReference = false) => ({
        where: { paymentStatus: { in: ["paid", "partial"] }, createdAt: { gte, lt } },
        select: { createdAt: true, paymentStatus: true, paidAmount: true, totalTTC: true, ...(withReference && { reference: true }) },
      });
      expect(db.reservation.findMany).toHaveBeenCalledWith(revenueQuery(new Date(starts[key]), to, true));
      expect(db.reservation.findMany).toHaveBeenCalledWith(revenueQuery(new Date(refStart), new Date(refEnd)));
      expect(data.period).toMatchObject({ key, from: new Date(starts[key]).toISOString(), to: to.toISOString() });
      expect(data.kpis.find(k => k.id === "revenue")).toMatchObject({ value: 120, delta: 20 });
      expect(data.planning.days[0].key).toBe("2025-11-24");
      expect(db.reservation.count).toHaveBeenCalledWith({ where: { status: "active", endDate: { gte, lt } } });
    }
  });

  it("calcule les totaux par count sans take ; seuls les aperçus sont plafonnés et incluent les retards", async () => {
    db.reservation.count.mockImplementation(async ({ where }) => where.startDate ? 24 : where.endDate ? 19 : 64);
    db.reservation.findMany.mockImplementation(async q => q.select.signedAt ? Array(q.take).fill(row)
      : q.where?.endDate?.gte ? Array(q.take).fill(row)
      : q.where?.endDate ? Array(q.take).fill({ ...row, reference: "RES-OVERDUE", endDate: new Date(+gte - 1) }) : []);
    db.maintenanceRecord.findMany.mockResolvedValue([{ id: "m1", scheduledDate: new Date("2025-11-16T23:55:00Z"), title: "Révision", vehicle: row.vehicle }]);
    const data = await body("?period=previous");
    expect(db.reservation.count.mock.calls.map(([q]) => q)).toEqual([
      { where: { status: "active" } }, { where: { status: { in: ["confirmed", "pending"] }, startDate: { gte, lt } } },
      { where: { status: "active", endDate: { gte, lt } } },
      // « dont N en retard » (KPI « Locations en cours ») : seuil journalier,
      // strictement avant aujourd'hui — voir le commentaire de la route.
      { where: { status: "active", endDate: { lt: gte } } },
    ]);
    expect(db.reservation.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { status: "active", endDate: { gte, lt } }, take: 8 }));
    expect(db.reservation.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { status: "active", endDate: { lt: gte } }, take: 8 }));
    expect(data.todayCounts).toEqual({ departures: 24, returns: 19 });
    expect(data.kpis.find(k => k.id === "active")?.value).toBe(64);
    expect(data.movements.departures).toHaveLength(10);
    expect(data.movements.returns.filter(r => r.offsetDays === 0)).toHaveLength(8);
    const overdueRows = data.movements.returns.filter(r => r.offsetDays === -1);
    expect(overdueRows).toHaveLength(8);
    expect(overdueRows.every(row => row.reference === "RES-OVERDUE")).toBe(true);
    expect(data.actions.find(a => a.kind === "maintenance")).toMatchObject({ ageDays: 7, severity: "critical", detail: { fr: "Révision · prévue le 17/11/2025" } });
    expect(data.actions.find(a => a.kind === "late_return")).toMatchObject({ action: "open", target: "reservations" });
  });

  it("distingue TTC des réservations, solde à encaisser et parc loué ou en atelier", async () => {
    db.vehicle.findMany.mockResolvedValueOnce(["rented", "maintenance", "reserved", "available"].map((status, i) => ({ ...row.vehicle, id: String(i), status, reservations: [] })));
    db.reservation.aggregate.mockResolvedValueOnce({ _sum: { totalTTC: 500, paidAmount: 350 }, _count: 2 });
    db.reservation.findMany.mockImplementation(async q => q.select?.createdAt && q.where.createdAt.lt.getTime() === now.getTime() ? [paid(800)] : []);
    db.invoice.aggregate.mockResolvedValueOnce({ _sum: { totalTTC: 500, paidAmount: 350 }, _count: 2 });
    const data = await body();
    expect(db.reservation.aggregate).toHaveBeenCalledWith({
      where: {
        status: { not: "cancelled" }, paymentStatus: { not: "paid" },
        totalTTC: { gt: db.reservation.fields.paidAmount }, invoices: { none: { status: { not: "cancelled" } } },
      },
      _sum: { totalTTC: true, paidAmount: true }, _count: true,
    });
    expect(db.invoice.aggregate).toHaveBeenCalledWith({
      where: { deletedAt: null, paymentStatus: { in: ["unpaid", "partial"] }, status: { not: "cancelled" }, totalTTC: { gt: db.invoice.fields.paidAmount } },
      _sum: { totalTTC: true, paidAmount: true }, _count: true,
    });
    expect(data.kpis.find(k => k.id === "unpaid")).toMatchObject({ value: 150, label: { fr: "Factures à encaisser" }, compareLabel: { fr: "2 factures impayées" }, unpaidCount: 2 });
    expect(data.unbilledReservations).toEqual({ amount: 150, count: 2 });
    expect(data.kpis.find(k => k.id === "occupancy")).toMatchObject({ value: 33, label: { fr: "Taux d’occupation" }, occupiedCount: 1, usableVehicles: 3 });
    expect(data.kpis.find(k => k.id === "available")).toMatchObject({ value: 1, availabilityRate: 25 });
    const ttc = data.kpis.find(k => k.id === "revenue");
    expect(ttc).toMatchObject({ value: 800, label: { fr: "Montant encaissé des réservations" }, foot: { fr: "Par date de création · selon le statut actuel" } });
    expect(ttc).not.toHaveProperty("delta");
    expect(data.warnings).toEqual([]);
  });

  it("distingue les échéances passées, présentes, futures et inconnues sans utiliser la date d’émission", async () => {
    db.invoice.findMany.mockResolvedValue([
      { id: "late", dueDate: new Date(+gte - 1) },
      { id: "today", dueDate: new Date(+lt - 1) },
      { id: "tomorrow", dueDate: lt },
      { id: "unknown", dueDate: null },
    ].map(({ id, dueDate }) => ({ id, dueDate, number: `F-${id}`, issueDate: new Date("2025-10-01T00:00Z"), totalTTC: 100, paidAmount: 25 })));
    const data = await body();
    expect(db.invoice.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { deletedAt: null, paymentStatus: { in: ["unpaid", "partial"] }, status: { not: "cancelled" }, totalTTC: { gt: "invoice-paidAmount" } },
    }));
    const byId = (id: string) => data.actions.find(a => a.recordId === id);
    expect(byId("late")).toMatchObject({ invoiceDueInDays: -1, amount: 75, target: "invoices" });
    expect(byId("today")?.invoiceDueInDays).toBe(0);
    expect(byId("tomorrow")?.invoiceDueInDays).toBe(1);
    expect(byId("unknown")).not.toHaveProperty("invoiceDueInDays");
  });

  it("ne masque pas les retours du jour lorsque seuls les retards échouent", async () => {
    db.reservation.findMany.mockImplementation(async q => {
      if (q.where?.endDate?.gte) return [row];
      if (q.where?.endDate) throw secret;
      return [];
    });
    const data = await body();
    expect(data.warnings).toEqual(["actions.late_return", "movements.overdueReturns"]);
    expect(data.movements.returns).toMatchObject([{ offsetDays: 0 }]);
  });

  it("conserve le montant courant, les aperçus et le compteur frère si la comparaison et un count échouent", async () => {
    db.reservation.count.mockResolvedValueOnce(42).mockResolvedValueOnce(1).mockRejectedValueOnce(secret);
    db.reservation.findMany.mockImplementation(async q => {
      if (q.select?.createdAt && q.select?.totalTTC) {
        if (q.where.createdAt.lt.getTime() !== now.getTime()) throw secret;
        return [paid(123)];
      }
      if (q.select?.signedAt || q.where?.endDate?.gte) return [row];
      return [];
    });
    const data = await body();
    expect(data.warnings).toEqual(["kpis.revenue.delta", "todayCounts.returns"]);
    expect(data.todayCounts).toEqual({ departures: 1, returns: null });
    expect(data.movements.returns).toHaveLength(1);
    const kpi = data.kpis.find(k => k.id === "revenue");
    expect(kpi?.value).toBe(123);
    expect(kpi).not.toHaveProperty("delta");
    expect(kpi).not.toHaveProperty("compareLabel");
    expect(JSON.stringify(data)).not.toContain(secret.message);
  });

  it("propage uniquement les dépendances touchées ; index et centre d’action restent partiels", async () => {
    db.vehicle.findMany.mockRejectedValueOnce(secret).mockResolvedValueOnce([
      { ...row.vehicle, id: "v", status: "rented", reservations: [{ ...row, status: "active" }] },
      { ...row.vehicle, id: "out", status: "out_of_service", reservations: [] },
    ]);
    db.client.findMany.mockResolvedValueOnce([{ ...row.client, id: "c" }]);
    db.reservation.findMany.mockImplementation(async q => {
      if (q.where?.endDate || (q.select?.reference && !q.select?.createdAt)) throw secret;
      return [];
    });
    db.invoice.findMany.mockResolvedValue([{ id: "i", number: "F", clientName: "Test", totalTTC: 100, paidAmount: 80, issueDate: now }]);
    db.maintenanceRecord.findMany.mockRejectedValueOnce(secret);
    const data = await body();
    expect(data.warnings).toEqual(["actions.document", "actions.late_departure", "actions.late_return", "actions.maintenance", "fleet", "kpis.available", "kpis.occupancy", "movements.overdueReturns", "movements.returns", "searchIndex"]);
    expect(data.kpis.map(k => k.id)).toEqual(["revenue", "unpaid", "active"]);
    expect(data.todayCounts).toEqual({ departures: 0, returns: 0 });
    expect(data.actions.map(a => a.kind)).toEqual(["unpaid"]);
    expect(data.searchIndex.map(s => s.kind)).toEqual(["client"]);
    expect(data.planning.days).toHaveLength(7);
    expect(data.planning.rows).toEqual([expect.objectContaining({ id: "v", state: "rented", client: "Test Client" })]);
  });

  it("fait remonter une confirmation échue sans remise de clés vers sa réservation", async () => {
    db.reservation.findMany.mockImplementation(async q => q.where?.actualStartDate === null
      ? [{ ...row, reference: "R-LATE" }] : []);
    const data = await body();
    expect(db.reservation.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { status: "confirmed", actualStartDate: null, startDate: { lt: now } },
    }));
    expect(data.actions).toContainEqual(expect.objectContaining({
      kind: "late_departure", recordId: "r", severity: "high", target: "reservations",
    }));
  });

  it("présente le retard comme une partie du solde des factures émises", async () => {
    db.invoice.aggregate.mockImplementation(async query => query.where.dueDate
      ? { _sum: { totalTTC: 100, paidAmount: 25 }, _count: 1 }
      : { _sum: { totalTTC: 400, paidAmount: 50 }, _count: 3 });
    const data = await body();
    expect(db.invoice.aggregate).toHaveBeenCalledWith(expect.objectContaining({
      where: { deletedAt: null, status: { not: "cancelled" }, dueDate: { lt: gte }, paymentStatus: { in: ["unpaid", "partial"] }, totalTTC: { gt: db.invoice.fields.paidAmount } },
    }));
    expect(data.overdueInvoices).toEqual({ amount: 75, count: 1 });
    expect(data.kpis.find(k => k.id === "unpaid")?.value).toBe(350);
  });

  it("expose exclusivement les clés publiques même en cas d’échec de toutes les lectures", async () => {
    for (const read of [...reads, db.reservation.count, db.reservation.aggregate, db.invoice.aggregate]) read.mockRejectedValue(secret);
    const data = await body();
    expect(data.warnings).toEqual([
      "actions.claim", "actions.document", "actions.infraction", "actions.late_departure", "actions.late_return", "actions.maintenance", "actions.unpaid",
      "fleet", "kpis.active", "kpis.available", "kpis.occupancy", "kpis.overdueInvoices", "kpis.revenue", "kpis.revenue.delta", "kpis.unbilledReservations", "kpis.unpaid",
      "movements.departures", "movements.overdueReturns", "movements.returns", "planning", "searchIndex", "todayCounts.departures", "todayCounts.returns",
    ]);
    expect(data).toMatchObject({ source: "live", kpis: [], todayCounts: { departures: null, returns: null }, actions: [], fleet: [] });
    expect(JSON.stringify(data)).not.toContain(secret.message);
  });
});
