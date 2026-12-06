#!/usr/bin/env node
/**
 * Garde-fou de typage pour la CI.
 *
 * Le dépôt a 26 erreurs TypeScript préexistantes, toutes causées par
 * l'absence de génération Prisma (`prisma generate` impossible hors ligne :
 * les binaires ne sont pas téléchargeables). Elles sont donc tolérées, mais
 * jamais une erreur de plus : ce script échoue dès qu'une erreur apparaît
 * dans un fichier hors liste, ou qu'un fichier de la liste en gagne une.
 *
 * Usage : node scripts/ci-types.mjs
 */
import { execFileSync } from "node:child_process";

/** Erreurs tolérées, par fichier (dette Prisma connue). */
const BASELINE = new Map([
  ["src/app/api/vehicles/[id]/route.ts", 6],
  ["src/app/api/vehicles/route.ts", 4],
  ["src/app/api/categories/[id]/route.ts", 4],
  ["src/app/api/reservations/route.ts", 3],
  ["src/app/api/reservations/[id]/route.ts", 2],
  ["src/app/api/categories/route.ts", 2],
  ["scripts/seed.ts", 2],
  ["tests/second-driver-api.test.ts", 1],
  ["src/app/api/invoices/from-reservation/route.ts", 1],
  ["src/app/api/calendar/availability/route.ts", 1],
]);

let output = "";
try {
  output = execFileSync("npx", ["tsc", "--noEmit"], { encoding: "utf8" });
} catch (error) {
  output = `${error.stdout ?? ""}${error.stderr ?? ""}`;
}

const errors = output
  .split("\n")
  .filter((line) => /error TS\d+/.test(line) && /^[^\s].*\(\d+,\d+\): error TS/.test(line));

const counts = new Map();
for (const line of errors) {
  const file = line.slice(0, line.indexOf("("));
  counts.set(file, (counts.get(file) ?? 0) + 1);
}

const unexpected = [...counts].filter(([file]) => !BASELINE.has(file));
const regressions = [...counts].filter(([file, n]) => BASELINE.has(file) && n > BASELINE.get(file));
const total = errors.length;
const budget = [...BASELINE.values()].reduce((sum, n) => sum + n, 0);

if (total === 0) {
  console.log("TypeScript : aucune erreur.");
  process.exit(0);
}

if (unexpected.length === 0 && regressions.length === 0) {
  console.log(`TypeScript : ${total} erreurs, toutes dans la dette Prisma connue (budget ${budget}).`);
  process.exit(0);
}

console.error("TypeScript : nouvelles erreurs détectées.\n");
for (const [file, n] of unexpected) console.error(`  + ${file} : ${n} erreur(s) hors baseline`);
for (const [file, n] of regressions) console.error(`  + ${file} : ${n} erreur(s) (budget ${BASELINE.get(file)})`);
console.error(`\nTotal : ${total} erreurs (budget ${budget}).`);
process.exit(1);
