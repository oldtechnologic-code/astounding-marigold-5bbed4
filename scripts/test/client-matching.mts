import assert from "node:assert/strict";
import { Pool } from "pg";
import type { BookingInput } from "../../src/lib/types";

const db = new Pool({
  host: "127.0.0.1",
  port: 54329,
  user: "demo",
  database: "ahmedredcars",
  max: 1,
});

process.env.DEMO_MODE = "false";
process.env.DATABASE_URL = "postgresql://demo@127.0.0.1:54329/ahmedredcars";
process.env.DATABASE_SSL = "false";

const { createReservation } = await import("../../src/lib/repo");

type BookingOverrides = Partial<BookingInput>;

const createdClientIds = new Set<string>();
const createdReservationIds = new Set<string>();

async function insertClient(
  id: string,
  firstName: string,
  lastName: string,
  phone: string,
  cin: string | null = null,
  blacklisted = false,
): Promise<void> {
  await db.query(
    `INSERT INTO "Client" (id, "firstName", "lastName", phone, cin, blacklisted)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [id, firstName, lastName, phone, cin, blacklisted]
  );
  createdClientIds.add(id);
}

function booking(overrides: BookingOverrides = {}) {
  return {
    vehicleId: "veh-test-1",
    startDate: "2030-01-01T10:00:00.000Z",
    endDate: "2030-01-02T10:00:00.000Z",
    pickupLocation: "Agence",
    dropoffLocation: "Agence",
    firstName: "Client",
    lastName: "Test",
    phone: "+212660000000",
    email: "client-test@example.com",
    ...overrides,
  };
}

async function countWrites() {
  const { rows } = await db.query(`
    SELECT
      (SELECT COUNT(*)::int FROM "Client") AS clients,
      (SELECT COUNT(*)::int FROM "Reservation") AS reservations,
      (SELECT COUNT(*)::int FROM "Notification") AS notifications,
      (SELECT COUNT(*)::int FROM "AuditLog") AS audit_logs
  `);
  return rows[0];
}

try {
  // a. Même téléphone, même nom après normalisation : même client.
  await insertClient("client-match-name", "Élodie", "García", "+212660000001");
  const sameName = await createReservation(
    booking({
      firstName: "elodie",
      lastName: "garcia",
      phone: "+212660000001",
      email: "same-name@example.com",
    })
  );
  assert.equal(sameName.clientId, "client-match-name");
  createdReservationIds.add(sameName.id);
  console.log("a. PASS — téléphone + nom normalisé réutilise le client");

  // b. Même téléphone, nom différent : nouveau client avec le nom saisi.
  await insertClient("client-different-name", "Alice", "Martin", "+212660000002");
  const differentName = await createReservation(
    booking({
      startDate: "2030-01-03T10:00:00.000Z",
      endDate: "2030-01-04T10:00:00.000Z",
      firstName: "Bob",
      lastName: "Durand",
      phone: "+212660000002",
      email: "different-name@example.com",
    })
  );
  assert.notEqual(differentName.clientId, "client-different-name");
  assert.equal(differentName.client?.firstName, "Bob");
  assert.equal(differentName.client?.lastName, "Durand");
  createdClientIds.add(differentName.clientId);
  createdReservationIds.add(differentName.id);
  console.log("b. PASS — nom différent crée un client portant le nouveau nom");
  // Le cas b nécessite deux clients partageant le téléphone. On retire ces
  // lignes de test avant d'ajouter la contrainte artificielle du cas 23505.
  await db.query(`DELETE FROM "Notification" WHERE "reservationId" = $1`, [differentName.id]);
  await db.query(`DELETE FROM "AuditLog" WHERE "entityId" = $1`, [differentName.id]);
  await db.query(`DELETE FROM "Reservation" WHERE id = $1`, [differentName.id]);
  await db.query(`DELETE FROM "Client" WHERE id = $1`, [differentName.clientId]);
  createdReservationIds.delete(differentName.id);
  createdClientIds.delete(differentName.clientId);

  // c. Même CIN, téléphone différent : même client.
  await insertClient("client-match-cin", "Céline", "Rami", "+212660000003", "CIN-STEP6");
  const sameCin = await createReservation(
    booking({
      startDate: "2030-01-05T10:00:00.000Z",
      endDate: "2030-01-06T10:00:00.000Z",
      firstName: "Autre",
      lastName: "Nom",
      phone: "+212660000004",
      cin: "CIN-STEP6",
      email: "same-cin@example.com",
    })
  );
  assert.equal(sameCin.clientId, "client-match-cin");
  createdReservationIds.add(sameCin.id);
  console.log("c. PASS — CIN réutilise le client malgré un autre téléphone");

  // d. Le téléphone d'un client blacklisté bloque même avec un autre nom.
  await insertClient("client-blacklisted", "François", "Noir", "+212660000005", null, true);
  await assert.rejects(
    createReservation(
      booking({
        startDate: "2030-01-07T10:00:00.000Z",
        endDate: "2030-01-08T10:00:00.000Z",
        firstName: "Nouveau",
        lastName: "Nom",
        phone: "+212660000005",
        email: "blacklisted@example.com",
      })
    ),
    (error: any) => error?.code === "BLACKLISTED"
  );
  console.log("d. PASS — téléphone blacklisté refusé avec un nom différent");
  // La vérification de liste noire intervient après la création candidate ;
  // cette ligne candidate n'est pas une réservation et ne doit pas perturber
  // la contrainte artificielle du cas suivant.
  await db.query(
    `DELETE FROM "Client" WHERE phone = $1 AND id <> $2`,
    ["+212660000005", "client-blacklisted"]
  );

  // Violation 23505 : le repli doit réutiliser le client existant et logger
  // un code sans faire apparaître les données de la personne.
  await insertClient("client-unique-phone", "Hassan", "Unique", "+212660000006");
  await db.query(`CREATE UNIQUE INDEX client_matching_test_phone_uq ON "Client" (phone)`);
  const warningLines: string[] = [];
  const originalWarn = console.warn;
  console.warn = (...args: unknown[]) => {
    warningLines.push(args.join(" "));
    originalWarn(...args);
  };
  let uniqueConflictReservation;
  try {
    uniqueConflictReservation = await createReservation(
      booking({
        startDate: "2030-01-09T10:00:00.000Z",
        endDate: "2030-01-10T10:00:00.000Z",
        firstName: "Nouveau",
        lastName: "Nom",
        phone: "+212660000006",
        email: "unique-conflict@example.com",
      })
    );
  } finally {
    console.warn = originalWarn;
  }
  assert.equal(uniqueConflictReservation.clientId, "client-unique-phone");
  const conflictLog = warningLines.find((line) => line.includes("CLIENT_UNIQUE_CONFLICT"));
  assert.ok(conflictLog, "CLIENT_UNIQUE_CONFLICT doit être journalisé");
  assert.equal(conflictLog.includes("+212660000006"), false);
  assert.equal(conflictLog.includes("Nouveau"), false);
  createdReservationIds.add(uniqueConflictReservation.id);
  console.log("23505. PASS — conflit d'unicité réutilise le client et journalise sans PII");

  // e. DEMO_MODE : même règle, aucune écriture en base.
  const beforeDemo = await countWrites();
  process.env.DEMO_MODE = "true";
  const demoFirst = await createReservation(
    booking({
      vehicleId: "veh-test-2",
      startDate: "2030-01-11T10:00:00.000Z",
      endDate: "2030-01-12T10:00:00.000Z",
      firstName: "Zoé",
      lastName: "Partagé",
      phone: "+212660000007",
      email: "demo-matching@example.com",
    })
  );
  const demoSecond = await createReservation(
    booking({
      vehicleId: "veh-test-2",
      startDate: "2030-01-13T10:00:00.000Z",
      endDate: "2030-01-14T10:00:00.000Z",
      firstName: "zoe",
      lastName: "partage",
      phone: "+212660000007",
      email: "demo-matching-2@example.com",
    })
  );
  const afterDemo = await countWrites();
  assert.equal(demoSecond.clientId, demoFirst.clientId);
  assert.deepEqual(afterDemo, beforeDemo);
  console.log("e. PASS — DEMO_MODE applique la règle et n'écrit pas en base");
} finally {
  process.env.DEMO_MODE = "false";
  await db.query(`DROP INDEX IF EXISTS client_matching_test_phone_uq`);
  for (const id of createdReservationIds) {
    await db.query(`DELETE FROM "Notification" WHERE "reservationId" = $1`, [id]);
    await db.query(`DELETE FROM "AuditLog" WHERE "entityId" = $1`, [id]);
    await db.query(`DELETE FROM "Reservation" WHERE id = $1`, [id]);
  }
  if (createdClientIds.size > 0) {
    await db.query(`DELETE FROM "Client" WHERE id = ANY($1::text[])`, [[...createdClientIds]]);
  }
  await db.end();
}

console.log("client-matching: tous les cas sont passés");
