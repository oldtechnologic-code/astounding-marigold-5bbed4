#!/usr/bin/env node
/**
 * AUDIT — plus aucune couleur littérale dans le code source.
 *
 *   node scripts/audit-colors-hex.mjs
 *
 * Cherche `#hex`, `rgb(` et `rgba(` dans tout le code du site et sort en
 * erreur (code 1) s'il en reste. Trois familles de fichiers sont exclues,
 * chacune pour une raison technique — elles sont listées explicitement
 * ci-dessous et rappelées dans le README de migration :
 *
 *   1. E-MAILS HTML (src/lib/email.ts, api/public/quote-pro) : les clients
 *      mail (Outlook) ne résolvent pas `var()` → couleurs littérales
 *      obligatoires. Elles sont malgré tout en triplet HSL.
 *   2. OUTILS DE CONTRÔLE (scripts/check-contrast.mjs) : table de tokens
 *      servant au calcul WCAG, elle doit porter les valeurs exactes.
 *   3. TESTS E2E (scripts/test/**) : ils comparent `getComputedStyle`,
 *      que le navigateur rend TOUJOURS en rgb() — rgb() est donc la
 *      valeur attendue, pas une couleur codée en dur.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = process.cwd();
const EXCLUDED = [
  /^src\/lib\/email\.ts$/,
  /^src\/app\/api\/public\/quote-pro\/route\.ts$/,
  /^scripts\/check-contrast\.mjs$/,
  /^scripts\/audit-colors-hex\.mjs$/,
  /^scripts\/audit-design-tokens\.mjs$/,
  /^scripts\/test\//,
];
const PATTERN = /#[0-9a-fA-F]{3,8}\b|\brgba?\(/g;

const files = [];
function walk(dir) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      if (["node_modules", ".next", ".git"].includes(entry)) continue;
      walk(full);
    } else if (/\.(css|tsx?|mjs|jsx?)$/.test(entry)) files.push(full);
  }
}
walk(join(ROOT, "src"));
walk(join(ROOT, "scripts"));

let hits = 0;
const perFile = new Map();
for (const file of files) {
  const rel = relative(ROOT, file);
  if (EXCLUDED.some((re) => re.test(rel))) continue;
  const lines = readFileSync(file, "utf8").split("\n");
  lines.forEach((line, i) => {
    const m = line.match(PATTERN);
    if (!m) return;
    hits += m.length;
    perFile.set(rel, (perFile.get(rel) || 0) + m.length);
    console.log(`${rel}:${i + 1}  ${m.join(" ")}`);
  });
}

console.log("");
if (hits === 0) {
  console.log("OK — aucune couleur littérale hors des trois familles exclues.");
  console.log("Exclus (justifié dans l'en-tête du script) : e-mails HTML, check-contrast, tests e2e.");
} else {
  console.log(`${hits} couleur(s) littérale(s) dans ${perFile.size} fichier(s) :`);
  for (const [f, n] of [...perFile].sort((a, b) => b[1] - a[1])) console.log(`  ${String(n).padStart(3)}  ${f}`);
  process.exitCode = 1;
}
