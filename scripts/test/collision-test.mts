import assert from "node:assert/strict";
import { resolveFleetSlugs } from "../../src/lib/repo";

const collidingVehicles = [
  { id: "aaa-123456", brand: "Peugeot", model: "208" },
  { id: "bbb-123456", brand: "Peugeot", model: "208" },
  { id: "ccc-999999", brand: "Peugeot", model: "208" },
];

const loggedCriticals: string[] = [];
const origErr = console.error;
console.error = (...args: any[]) => {
  loggedCriticals.push(args.map(String).join(" "));
  origErr(...args);
};

console.log("Test de détection de collision de slug :");
const slugMap = resolveFleetSlugs(collidingVehicles);

console.log("Slugs résolus :", Object.fromEntries(slugMap.entries()));

assert.equal(slugMap.get("aaa-123456"), "peugeot-208-aaa-123456");
assert.equal(slugMap.get("bbb-123456"), "peugeot-208-bbb-123456");
assert.equal(slugMap.get("ccc-999999"), "peugeot-208-999999");

const collisionLogs = loggedCriticals.filter((l) => l.includes("VEHICLE_SLUG_COLLISION"));
assert.equal(collisionLogs.length, 2, "Doit avoir 2 logs VEHICLE_SLUG_COLLISION");
assert.ok(collisionLogs[0].includes("critical"));
console.log("✓ Détection de collision PASS : VEHICLE_SLUG_COLLISION loggé et suffixe complet utilisé.");
