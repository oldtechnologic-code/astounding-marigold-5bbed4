#!/usr/bin/env node
'use strict';
/**
 * Maintenance du vault mémoire : détecte et signale les doublons.
 * PAR DÉFAUT : dry-run (aucune suppression). `--apply` archive les doublons
 * (déplacement vers .arena/data/memory-archive/, jamais de suppression).
 */
const fs = require('fs');
const path = require('path');
const { PROJECT_ROOT, readJson, writeJson, nowIso, rel } = require('../lib/core');
const M = require('../lib/memory');

const apply = process.argv.includes('--apply');
const archiveDir = path.join(PROJECT_ROOT, '.arena', 'data', 'memory-archive');

const all = M.readAll(['project', 'team']).map(m => ({ ...m, body: M.readBody(m) }));
const byKey = {};
for (const m of all) {
  const key = `${m.title}::${m.body.trim()}`;
  (byKey[key] = byKey[key] || []).push(m);
}
const dupes = Object.entries(byKey).filter(([, list]) => list.length > 1);
console.log(`${all.length} mémoire(s), ${dupes.length} groupe(s) de doublons exacts.`);

let archived = 0;
for (const [, list] of dupes) {
  const keep = list[0];
  const drop = list.slice(1);
  console.log(`\n▸ « ${keep.title} » — conserve ${keep.id}, doublons: ${drop.map(d => d.id).join(', ')}`);
  if (!apply) continue;
  fs.mkdirSync(archiveDir, { recursive: true });
  for (const d of drop) {
    const roots = M.vaultRoots();
    const src = path.join(roots[d.scope], `${d.kind}s`, `${d.id}.md`);
    if (!fs.existsSync(src)) { console.log(`   ⚠ introuvable: ${src}`); continue; }
    const dest = path.join(archiveDir, `${d.id}.md`);
    fs.renameSync(src, dest);
    archived += 1;
    console.log(`   → archivé ${rel(dest)}`);
  }
}
if (apply) {
  const log = readJson(path.join(PROJECT_ROOT, '.arena', 'data', 'maintenance-log.json'), { runs: [] });
  log.runs.push({ at: nowIso(), archived, groups: dupes.length });
  writeJson(path.join(PROJECT_ROOT, '.arena', 'data', 'maintenance-log.json'), log);
  M.buildIndex();
  console.log(`\n${archived} fichier(s) archivé(s) (aucune suppression). Index reconstruit.`);
} else {
  console.log('\nDry-run : rien n’a été modifié. Relancer avec --apply pour archiver.');
}
