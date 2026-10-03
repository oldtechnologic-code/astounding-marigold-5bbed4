// Outil de test (cas e) : compte les lignes des tables écrites par le tunnel
// de réservation. Usage : node scripts/test/pg-count.mjs "avant"|"après"
import { Pool } from "pg";

const label = process.argv[2] ?? "?";
const db = new Pool({ host: "127.0.0.1", port: 54329, user: "demo", database: "ahmedredcars", max: 1 });
const { rows } = await db.query(`
  SELECT
    (SELECT COUNT(*) FROM "Reservation")                                          AS reservations,
    (SELECT COUNT(*) FROM "Reservation" WHERE reference LIKE 'DEMO-RES-%')       AS reservations_demo,
    (SELECT COUNT(*) FROM "Client")                                               AS clients,
    (SELECT COUNT(*) FROM "Notification")                                         AS notifications,
    (SELECT COUNT(*) FROM "AuditLog")                                             AS audit_logs
`);
console.log(`[${label}] Reservation=${rows[0].reservations} (DEMO-RES-*: ${rows[0].reservations_demo}) | Client=${rows[0].clients} | Notification=${rows[0].notifications} | AuditLog=${rows[0].audit_logs}`);
await db.end();
