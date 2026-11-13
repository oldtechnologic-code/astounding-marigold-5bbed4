#!/usr/bin/env node
'use strict';
/**
 * Simulateur Arena:session-start — équivalent MANUEL de SessionStart (Claude Code).
 *
 * Charge le contexte borné et détecte l'état du projet. À invoquer en début
 * de session Arena (ou l'agent lit directement .arena/ARENA.md).
 */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..');

console.log('[arena:session-start] MANUEL — début de session Arena');
console.log('');

// 1. Contexte borné
const arenaMd = path.join(ROOT, '.arena', 'ARENA.md');
if (fs.existsSync(arenaMd)) {
  const text = fs.readFileSync(arenaMd, 'utf8');
  console.log(`✅ .arena/ARENA.md présent (${text.length} caractères). Lire §3-§7 avant d'agir.`);
} else {
  console.log('❌ .arena/ARENA.md introuvable.');
}

// 2. État git
const git = spawnSync('git', ['status', '--short', '--branch'], { cwd: ROOT, encoding: 'utf8' });
console.log('');
console.log('--- État git ---');
console.log((git.stdout || '(git indisponible)').trim() || '(arbre propre)');

// 3. Mémoire : recherche des sujets récents
const eccMemory = path.join(ROOT, '.arena', 'scripts', 'memory-cli.js');
if (fs.existsSync(eccMemory)) {
  const r = spawnSync(process.execPath, [eccMemory, 'search', '', '--limit', '5', '--json'], {
    cwd: ROOT, encoding: 'utf8', timeout: 15000,
  });
  console.log('');
  console.log('--- Mémoire (5 dernières) ---');
  if (r.status === 0 && r.stdout) {
    try {
      const data = JSON.parse(r.stdout);
      // Schéma ECC : { schemaVersion, query, results: [ { memory: {...}, score, excerpt } ] }
      const raw = Array.isArray(data) ? data : (data.results || data.memories || []);
      const items = raw.map(e => (e && e.memory) ? e.memory : e);
      if (items.length === 0) console.log('(vault vide ou non initialisé — voir .arena/memory/README.md)');
      else items.slice(0, 5).forEach(m => console.log(`- ${m.id || '?'} [${m.kind || '?'}] : ${m.title || '(sans titre)'}`));
    } catch {
      console.log('(sortie mémoire non JSON — vault probablement non initialisé)');
    }
  } else {
    console.log('(vault non initialisé — lancer : node .arena/scripts/memory-cli.js init --scope project)');
  }
} else {
  console.log('');
  console.log('(memory.js ECC introuvable — réinstaller ECC)');
}

console.log('');
console.log('[arena:session-start] Contexte chargé. Consulter .arena/ARENA.md §7 (discipline permanente).');
