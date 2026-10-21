// Outil de test (cas e) : initialise la base PostgreSQL locale de test
// avec le schéma calqué sur prisma/schema.prisma et des données réalistes.
// Usage : node scripts/test/pg-setup.mjs
import { Pool } from "pg";

const pool = new Pool({
  host: "127.0.0.1",
  port: 54329,
  user: "demo",
  database: "postgres",
  max: 1,
});

const DDL = `
CREATE DATABASE ahmedredcars;
`;

async function main() {
  const admin = new Pool({ host: "127.0.0.1", port: 54329, user: "demo", database: "postgres", max: 1 });
  try {
    await admin.query(DDL);
    console.log("base ahmedredcars créée");
  } catch (e) {
    if (e.code === "42P04") console.log("base ahmedredcars déjà existante");
    else throw e;
  }
  await admin.end();

  const db = new Pool({ host: "127.0.0.1", port: 54329, user: "demo", database: "ahmedredcars", max: 1 });
  await db.query(`
    DROP TABLE IF EXISTS "Reservation", "Vehicle", "VehicleCategory", "Client", "AgencySettings", "Notification", "AuditLog" CASCADE;

    CREATE TABLE "AgencySettings" (
      id text PRIMARY KEY,
      name text NOT NULL DEFAULT 'Ahmed Red Cars',
      address text, city text, phone text, email text,
      ice text, "ifNumber" text, patente text, rc text,
      "logoUrl" text, "tvaRate" double precision DEFAULT 0.20,
      "updatedAt" timestamptz DEFAULT now()
    );
    -- Mirror the legacy DB schema; the public pricing path intentionally does not read these tier columns.
    CREATE TABLE "VehicleCategory" (
      id text PRIMARY KEY, name text UNIQUE, description text,
      "basePriceDay" int, "price3to6Days" int, "price7plusDays" int, icon text,
      "createdAt" timestamptz DEFAULT now(), "updatedAt" timestamptz DEFAULT now()
    );
    CREATE TABLE "Vehicle" (
      id text PRIMARY KEY, plate text UNIQUE, brand text, model text,
      "year" int, color text, vin text,
      "categoryId" text REFERENCES "VehicleCategory"(id),
      "fuelType" text, transmission text, seats int DEFAULT 5, doors int DEFAULT 5,
      mileage int DEFAULT 0, status text DEFAULT 'available',
      "imageUrl" text,
      "createdAt" timestamptz DEFAULT now(), "updatedAt" timestamptz DEFAULT now()
    );
    CREATE TABLE "Client" (
      id text PRIMARY KEY DEFAULT gen_random_uuid()::text, type text DEFAULT 'individual',
      "firstName" text, "lastName" text, "companyName" text, cin text,
      "passportNumber" text, "licenseNumber" text,
      "licenseIssueDate" timestamptz, "licenseExpiryDate" timestamptz,
      "licenseCountry" text DEFAULT 'Maroc',
      phone text, email text, address text, city text,
      nationality text DEFAULT 'Marocaine',
      "kycStatus" text DEFAULT 'pending', blacklisted boolean DEFAULT false,
      "blacklistReason" text, notes text,
      "createdAt" timestamptz DEFAULT now(), "updatedAt" timestamptz DEFAULT now()
    );
    CREATE TABLE "Reservation" (
      id text PRIMARY KEY DEFAULT gen_random_uuid()::text, reference text UNIQUE,
      "vehicleId" text REFERENCES "Vehicle"(id),
      "clientId" text REFERENCES "Client"(id),
      "startDate" timestamptz, "endDate" timestamptz,
      "actualStartDate" timestamptz, "actualEndDate" timestamptz,
      "dailyPriceHT" int, days int, "subtotalHT" int,
      "tvaRate" double precision DEFAULT 0.20, "tvaAmount" int, "totalTTC" int,
      "depositAmount" int DEFAULT 0,
      "startMileage" int, "endMileage" int, "mileageLimit" int,
      status text DEFAULT 'pending', "paymentMethod" text,
      "paymentStatus" text DEFAULT 'unpaid', "paidAmount" int DEFAULT 0,
      "checkoutNotes" text, "checkinNotes" text, options text,
      "clientSignature" text, "signedAt" timestamptz,
      "ownerSignature" text, "ownerSignedAt" timestamptz,
      "createdAt" timestamptz DEFAULT now(), "updatedAt" timestamptz DEFAULT now()
    );
    CREATE TABLE "Notification" (
      id text PRIMARY KEY DEFAULT gen_random_uuid()::text, type text DEFAULT 'reservation_new',
      title text, message text,
      "reservationId" text, reference text, "vehicleLabel" text,
      status text DEFAULT 'unread', meta text,
      "createdAt" timestamptz DEFAULT now(), "readAt" timestamptz
    );
    CREATE TABLE "AuditLog" (
      id text PRIMARY KEY DEFAULT gen_random_uuid()::text, "userId" text, "userEmail" text, "userName" text,
      action text, entity text, "entityId" text, "entityLabel" text,
      details text, "ipAddress" text, "createdAt" timestamptz DEFAULT now()
    );
  `);

  // Données réelles de test — marquées « BASE TEST » pour être
  // immédiatement distinguables des seeds du mode démo.
  await db.query(`
    INSERT INTO "AgencySettings" (id, name, address, city, phone, email, ice)
    VALUES ('singleton', 'Ahmed Red Cars BASE TEST', '10 Rue du Test SQL', 'Casablanca', '+212 522 999 888', 'test@ahmed-red-cars.ma', 'ICE-TEST-123')
  `);
  await db.query(`
    INSERT INTO "VehicleCategory" (id, name, "basePriceDay", "price3to6Days", "price7plusDays", icon)
    VALUES ('cat-suv', 'SUV BASE TEST', 600, 560, 520, 'truck')
  `);
  await db.query(`
    INSERT INTO "Vehicle" (id, plate, brand, model, "year", "categoryId", "fuelType", transmission, seats, doors, mileage, status)
    VALUES
      ('veh-test-1', 'TEST-AA-1', 'Hyundai', 'Tucson BASE TEST', 2024, 'cat-suv', 'diesel', 'automatique', 5, 5, 9700, 'available'),
      ('veh-test-2', 'TEST-BB-2', 'Kia', 'Sportage BASE TEST', 2023, 'cat-suv', 'diesel', 'automatique', 5, 5, 26100, 'available')
  `);
  // Un client + une réservation CONFIRMÉE existante sur veh-test-2 :
  // prouve que le mode démo lit les disponibilités réelles (cas e).
  await db.query(`
    INSERT INTO "Client" (id, "firstName", "lastName", phone, email)
    VALUES ('client-existant-1', 'Existant', 'Déjà-Client', '+212661000111', 'existant@test.ma')
  `);
  await db.query(`
    INSERT INTO "Reservation" (id, reference, "vehicleId", "clientId", "startDate", "endDate",
      "dailyPriceHT", days, "subtotalHT", "tvaRate", "tvaAmount", "totalTTC", "depositAmount", status)
    VALUES ('res-existante-1', 'RES-2026-EXIST01', 'veh-test-2', 'client-existant-1',
      now() + interval '30 days', now() + interval '34 days',
      600, 4, 2400, 0.20, 480, 2880, 1200, 'confirmed')
  `);

  const { rows } = await db.query(`
    SELECT (SELECT COUNT(*) FROM "Reservation") AS reservations,
           (SELECT COUNT(*) FROM "Client") AS clients,
           (SELECT COUNT(*) FROM "Vehicle") AS vehicles,
           (SELECT COUNT(*) FROM "Notification") AS notifications,
           (SELECT COUNT(*) FROM "AuditLog") AS audit
  `);
  console.log("État initial de la base :", rows[0]);
  await db.end();
  await pool.end();
}

main().catch((e) => { console.error(e); process.exit(1); });
