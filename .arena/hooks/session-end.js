#!/usr/bin/env node
'use strict';
/**
 * Simulateur Arena:session-end — équivalent MANUEL de SessionEnd (Claude Code).
 *
 * Persiste le résumé de session dans le memory vault ECC.
 * Usage :
 *   node .arena/hooks/session-end.js --title "Résumé" --body "Décisions et leçons..."
 *   (sans args : affiche les instructions + état git)
 */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const args = process.argv.slice(2);
function opt(name) {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : '';
}
const title = opt('--title');
const body = opt('--body');

console.log('[arena:session-end] MANUEL — fin de session Arena');

const git = spawnSync('git', ['status', '--short', '--branch'], { cwd: ROOT, encoding: 'utf8' });
console.log('');
console.log('--- État git final ---');
console.log((git.stdout || '').trim() || '(arbre propre)');

const eccMemory = path.join(ROOT, '.arena', 'scripts', 'memory-cli.js');
if (!fs.existsSync(eccMemory)) {
  console.log('');
  console.log('(memory.js ECC introuvable — résumé non persisté)');
  process.exit(0);
}

if (!title || !body) {
  console.log('');
  console.log('Pour persister le résumé :');
  console.log('  node .arena/hooks/session-end.js --title "Résumé de session" --body "Décisions, leçons, état..."');
  console.log('Kind utilisé : context. Voir .arena/memory/README.md.');
  process.exit(0);
}

const r = spawnSync(process.execPath, [eccMemory, 'save', '--title', title, '--kind', 'context', '--tag', 'session', '--stdin'], {
  input: body,
  cwd: ROOT,
  encoding: 'utf8',
  timeout: 15000,
});
console.log('');
if (r.status === 0) {
  console.log('✅ Résumé persisté dans le memory vault.');
  if (r.stdout) console.log(r.stdout.trim().slice(0, 500));
} else {
  console.log('❌ Échec de persistance :');
  console.log(((r.stderr || '') + (r.stdout || '')).trim().slice(0, 1000));
  process.exit(1);
}
