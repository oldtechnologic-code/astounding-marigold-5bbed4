#!/usr/bin/env node
'use strict';
/**
 * Test exhaustif : charge CHAQUE agent, CHAQUE skill et CHAQUE commande via la CLI
 * `.arena/scripts/ecc-arena.js` et vérifie que le contenu produit est non vide.
 *
 * Preuve d'opérationnalité réelle (et non d'une simple présence de fichiers).
 * Usage : node .arena/tests/load-all.js [--json]
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const CLI = path.join(ROOT, '.arena', 'scripts', 'ecc-arena.js');
const asJson = process.argv.includes('--json');

function list(cmd) {
  return JSON.parse(execFileSync(process.execPath, [CLI, cmd, '--json'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }));
}

function checkAll(kind, listCmd, loadCmd, minLength, getContent) {
  const items = list(listCmd);
  const failures = [];
  for (const item of items) {
    try {
      const out = JSON.parse(execFileSync(process.execPath, [CLI, loadCmd, item.name, 'check', '--json'], {
        encoding: 'utf8', maxBuffer: 16 * 1024 * 1024, timeout: 20000,
      }));
      const content = getContent(out);
      if (!content || content.length < minLength) failures.push({ name: item.name, reason: `contenu < ${minLength} caractères` });
    } catch (e) {
      failures.push({ name: item.name, reason: e.message.slice(0, 150) });
    }
  }
  return { kind, total: items.length, ok: items.length - failures.length, failures };
}

const results = [
  checkAll('agents', 'list-agents', 'agent', 200, o => o.prompt),
  checkAll('skills', 'list-skills', 'skill', 50, o => o.content),
  checkAll('commands', 'list-commands', 'command', 30, o => o.content),
];

const summary = {
  ok: results.every(r => r.failures.length === 0),
  results: results.map(r => ({ kind: r.kind, total: r.total, loaded: r.ok, failures: r.failures })),
};

if (asJson) {
  console.log(JSON.stringify(summary, null, 2));
} else {
  for (const r of results) {
    console.log(`${r.failures.length === 0 ? '✅' : '❌'} ${r.kind} : ${r.ok}/${r.total} chargés via la CLI Arena`);
    r.failures.forEach(f => console.log(`   ❌ ${f.name} — ${f.reason}`));
  }
  console.log(`\n${summary.ok ? '✅ Tous les composants se chargent réellement' : '❌ Des composants ne se chargent pas'}`);
}
process.exit(summary.ok ? 0 : 1);
