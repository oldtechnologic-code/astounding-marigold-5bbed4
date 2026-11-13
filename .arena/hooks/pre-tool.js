#!/usr/bin/env node
'use strict';
/**
 * Simulateur Arena:pre-tool — équivalent MANUEL de PreToolUse (Claude Code).
 *
 * Arena n'émet pas d'événements d'outils : ce script ne s'exécute PAS
 * automatiquement. L'agent Arena (ou l'utilisateur) l'invoque avant une
 * action bash/write/edit pour appliquer la discipline des hooks ECC.
 *
 * Usage:
 *   node .arena/hooks/pre-tool.js --tool Bash --cmd "npm run build"
 *   node .arena/hooks/pre-tool.js --tool Write --file src/foo.ts
 *   node .arena/hooks/pre-tool.js --tool Stop   (gate qualité avant fin)
 *
 * Code de sortie : 0 = allow, 2 = block (commande dangereuse / gate échoué).
 */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const secretPatterns = require(path.join(ROOT, '.arena', 'lib', 'secret-patterns.js'));
const HOOKS_DIR = path.join(ROOT, '.claude', 'scripts', 'hooks');

const args = process.argv.slice(2);
function opt(name) {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : '';
}
const tool = opt('--tool') || 'Bash';
const cmd = opt('--cmd') || '';
const file = opt('--file') || '';

console.log(`[arena:pre-tool] tool=${tool}${cmd ? ` cmd="${cmd}"` : ''}${file ? ` file="${file}"` : ''}`);
console.log(`[arena:pre-tool] MANUEL — aucun événement automatique dans Arena (voir hooks/README.md)`);

let blocked = false;

// --- Discipline de base (intent des hooks ECC, appliquée en clair) ---
const DANGEROUS = [
  { re: /\brm\s+(-[a-z]*r[a-z]*f|-[a-z]*f[a-z]*r)/i, label: 'rm récursif forcé' },
  { re: /--no-verify/i, label: 'bypass vérification git' },
  { re: /\b(curl|wget)\b.*\|\s*(sh|bash)\b/i, label: 'pipe curl|sh (fetch-and-execute)' },
  { re: /\bDROP\s+TABLE\b/i, label: 'DROP TABLE' },
  { re: /\bTRUNCATE\s+TABLE\b/i, label: 'TRUNCATE TABLE' },
  { re: /:\(\)\s*\{\s*:\|\s*:\|\s*:\s*\}/, label: 'fork bomb' },
];
if (tool === 'Bash' && cmd) {
  for (const d of DANGEROUS) {
    if (d.re.test(cmd)) {
      console.log(`⛔ BLOCK: ${d.label} détecté. Commande refusée par la discipline pre-tool.`);
      console.log(`   Justification requise + sauvegarde préalable. Voir .arena/ARENA.md §7.`);
      blocked = true;
    }
  }
  // Détection de secrets — SOURCE UNIQUE : .arena/lib/secret-patterns.js
  // (corrige S4 : un seul seuil partagé avec git-check.js ; étend S3 aux URL à identifiants)
  const secret = secretPatterns.scan(cmd, { scope: 'command' });
  if (secret.blocked) {
    console.log(secretPatterns.blockMessage(secret.hits));
    blocked = true;
  }

  // S1 / S2 : SIGNALÉS, NON TRAITÉS (décision de périmètre 2026-11-13).
  // On informe sans bloquer — prétendre les couvrir serait mensonger.
  const obf = secretPatterns.detectObfuscation(cmd);
  if (obf.length > 0) {
    console.log(`⚠️  INFO (non bloquant) : primitive(s) de reconstruction détectée(s) — ${obf.map(o => o.label).join(', ')}.`);
    console.log(`   Un secret construit à l'exécution n'est PAS détectable par ce garde-fou.`);
  }
  const sens = secretPatterns.detectSensitivePaths(cmd);
  if (sens.length > 0) {
    console.log(`⚠️  INFO (non bloquant) : chemin sensible référencé (${sens.join(', ')}) — l'exfiltration n'est pas couverte.`);
  }
}
if ((tool === 'Write' || tool === 'Edit') && file) {
  if (/\.env(\.|$)|.*\.pem$|.*\.key$|credentials/i.test(file)) {
    console.log(`⚠️  WARN: fichier sensible (${file}). Lecture/écriture uniquement si strictement nécessaire.`);
  }
  if (/\.md$/i.test(file) && !file.includes('.arena/') && !file.includes('.claude/')) {
    console.log(`⚠️  WARN (doc-file-warning): création de documentation — justifier la nécessité.`);
  }
}

// --- Appel des vrais scripts ECC quand ils existent (best-effort) ---
function runEccHook(scriptName, payload) {
  const script = path.join(HOOKS_DIR, scriptName);
  if (!fs.existsSync(script)) return;
  const r = spawnSync(process.execPath, [script], {
    input: JSON.stringify(payload),
    encoding: 'utf8',
    timeout: 10000,
    cwd: ROOT,
  });
  const out = (r.stdout || '').trim();
  if (out) console.log(`[ecc:${scriptName}] ${out.slice(0, 500)}`);
  if (r.status === 2) {
    console.log(`⛔ BLOCK par ${scriptName}`);
    blocked = true;
  }
}
if (tool === 'Bash' && cmd) runEccHook('pre-bash-dispatcher.js', { tool_name: 'Bash', tool_input: { command: cmd } });
if (tool === 'Stop') runEccHook('quality-gate.js', {});

console.log(blocked ? '[arena:pre-tool] VERDICT: BLOCK' : '[arena:pre-tool] VERDICT: ALLOW');
process.exit(blocked ? 2 : 0);
