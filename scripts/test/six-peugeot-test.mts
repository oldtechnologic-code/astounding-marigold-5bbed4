import assert from "node:assert/strict";
import { vehicleSlug, formatSlug, extractIdSuffix } from "../../src/lib/utils";
import type { PublicVehicle, BookingInput } from "../../src/lib/types";

// ============================================================
// SIMULATION DE LA BASE POSTGRESQL AVEC 6 PEUGEOT 208
// ============================================================

interface DbVehicle {
  id: string;
  plate: string;
  brand: string;
  model: string;
  year: number;
  color: string;
  fuelType: string;
  transmission: string;
  seats: number;
  doors: number;
  mileage: number;
  status: string;
  categoryId: string;
  updatedAt: Date;
  hasImage: boolean;
}

const dbCategory = {
  id: "cat-eco",
  name: "Économique",
  basePriceDay: 250,
  icon: "car",
};

const dbVehicles: DbVehicle[] = [
  { id: "veh-208-01", plate: "11111-A-1", brand: "Peugeot", model: "208", year: 2024, color: "Blanc", fuelType: "essence", transmission: "manuelle", seats: 5, doors: 5, mileage: 5000, status: "available", categoryId: "cat-eco", updatedAt: new Date("2026-01-01T10:00:00Z"), hasImage: true },
  { id: "veh-208-02", plate: "22222-B-2", brand: "Peugeot", model: "208", year: 2024, color: "Noir", fuelType: "diesel", transmission: "automatique", seats: 5, doors: 5, mileage: 12000, status: "available", categoryId: "cat-eco", updatedAt: new Date("2026-01-02T10:00:00Z"), hasImage: true },
  { id: "veh-208-03", plate: "33333-C-3", brand: "Peugeot", model: "208", year: 2023, color: "Gris", fuelType: "essence", transmission: "manuelle", seats: 5, doors: 5, mileage: 22000, status: "available", categoryId: "cat-eco", updatedAt: new Date("2026-01-03T10:00:00Z"), hasImage: true },
  { id: "veh-208-04", plate: "44444-D-4", brand: "Peugeot", model: "208", year: 2024, color: "Bleu", fuelType: "essence", transmission: "automatique", seats: 5, doors: 5, mileage: 8000, status: "available", categoryId: "cat-eco", updatedAt: new Date("2026-01-04T10:00:00Z"), hasImage: true },
  { id: "veh-208-05", plate: "55555-E-5", brand: "Peugeot", model: "208", year: 2023, color: "Rouge", fuelType: "diesel", transmission: "manuelle", seats: 5, doors: 5, mileage: 31000, status: "available", categoryId: "cat-eco", updatedAt: new Date("2026-01-05T10:00:00Z"), hasImage: true },
  { id: "veh-208-06", plate: "66666-F-6", brand: "Peugeot", model: "208", year: 2024, color: "Jaune", fuelType: "hybride", transmission: "automatique", seats: 5, doors: 5, mileage: 4500, status: "available", categoryId: "cat-eco", updatedAt: new Date("2026-01-06T10:00:00Z"), hasImage: true },
];

const dbClients: any[] = [];
const dbReservations: any[] = [];
const executedSqlQueries: { sql: string; params?: any[] }[] = [];

// Interception des requêtes PostgreSQL pour tester avec les 6 véhicules
const globalForPg = globalThis as any;
const mockPool = {
  async query(text: string, params: any[] = []) {
    executedSqlQueries.push({ sql: text, params });
    const cleanSql = text.replace(/\s+/g, " ").trim();

    // information_schema
    if (cleanSql.includes("information_schema.columns")) {
      return { rows: [{ ok: 1 }] };
    }

    // SELECT AgencySettings
    if (cleanSql.includes('FROM "AgencySettings"')) {
      return {
        rows: [
          {
            id: "singleton",
            name: "Ahmed Red Cars Test",
            address: "12 Bd Mohammed V",
            city: "Casablanca",
            phone: "+212 661 412759",
            email: "contact@ahmed-red-cars.ma",
            ice: "ICE-TEST",
            ifNumber: "IF-TEST",
            patente: "PAT-TEST",
            rc: "RC-TEST",
            logoUrl: null,
            tvaRate: 0.2,
          },
        ],
      };
    }

    // SELECT VehicleCategory
    if (cleanSql.includes('FROM "VehicleCategory"')) {
      return { rows: [{ ...dbCategory, base: dbCategory.basePriceDay }] };
    }

    // findVehicleIdBySlug query
    if (cleanSql.includes('SELECT v.id, v.brand, v.model FROM "Vehicle" v')) {
      return {
        rows: dbVehicles.map((v) => ({ id: v.id, brand: v.brand, model: v.model })),
      };
    }

    // Vehicle select (all or by id)
    if (cleanSql.includes('FROM "Vehicle" v')) {
      let filtered = [...dbVehicles];
      if (cleanSql.includes('WHERE v."id" = $1')) {
        filtered = filtered.filter((v) => v.id === params[0]);
      }
      const rows = filtered.map((v) => ({
        id: v.id,
        plate: v.plate,
        brand: v.brand,
        model: v.model,
        year: v.year,
        color: v.color,
        description: null,
        fuelType: v.fuelType,
        transmission: v.transmission,
        seats: v.seats,
        doors: v.doors,
        mileage: v.mileage,
        status: v.status,
        updatedAt: v.updatedAt,
        hasImage: v.hasImage,
        categoryId: v.categoryId,
        cat_id: dbCategory.id,
        cat_name: dbCategory.name,
        cat_base: dbCategory.basePriceDay,
        cat_icon: dbCategory.icon,
      }));
      return { rows };
    }

    // Busy vehicles in period
    if (cleanSql.includes('FROM "Reservation"') && cleanSql.includes('"vehicleId"')) {
      if (cleanSql.includes('WHERE "vehicleId" = $1') || cleanSql.includes("COUNT(*)")) {
        const vehicleId = params[0];
        const start = new Date(params[1]);
        const end = new Date(params[2]);
        const conflicts = dbReservations
          .filter((r) => r.vehicleId === vehicleId && ["confirmed", "pending", "active"].includes(r.status))
          .filter((r) => !(new Date(r.endDate) <= start || new Date(r.startDate) >= end));
        return { rows: [{ c: conflicts.length }] };
      }
      if (cleanSql.includes("WHERE status IN") || cleanSql.includes("NOT (\"endDate\" <=")) {
        const start = new Date(params[0]);
        const end = new Date(params[1]);
        const busy = dbReservations
          .filter((r) => ["confirmed", "pending", "active"].includes(r.status))
          .filter((r) => !(new Date(r.endDate) <= start || new Date(r.startDate) >= end))
          .map((r) => ({ id: r.vehicleId, vehicleId: r.vehicleId }));
        return { rows: busy };
      }
    }

    // Client queries
    if (cleanSql.includes('FROM "Client"')) {
      if (cleanSql.includes("blacklisted = true")) {
        const found = dbClients.filter((c) => c.blacklisted === true);
        return { rows: found };
      }
      if (cleanSql.includes("WHERE phone = $1")) {
        const found = dbClients.filter((c) => c.phone === params[0]);
        return { rows: found };
      }
      if (cleanSql.includes("WHERE id = $1")) {
        const found = dbClients.filter((c) => c.id === params[0]);
        return { rows: found };
      }
      return { rows: dbClients };
    }

    // INSERT INTO "Client"
    if (cleanSql.includes('INSERT INTO "Client"')) {
      const newClient = {
        id: `client-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        firstName: params[0],
        lastName: params[1],
        phone: params[2],
        email: params[3],
        cin: params[4],
        passportNumber: params[5],
        licenseNumber: params[6],
        licenseCountry: params[7],
        nationality: params[8],
        address: params[9],
        city: params[10],
        blacklisted: false,
      };
      dbClients.push(newClient);
      return { rows: [newClient] };
    }

    // INSERT INTO "Reservation"
    if (cleanSql.includes('INSERT INTO "Reservation"')) {
      const newRes = {
        id: `res-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        reference: params[0],
        vehicleId: params[1],
        clientId: params[2],
        startDate: params[3],
        endDate: params[4],
        dailyPriceHT: params[5],
        days: params[6],
        subtotalHT: params[7],
        tvaRate: params[8],
        tvaAmount: params[9],
        totalTTC: params[10],
        depositAmount: params[11],
        status: "pending",
        paymentStatus: "unpaid",
        options: params[12],
        createdAt: new Date(),
      };
      dbReservations.push(newRes);
      return { rows: [newRes] };
    }

    // Notification & Audit
    if (cleanSql.includes('INSERT INTO "Notification"') || cleanSql.includes('INSERT INTO "AuditLog"')) {
      return { rows: [{ id: "logged" }] };
    }

    return { rows: [] };
  },
  async connect() {
    return {
      query: this.query.bind(this),
      release: () => {},
    };
  },
};

globalForPg.__pgPool = mockPool;
process.env.DEMO_MODE = "false";
process.env.DATABASE_URL = "postgresql://mock:mock@localhost:5432/mock";

// Import modules
const {
  getVehicles,
  getVehicleById,
  getVehicleBySlug,
  findVehicleIdBySlug,
  resolveFleetSlugs,
  searchFleetAvailability,
  createReservation,
} = await import("../../src/lib/repo");
const sitemap = (await import("../../src/app/sitemap")).default;

async function runTests() {
  console.log("============================================================");
  console.log("VÉRIFICATION : FLOTTE DE 6 PEUGEOT 208");
  console.log("============================================================\n");

  // Interception des logs pour vérifier les codes d'événement
  const loggedWarnings: string[] = [];
  const origWarn = console.warn;
  console.warn = (...args: any[]) => {
    loggedWarnings.push(args.map(String).join(" "));
    origWarn(...args);
  };

  // ------------------------------------------------------------
  // a. 6 slugs distincts ; chaque /vehicules/<slug> et /reservation/<slug> affiche SON véhicule
  // ------------------------------------------------------------
  console.log("--- Test a : 6 slugs distincts et résolution unique ---");
  const vehicles = await getVehicles({ includeUnavailable: true });
  assert.equal(vehicles.length, 6, "Doit renvoyer 6 véhicules");

  const slugs = vehicles.map((v) => vehicleSlug(v));
  console.log("Slugs générés pour les 6 Peugeot 208 :");
  vehicles.forEach((v, idx) => {
    console.log(`  Véhicule n°${idx + 1} (${v.id}, ${v.plate}, ${v.color}) -> slug: "${vehicleSlug(v)}", image: "${v.imageUrl}"`);
  });

  const uniqueSlugs = new Set(slugs);
  assert.equal(uniqueSlugs.size, 6, "Les 6 slugs doivent être strictement distincts");

  // Résolution individuelle par slug
  for (let i = 0; i < vehicles.length; i++) {
    const v = vehicles[i];
    const slug = slugs[i];

    const resolvedId = await findVehicleIdBySlug(slug);
    assert.equal(resolvedId, v.id, `findVehicleIdBySlug("${slug}") doit renvoyer l'id ${v.id}`);

    const resolvedVehicle = await getVehicleBySlug(slug);
    assert.ok(resolvedVehicle, `getVehicleBySlug("${slug}") doit résoudre le véhicule`);
    assert.equal(resolvedVehicle!.id, v.id, `Le véhicule résolu doit avoir l'id ${v.id}`);
    assert.equal(resolvedVehicle!.plate, v.plate, `Le véhicule résolu doit avoir la plaque ${v.plate}`);
    assert.equal(resolvedVehicle!.color, v.color, `Le véhicule résolu doit avoir la couleur ${v.color}`);
    assert.equal(resolvedVehicle!.imageUrl, v.imageUrl, `Le véhicule résolu doit avoir son URL d'image propre`);
  }
  console.log("✓ Test a PASS : 6 slugs uniques résolvant chacun leur propre véhicule avec id, plaque, couleur et photo.\n");

  // ------------------------------------------------------------
  // b. Réservation créée via le slug du véhicule n°4
  // ------------------------------------------------------------
  console.log("--- Test b : Réservation sur le slug du véhicule n°4 (veh-208-04) ---");
  const slug4 = vehicleSlug(vehicles[3]);
  const vehicle4 = await getVehicleBySlug(slug4);
  assert.ok(vehicle4);
  assert.equal(vehicle4!.id, "veh-208-04");

  const initialSqlCount = executedSqlQueries.length;
  const booking4: BookingInput = {
    vehicleId: vehicle4!.id,
    startDate: "2026-10-10T10:00:00.000Z",
    endDate: "2026-10-14T10:00:00.000Z",
    pickupLocation: "Casablanca",
    dropoffLocation: "Casablanca",
    firstName: "Karim",
    lastName: "Bennani",
    phone: "+212661999888",
    email: "karim@example.com",
  };

  const res4 = await createReservation(booking4);
  assert.equal(res4.vehicleId, "veh-208-04", "La réservation doit être liée au véhicule n°4 (veh-208-04)");

  // Affiche la requête SQL d'insertion exécutée
  const insertSql = executedSqlQueries
    .slice(initialSqlCount)
    .find((q) => q.sql.includes('INSERT INTO "Reservation"'));
  console.log("Requête SQL exécutée pour la réservation du véhicule n°4 :");
  console.log("  SQL :", insertSql?.sql.replace(/\s+/g, " ").trim());
  console.log("  Params [vehicleId, clientId, start, end, ...]:", insertSql?.params);
  assert.equal(insertSql?.params?.[1], "veh-208-04", "Le paramètre vehicleId dans INSERT INTO Reservation doit être veh-208-04");
  console.log("✓ Test b PASS : Réservation enregistrée avec le vehicleId du véhicule n°4 (veh-208-04).\n");

  // ------------------------------------------------------------
  // c. Disponibilité : n°4 réservé n'affecte pas les 5 autres, double résa sur n°4 refusée
  // ------------------------------------------------------------
  console.log("--- Test c : Isolation des réservations et refus de collision de dates ---");
  // 1. Les 5 autres véhicules doivent rester disponibles
  const searchDuring = await searchFleetAvailability(
    new Date("2026-10-10T10:00:00.000Z"),
    new Date("2026-10-14T10:00:00.000Z")
  );
  assert.equal(searchDuring.fleetCount, 6, "Total flotte examiné = 6");
  assert.equal(searchDuring.busyCount, 1, "Un seul véhicule occupé (n°4)");
  assert.equal(searchDuring.results.length, 5, "5 véhicules libres");
  const availableIds = searchDuring.results.map((r) => r.vehicle.id);
  assert.ok(!availableIds.includes("veh-208-04"), "Le véhicule n°4 ne doit PAS être dans les résultats disponibles");
  assert.ok(availableIds.includes("veh-208-01"), "Le véhicule n°1 doit être disponible");
  assert.ok(availableIds.includes("veh-208-02"), "Le véhicule n°2 doit être disponible");
  assert.ok(availableIds.includes("veh-208-03"), "Le véhicule n°3 doit être disponible");
  assert.ok(availableIds.includes("veh-208-05"), "Le véhicule n°5 doit être disponible");
  assert.ok(availableIds.includes("veh-208-06"), "Le véhicule n°6 doit être disponible");

  // 2. Réserver une seconde fois le n°4 aux mêmes dates doit être refusé
  await assert.rejects(
    createReservation({
      ...booking4,
      firstName: "Autre",
      lastName: "Client",
      phone: "+212661000999",
      email: "autre@example.com",
    }),
    (err: any) => err?.code === "UNAVAILABLE",
    "Une 2e réservation sur le véhicule n°4 aux mêmes dates doit lever UNAVAILABLE"
  );
  console.log("✓ Test c PASS : Le véhicule n°4 est bloqué aux dates choisies, les 5 autres restent disponibles, double réservation refusée.\n");

  // ------------------------------------------------------------
  // d. Recherche par dates : affiche les 6 véhicules (sur période libre) pointant vers le bon slug
  // ------------------------------------------------------------
  console.log("--- Test d : Recherche par dates et liens des résultats ---");
  const searchFree = await searchFleetAvailability(
    new Date("2026-11-01T10:00:00.000Z"),
    new Date("2026-11-05T10:00:00.000Z")
  );
  assert.equal(searchFree.results.length, 6, "Tous les 6 véhicules doivent être disponibles sur une période libre");
  for (const res of searchFree.results) {
    const cardSlug = vehicleSlug(res.vehicle);
    const resolved = await findVehicleIdBySlug(cardSlug);
    assert.equal(resolved, res.vehicle.id, `Le slug de la carte ${cardSlug} doit pointer vers ${res.vehicle.id}`);
  }
  console.log("✓ Test d PASS : Les 6 résultats de recherche pointent chacun vers le slug de leur propre véhicule.\n");

  // ------------------------------------------------------------
  // e. Ancien slug legacy "peugeot-208" : compatibilité et log SLUG_LEGACY_MATCH
  // ------------------------------------------------------------
  console.log("--- Test e : Compatibilité slug legacy 'peugeot-208' ---");
  loggedWarnings.length = 0;
  const legacyResolvedId = await findVehicleIdBySlug("peugeot-208");
  assert.equal(legacyResolvedId, "veh-208-01", "Le slug legacy doit renvoyer le premier véhicule (veh-208-01)");

  const legacyVehicle = await getVehicleBySlug("peugeot-208");
  assert.ok(legacyVehicle);
  assert.equal(legacyVehicle!.id, "veh-208-01");

  const legacyLog = loggedWarnings.find((w) => w.includes("SLUG_LEGACY_MATCH"));
  assert.ok(legacyLog, "Un log SLUG_LEGACY_MATCH doit avoir été émis avec le niveau warn");
  console.log("Log SLUG_LEGACY_MATCH intercepté :", legacyLog);
  console.log("✓ Test e PASS : L'ancien slug 'peugeot-208' résout le premier véhicule et logge SLUG_LEGACY_MATCH.\n");

  // ------------------------------------------------------------
  // f. Sitemap : aucun doublon
  // ------------------------------------------------------------
  console.log("--- Test f : Sitemap sans aucun doublon ---");
  const sitemapEntries = await sitemap();
  const sitemapUrls = sitemapEntries.map((e) => e.url);
  const vehicleUrls = sitemapUrls.filter((u) => u.includes("/vehicules/"));
  console.log("URLs véhicules dans le sitemap :", vehicleUrls);
  const expectedVehicleUrls = dbVehicles.length * 3; // six véhicules dans les trois langues du site
  assert.equal(vehicleUrls.length, expectedVehicleUrls, `Le sitemap doit contenir exactement ${expectedVehicleUrls} URLs véhicule/localisation`);
  assert.equal(new Set(vehicleUrls).size, expectedVehicleUrls, "Le sitemap ne doit comporter AUCUN doublon d'URL véhicule");
  assert.equal(new Set(sitemapUrls).size, sitemapUrls.length, "Le sitemap complet ne doit comporter AUCUN doublon");
  console.log(`✓ Test f PASS : Sitemap généré avec ${expectedVehicleUrls} URLs véhicule/localisation distinctes, 0 doublon.\n`);

  console.log("============================================================");
  console.log("TOUS LES TESTS (a à f) ONT RÉUSSI AVEC SUCCÈS !");
  console.log("============================================================");
}

runTests().catch((e) => {
  console.error("ÉCHEC DES TESTS :", e);
  process.exit(1);
});
