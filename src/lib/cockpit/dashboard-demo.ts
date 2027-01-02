/* ============================================================
   DÉMO — JEU DE DONNÉES DE L'AGENCE DE CASABLANCA (14 véhicules)
   ------------------------------------------------------------
   Données entièrement fictives mais réalistes et COHÉRENTES entre
   elles : chaque total affiché se recalcule à partir des lignes.

   · Flotte : 14 véhicules — 3 louées, 10 disponibles, 1 immobilisé
     (atelier), 0 réservée, 0 hors service. Somme des statuts = 14.
   · Occupation : 3 loués ÷ (14 − 1 immobilisé) = 23 %.
   · Disponibilité : 10 ÷ 14 = 71 %.
   · 1 retour en retard de 25 jours (Renault Clio 5).
   · 25 dossiers non facturés = 148 367 MAD TTC ; 0 facture impayée.
   · Marques/modèles normalisés (une seule casse), catégories
     Citadine / SUV / Premium, plaques marocaines uniques.

   Le jeu est GÉNÉRÉ à partir d'un instant de référence (par défaut :
   maintenant), pour que « aujourd'hui », les retards et les échéances
   restent vivants sur une démo statique.
   ============================================================ */

import type {
  ActionItemData,
  DashboardSnapshot,
  DashboardPeriodKey,
  DemoFlags,
  FleetSlice,
  KpiData,
  MovementRow,
  PlanningRow,
  SearchIndexEntry,
} from "./dashboard-types";
import { ajouterJours, cleJour, instantEnMaroc, jourCivilMaroc } from "../date-maroc";
import { availabilityRate, comparableDelta, occupancyRate } from "./dashboard-cockpit";
import { dashboardPeriod, daysDiff, planningDays } from "./dashboard-period";
import type { PlanningCalendar, PlanningVehicle } from "./fleet-planning";

function at(base: Date, dayOffset: number, hour = 9, minute = 0): Date {
  return instantEnMaroc(ajouterJours(jourCivilMaroc(base), dayOffset), hour, minute);
}

function iso(d: Date): string {
  return d.toISOString();
}

const FR_AR = (fr: string, ar: string) => ({ fr, ar });

export function demoNow(): Date {
  return new Date();
}

/* ------------------------------------------------------------------ */
/*  FLOTTE — 14 véhicules, source unique de la démo                   */
/* ------------------------------------------------------------------ */
type DemoCategory = "Citadine" | "SUV" | "Premium";
export interface DemoVehicle {
  id: string;
  brand: string;
  model: string;
  /** Plaque marocaine : numéro | lettre arabe | préfecture. Unique. */
  plate: string;
  category: DemoCategory;
  status: "available" | "rented" | "maintenance";
  mileage: number;
}

export const DEMO_VEHICLES: DemoVehicle[] = [
  { id: "v01", brand: "Dacia", model: "Logan", plate: "12345-أ-6", category: "Citadine", status: "available", mileage: 45_230 },
  { id: "v02", brand: "Dacia", model: "Sandero", plate: "23456-ب-7", category: "Citadine", status: "rented", mileage: 67_890 },
  { id: "v03", brand: "Renault", model: "Clio 5", plate: "34567-د-8", category: "Citadine", status: "rented", mileage: 61_240 },
  { id: "v04", brand: "Hyundai", model: "i10", plate: "45678-ه-9", category: "Citadine", status: "available", mileage: 32_100 },
  { id: "v05", brand: "Volkswagen", model: "Polo", plate: "56789-و-1", category: "Citadine", status: "maintenance", mileage: 28_900 },
  { id: "v06", brand: "Peugeot", model: "208", plate: "67890-أ-2", category: "Citadine", status: "available", mileage: 21_450 },
  { id: "v07", brand: "Hyundai", model: "Tucson", plate: "78901-ب-3", category: "SUV", status: "available", mileage: 18_760 },
  { id: "v08", brand: "Kia", model: "Sportage", plate: "89012-د-4", category: "SUV", status: "rented", mileage: 25_300 },
  { id: "v09", brand: "Dacia", model: "Duster", plate: "90123-ه-5", category: "SUV", status: "available", mileage: 38_900 },
  { id: "v10", brand: "Peugeot", model: "3008", plate: "10234-و-6", category: "SUV", status: "available", mileage: 15_820 },
  { id: "v11", brand: "Volkswagen", model: "Tiguan", plate: "13579-أ-7", category: "SUV", status: "available", mileage: 29_410 },
  { id: "v12", brand: "Mercedes-Benz", model: "Classe C", plate: "24680-ب-8", category: "Premium", status: "available", mileage: 12_300 },
  { id: "v13", brand: "BMW", model: "Série 3", plate: "97531-د-9", category: "Premium", status: "available", mileage: 9_870 },
  { id: "v14", brand: "Audi", model: "A4", plate: "86420-ه-1", category: "Premium", status: "available", mileage: 7_640 },
];

const vehicleById = (id: string) => DEMO_VEHICLES.find((v) => v.id === id)!;
const name = (v: DemoVehicle) => `${v.brand} ${v.model}`;
const countStatus = (status: DemoVehicle["status"]) => DEMO_VEHICLES.filter((v) => v.status === status).length;

const FLEET_TOTAL = DEMO_VEHICLES.length; // 14
const RENTED = countStatus("rented"); // 3
const AVAILABLE = countStatus("available"); // 10
const MAINTENANCE = countStatus("maintenance"); // 1
const USABLE = FLEET_TOTAL - MAINTENANCE; // 13

const FLEET: FleetSlice[] = [
  { id: "rented", label: FR_AR("Louée", "مكتراة"), count: RENTED, tone: "info" },
  { id: "reserved", label: FR_AR("Réservée", "محجوزة"), count: 0, tone: "brand" },
  { id: "available", label: FR_AR("Disponible", "متوفرة"), count: AVAILABLE, tone: "success" },
  { id: "maintenance", label: FR_AR("Maintenance", "صيانة"), count: MAINTENANCE, tone: "warning" },
  { id: "out", label: FR_AR("Hors service", "خارج الخدمة"), count: 0, tone: "neutral" },
];

/* ------------------------------------------------------------------ */
/*  RÉSERVATIONS DU PLANNING (mêmes véhicules, mêmes clients)         */
/* ------------------------------------------------------------------ */
interface DemoBooking {
  id: string;
  reference: string;
  vehicleId: string;
  client: string;
  /** Prénom utilisé dans les messages pré-remplis. */
  firstName: string;
  /** Langue de contact du client (message WhatsApp FR ou AR). */
  lang: "fr" | "ar";
  phone: string;
  status: "active" | "confirmed" | "pending";
  start: number;
  end: number;
  startHour?: number;
  endHour?: number;
  totalTTC: number;
  paymentStatus: "paid" | "partial" | "unpaid";
  balance: number;
}

const BOOKINGS: DemoBooking[] = [
  // Louées (3) — clés remises.
  { id: "r-0412", reference: "RES-2026-0412", vehicleId: "v02", client: "Omar Fassi", firstName: "Omar", lang: "fr", phone: "+212 664 56 78 90",
    status: "active", start: -4, end: 0, endHour: 18, totalTTC: 1_920, paymentStatus: "paid", balance: 0 },
  { id: "r-0388", reference: "RES-2026-0388", vehicleId: "v03", client: "Youssef Amrani", firstName: "يوسف", lang: "ar", phone: "+212 664 55 21 08",
    status: "active", start: -32, end: -25, endHour: 15, totalTTC: 4_860, paymentStatus: "unpaid", balance: 4_860 },
  { id: "r-0419", reference: "RES-2026-0419", vehicleId: "v08", client: "TechMaroc Solutions SA", firstName: "Imane", lang: "fr", phone: "+212 522 12 34 56",
    status: "active", start: -1, end: 4, totalTTC: 3_360, paymentStatus: "partial", balance: 1_680 },
  // Réservation confirmée dont le départ est passé sans remise des clés :
  // affichée « Départ en retard », jamais « Départ prévu ».
  { id: "r-0371", reference: "RES-2026-0371", vehicleId: "v06", client: "Salma Benjelloun", firstName: "Salma", lang: "fr", phone: "+212 662 90 33 47",
    status: "confirmed", start: -38, end: 23, totalTTC: 18_300, paymentStatus: "partial", balance: 9_150 },
  // À venir.
  { id: "r-0425", reference: "RES-2026-0425", vehicleId: "v07", client: "Karim Tazi", firstName: "Karim", lang: "fr", phone: "+212 663 18 75 02",
    status: "confirmed", start: 2, end: 6, totalTTC: 3_000, paymentStatus: "partial", balance: 1_500 },
  { id: "r-0427", reference: "RES-2026-0427", vehicleId: "v01", client: "Nadia Cherkaoui", firstName: "Nadia", lang: "fr", phone: "+212 665 67 89 01",
    status: "pending", start: 1, end: 3, totalTTC: 750, paymentStatus: "unpaid", balance: 750 },
  { id: "r-0430", reference: "RES-2026-0430", vehicleId: "v12", client: "Atlas Logistics SARL", firstName: "Hicham", lang: "fr", phone: "+212 522 88 41 20",
    status: "confirmed", start: 4, end: 9, totalTTC: 5_400, paymentStatus: "unpaid", balance: 5_400 },
  { id: "r-0431", reference: "RES-2026-0431", vehicleId: "v09", client: "Rachid Alaoui", firstName: "رشيد", lang: "ar", phone: "+212 661 44 90 12",
    status: "confirmed", start: 3, end: 5, totalTTC: 1_680, paymentStatus: "unpaid", balance: 1_680 },
];

/** Immobilisation atelier (Volkswagen Polo) — durée indéterminée. */
const BLOCKS = [{ id: "blk-polo", reference: "Atelier · embrayage", vehicleId: "v05", start: -4 }];

/** Véhicules et calendrier de démonstration, au format des routes /api/vehicles et /api/calendar. */
export function buildDemoPlanning(now: Date = demoNow()): { vehicles: PlanningVehicle[]; calendar: PlanningCalendar } {
  const vehicles: PlanningVehicle[] = DEMO_VEHICLES.map((v) => {
    const active = BOOKINGS.find((b) => b.vehicleId === v.id && b.status === "active");
    return {
      id: v.id, brand: v.brand, model: v.model, plate: v.plate, status: v.status,
      category: { name: v.category }, imageUrl: null,
      reservations: active ? [{ status: "active", endDate: iso(at(now, active.end, active.endHour ?? 10)) }] : [],
    };
  });
  const events: PlanningCalendar["events"] = BOOKINGS.map((b) => ({
    id: b.id, reference: b.reference, status: b.status,
    startDate: iso(at(now, b.start, b.startHour ?? 10)), endDate: iso(at(now, b.end, b.endHour ?? 10)),
    vehicle: { plate: vehicleById(b.vehicleId).plate }, client: { name: b.client },
    totalTTC: b.totalTTC, paymentStatus: b.paymentStatus,
  }));
  const blocks: PlanningCalendar["blocks"] = BLOCKS.map((block) => ({
    id: block.id, reference: block.reference, openEnded: true,
    startDate: iso(at(now, block.start)), endDate: iso(at(now, 60)),
    vehicle: { plate: vehicleById(block.vehicleId).plate },
  }));
  return { vehicles, calendar: { events, blocks } };
}

/* ------------------------------------------------------------------ */
/*  FINANCE                                                            */
/* ------------------------------------------------------------------ */
/** Dossiers non facturés (réservations sans facture émise). */
export const DEMO_UNBILLED = { count: 25, amount: 148_367 };

/**
 * Montant TTC des départs d'un jour civil (déterministe). Des jours sans
 * départ existent : la courbe cumulée reste alors plate, sans invention.
 */
function dailyTTC(dayKey: string, extreme: boolean): number {
  const [y, m, d] = dayKey.split("-").map(Number);
  const seed = (y * 372 + m * 31 + d) * 2654435761 % 4294967296;
  const bucket = seed % 7;
  const amount = bucket === 0 ? 0 : 1_800 + (seed % 23) * 420;
  return extreme ? amount * 20 : amount;
}

function daySeries(window: { gte: Date; lt: Date }, extreme: boolean, week = false): number[] {
  const first = jourCivilMaroc(window.gte);
  const span = week ? 7 : Math.max(1, daysDiff(window.gte, new Date(window.lt.getTime() - 1)) + 1);
  return Array.from({ length: Math.min(span, 40) }, (_, i) => {
    const day = ajouterJours(first, i);
    return instantEnMaroc(day) >= window.lt ? 0 : dailyTTC(cleJour(day), extreme);
  });
}

/* ------------------------------------------------------------------ */
/*  KPI                                                               */
/* ------------------------------------------------------------------ */
function kpis(windows: ReturnType<typeof dashboardPeriod>, extreme: boolean, empty = false): KpiData[] {
  const spark = daySeries(windows.current, extreme, windows.period.key === "week");
  const prevSpark = daySeries(windows.reference, extreme, windows.period.key === "week");
  const value = spark.reduce((s, v) => s + v, 0);
  const prevTotal = prevSpark.reduce((s, v) => s + v, 0);
  return [
    {
      id: "revenue",
      label: FR_AR("Montant encaissé des réservations", "المبلغ المحصل من الحجوزات"),
      value,
      format: "mad",
      prevTotal,
      delta: comparableDelta(value, prevTotal) ?? undefined,
      deltaUnit: "pct",
      compareLabel: windows.compareLabel,
      spark,
      prevSpark,
      foot: FR_AR("Par date de création · selon le statut actuel", "حسب تاريخ الإنشاء · وفق حالة الدفع الحالية"),
    },
    {
      id: "occupancy",
      label: FR_AR("Taux d’occupation", "نسبة الإشغال"),
      value: occupancyRate({ rented: RENTED, maintenance: MAINTENANCE, total: FLEET_TOTAL }),
      format: "pct",
      compareLabel: FR_AR(`${RENTED} ${RENTED === 1 ? "loué" : "loués"} sur ${USABLE} véhicules utilisables`, `${RENTED} مكتراة من ${USABLE} مركبة قابلة للاستعمال`),
      spark: [15, 23, 31, 23, 23, 15, 23],
      foot: FR_AR(`${MAINTENANCE} véhicule immobilisé exclu du dénominateur.`, `تُستثنى ${MAINTENANCE} مركبة متوقفة من المقام.`),
      occupiedCount: RENTED, usableVehicles: USABLE, totalVehicles: FLEET_TOTAL,
    },
    {
      id: "available",
      label: FR_AR("Disponibles aujourd’hui", "متوفرة اليوم"),
      value: AVAILABLE,
      format: "count",
      compareLabel: FR_AR(`sur ${FLEET_TOTAL} véhicules`, `من ${FLEET_TOTAL} مركبة`),
      spark: [11, 10, 9, 10, 10, 11, 10],
      foot: FR_AR(`${AVAILABLE} disponibles sur ${FLEET_TOTAL} véhicules.`, `${AVAILABLE} مركبات متوفرة من أصل ${FLEET_TOTAL}.`),
      tone: "success",
      totalActive: FLEET_TOTAL,
      availabilityRate: availabilityRate({ available: AVAILABLE, total: FLEET_TOTAL }),
    },
    {
      id: "unpaid",
      label: FR_AR("Factures à encaisser", "فواتير واجبة التحصيل"),
      value: 0,
      format: "mad",
      compareLabel: FR_AR("0 facture impayée", "0 فاتورة غير مسددة"),
      spark: null,
      unpaidCount: 0,
      foot: empty
        ? FR_AR("À date · factures émises uniquement.", "حتى اليوم · الفواتير الصادرة فقط.")
        : FR_AR(`À date · ${DEMO_UNBILLED.count} réservations non facturées.`, `حتى اليوم · ${DEMO_UNBILLED.count} حجزًا غير مفوتر.`),
      tone: "neutral",
    },
    {
      id: "active",
      label: FR_AR("Locations en cours", "كراءات جارية"),
      value: RENTED,
      format: "count",
      compareLabel: FR_AR(`sur ${FLEET_TOTAL} véhicules`, `من ${FLEET_TOTAL} مركبة`),
      spark: null,
      overdueCount: empty ? 0 : 1,
      foot: FR_AR("À date · dont 1 en retard", "حتى اليوم · منها 1 متأخرة"),
      tone: "info",
    },
  ];
}

/* ------------------------------------------------------------------ */
/*  ACTIONS PRIORITAIRES (8)                                          */
/* ------------------------------------------------------------------ */
function actions(): ActionItemData[] {
  return [
    {
      id: "ret-r-0388",
      kind: "late_return",
      severity: "critical",
      title: "Renault Clio 5 · 34567-د-8",
      detail: FR_AR("Youssef Amrani n’a pas restitué le véhicule · retour prévu il y a 25 jours", "يوسف العمراني لم يُرجع المركبة · موعد الإرجاع قبل 25 يومًا"),
      amount: 4_860,
      ageDays: 25,
      actionLabel: FR_AR("Traiter le retour", "معالجة الإرجاع"),
      action: "close_return",
      target: "reservations",
    },
    {
      id: "doc-v09-assurance",
      kind: "document",
      severity: "high",
      title: FR_AR("Dacia Duster · Assurance · 90123-ه-5", "داسيا داستر · التأمين · 90123-ه-5"),
      detail: FR_AR("Échéance dans 3 jours · véhicule réservé à partir de J+3", "الاستحقاق بعد 3 أيام · المركبة محجوزة ابتداءً من اليوم الثالث"),
      ageDays: 0,
      inDays: 3,
      actionLabel: FR_AR("Renouveler le document", "تجديد الوثيقة"),
      action: "plan",
      target: "vehicles",
    },
    {
      id: "claim-sin-0003",
      kind: "claim",
      severity: "high",
      title: `SIN-2026-0003 · ${name(vehicleById("v04"))}`,
      vehiclePlate: vehicleById("v04").plate,
      detail: FR_AR("Dossier en brouillon", "مسودة ملف"),
      amount: 6_500,
      ageDays: 6,
      actionLabel: FR_AR("Compléter le dossier", "إكمال الملف"),
      action: "open",
      target: "sinistres",
    },
    {
      id: "infraction-0092",
      kind: "infraction",
      severity: "high",
      title: "INF-2026-0092 · Kia Sportage · 89012-د-4",
      detail: FR_AR("Radar · conducteur à désigner sous 45 jours", "رادار · تعيين السائق داخل 45 يومًا"),
      amount: 700,
      ageDays: 4,
      actionLabel: FR_AR("Identifier le conducteur", "تحديد السائق"),
      action: "open",
      target: "reservations", // l’identification du conducteur part du contrat de location
    },
    {
      id: "doc-v13-visite",
      kind: "document",
      severity: "high",
      title: FR_AR("BMW Série 3 · Visite technique · 97531-د-9", "BMW Série 3 · الفحص التقني · 97531-د-9"),
      detail: FR_AR("Échéance dans 7 jours", "الاستحقاق بعد 7 أيام"),
      ageDays: 0,
      inDays: 7,
      actionLabel: FR_AR("Renouveler le document", "تجديد الوثيقة"),
      action: "plan",
      target: "vehicles",
    },
    {
      id: "claim-sin-0001",
      kind: "claim",
      severity: "medium",
      title: "SIN-2026-0001 · Kia Sportage",
      detail: FR_AR("Déclaré à l’assureur", "تم التصريح لشركة التأمين"),
      amount: 12_400,
      ageDays: 12,
      actionLabel: FR_AR("Relancer l’assureur", "تذكير شركة التأمين"),
      action: "open",
      target: "sinistres",
    },
    {
      id: "maint-v05",
      kind: "maintenance",
      severity: "medium",
      title: "Volkswagen Polo · 56789-و-1",
      detail: FR_AR("Immobilisé à l’atelier · remplacement de l’embrayage", "متوقفة في الورشة · تغيير القابض"),
      amount: 4_200,
      ageDays: 4,
      actionLabel: FR_AR("Suivre l’intervention", "متابعة التدخل"),
      action: "plan",
      target: "maintenance",
    },
    {
      id: "doc-v10-vignette",
      kind: "document",
      severity: "medium",
      title: FR_AR("Peugeot 3008 · Vignette · 10234-و-6", "بيجو 3008 · الضريبة السنوية · 10234-و-6"),
      detail: FR_AR("Échéance dans 20 jours", "الاستحقاق بعد 20 يومًا"),
      ageDays: 0,
      inDays: 20,
      actionLabel: FR_AR("Renouveler le document", "تجديد الوثيقة"),
      action: "plan",
      target: "vehicles",
    },
  ];
}

/* ------------------------------------------------------------------ */
/*  PLANNING 7 JOURS (aperçu compact, même source que le Gantt)       */
/* ------------------------------------------------------------------ */
function planningRows(): PlanningRow[] {
  return BOOKINGS.filter((b) => b.end >= 0 && b.start <= 6).map((b) => {
    const v = vehicleById(b.vehicleId);
    return {
      id: `plan-${b.id}`, plate: v.plate, vehicle: name(v),
      start: Math.max(0, b.start), end: Math.min(6, Math.max(0, b.end)),
      state: b.status === "active" ? "rented" : "reserved", client: b.client, late: b.status === "active" && b.end < 0,
    };
  });
}

/* ------------------------------------------------------------------ */
/*  MOUVEMENTS DU JOUR                                                 */
/* ------------------------------------------------------------------ */
function movementOf(b: DemoBooking, kind: MovementRow["kind"], base: Date): MovementRow {
  const v = vehicleById(b.vehicleId);
  const offset = kind === "return" ? b.end : b.start;
  const late = kind === "return" && offset < 0;
  return {
    id: b.id,
    reference: b.reference,
    kind,
    at: iso(at(base, offset, kind === "return" ? b.endHour ?? 10 : b.startHour ?? 10)),
    plate: v.plate,
    vehicle: name(v),
    client: b.client,
    clientFirstName: b.firstName,
    clientLang: b.lang,
    phone: b.phone,
    status: late
      ? { tone: "danger", label: FR_AR("En retard", "متأخر") }
      : kind === "return"
        ? { tone: "warning", label: FR_AR("Retour attendu", "عودة منتظرة") }
        : { tone: "info", label: FR_AR("Départ prévu", "مغادرة مبرمجة") },
    offsetDays: offset,
    lateLabel: late ? `+${Math.abs(offset)}\u00A0j` : undefined,
    balance: b.balance,
  };
}

function movements(base: Date): DashboardSnapshot["movements"] {
  // Aucun départ aujourd'hui (aucune réservation ne démarre à J0).
  const departures = BOOKINGS.filter((b) => b.start === 0 && b.status !== "active").map((b) => movementOf(b, "departure", base));
  const returns = BOOKINGS.filter((b) => b.status === "active" && b.end <= 0).map((b) => movementOf(b, "return", base));
  return { departures, returns };
}

/* ------------------------------------------------------------------ */
/*  RECHERCHE GLOBALE (⌘K)                                            */
/* ------------------------------------------------------------------ */
const SEARCH_INDEX: SearchIndexEntry[] = [
  { id: "s1", kind: "vehicle", label: "Renault Clio 5", meta: "Citadine · 61 240 km", plate: "34567-د-8" },
  { id: "s2", kind: "vehicle", label: "Hyundai Tucson", meta: "SUV · 18 760 km", plate: "78901-ب-3" },
  { id: "s3", kind: "client", label: "Salma Benjelloun", meta: "Client vérifié · 6 locations" },
  { id: "s4", kind: "client", label: "Atlas Logistics SARL", meta: "Entreprise · ICE 002458796000031" },
  { id: "s6", kind: "invoice", label: "FACT-2026-0187", meta: "Payée" },
];

export const DEMO_SEARCH_INDEX = SEARCH_INDEX;

/* ------------------------------------------------------------------ */
/*  COMPOSITION                                                       */
/* ------------------------------------------------------------------ */
/** Le deuxième argument accepte toujours une Date (ancien appel de test/démo). */
export function buildDemoSnapshot(
  flags: DemoFlags = {},
  periodOrDate: DashboardPeriodKey | Date = "month",
  now = periodOrDate instanceof Date ? periodOrDate : demoNow(),
): DashboardSnapshot {
  const windows = dashboardPeriod(now, periodOrDate instanceof Date ? "month" : periodOrDate);
  const empty = flags.empty;
  const extreme = flags.extreme;

  const baseActions = empty ? [] : actions();
  const baseMovements = empty ? { departures: [], returns: [] } : movements(now);

  const allActions: ActionItemData[] = extreme
    ? [
        {
          id: "ext-1",
          kind: "late_return",
          severity: "critical",
          title: "Mercedes-Benz Classe C · 24680-ب-8",
          detail: FR_AR(
            "Abdellah Benjelloun El Idrissi El Ouazzani n’a pas restitué le véhicule — dossier transmis au contentieux",
            "عبد الله بنجلون الإدريسي الوزاني لم يُرجع المركبة — الملف أحيل على القضاء",
          ),
          amount: 1_248_600,
          ageDays: 60,
          actionLabel: FR_AR("Traiter le retour", "معالجة الإرجاع"),
          action: "close_return",
          target: "reservations",
        },
        ...baseActions.slice(0, 4),
      ]
    : baseActions;

  const allMovements = extreme
    ? {
        departures: baseMovements.departures,
        returns: baseMovements.returns.map((row) =>
          row.offsetDays < 0
            ? { ...row, client: "Abdellah Benjelloun El Idrissi El Ouazzani", at: iso(at(now, -60, 15)), lateLabel: "+60\u00A0j", offsetDays: -60, balance: 1_248_600 }
            : row,
        ),
      }
    : baseMovements;

  const indicators = kpis(windows, Boolean(extreme), Boolean(empty));
  const firstRevenueDay = jourCivilMaroc(windows.current.gte);
  // The design fixture already has synthetic daily totals. Show a demo
  // receipt for each nonzero day without changing the finance card's series.
  const revenueReservations = (indicators.find(kpi => kpi.id === "revenue")?.spark ?? []).flatMap((amount, i) => {
    const day = cleJour(ajouterJours(firstRevenueDay, i));
    return amount ? [{ reference: `DEMO-${day}`, day, amount }] : [];
  });

  return {
    source: "demo",
    warnings: flags.partial ? ["todayCounts.returns"] : [],
    todayCounts: {
      departures: allMovements.departures.filter((r) => r.offsetDays === 0).length,
      returns: flags.partial ? null : allMovements.returns.filter((r) => r.offsetDays === 0).length,
    },
    user: {
      firstName: "Ahmed",
      fullName: "Ahmed Bennani",
      role: FR_AR("Gérant", "المسيّر"),
      agency: "Casablanca",
    },
    now: iso(now),
    kpis: indicators,
    revenueReservations,
    unbilledReservations: empty ? { amount: 0, count: 0 } : DEMO_UNBILLED,
    actions: allActions,
    fleet: FLEET,
    parkingVehicles: DEMO_VEHICLES.map(({ id, plate, status, brand, model }) => {
      const rental = BOOKINGS.filter(b => b.vehicleId === id && b.status === "active").sort((a, b) => a.end - b.end)[0];
      return { id, plate, status, brand, model, ...(status === "rented" && rental && {
        returnAt: iso(at(now, rental.end, rental.endHour ?? 9)), reservationId: rental.id,
      }) };
    }),
    planning: { days: planningDays(now), rows: planningRows() },
    movements: allMovements,
    notices: [],
    searchIndex: [...SEARCH_INDEX, ...BOOKINGS.map((booking): SearchIndexEntry => {
      const vehicle = vehicleById(booking.vehicleId);
      const start = at(now, booking.start, booking.startHour ?? 9);
      const end = at(now, booking.end, booking.endHour ?? 10);
      const format = new Intl.DateTimeFormat("fr-FR", { timeZone: "Africa/Casablanca" });
      return { id: booking.id, kind: "reservation", label: booking.reference,
        meta: `${name(vehicle)} · ${format.format(start)} → ${format.format(end)}`, plate: vehicle.plate,
        reservationStatus: booking.status, reservationPeriod: { start: iso(start), end: iso(end) } };
    })],
    period: windows.period,
  };
}
