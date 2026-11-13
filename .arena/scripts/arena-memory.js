#!/usr/bin/env node
'use strict';
/**
 * arena-memory — mémoire persistante Arena (au-dessus du vault ECC).
 *
 *   index | reindex         reconstruit l'index de recherche
 *   search <requête> [--limit n] [--kind k] [--scope s]
 *   validate --title "..." --body "..."      valide SANS écrire (doublon/conflit/secret)
 *   save --title "..." --body "..." [--kind k] [--tags a,b] [--force]
 *   add-error --title "..." --body "..."      journalise une erreur/correction
 *   errors [--limit n]
 *   session-start <label>
 *   session-event <id> --type t --detail d
 *   session-end <id> [--summary "..."]
 *   session-last
 *   doctor
 */
const memory = require('../lib/memory');

const argv = process.argv.slice(2);
const cmd = argv[0];

function flags(args) {
  const out = { _: [] };
  for (let i = 0; i < args.length; i += 1) {
    const a = args[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const next = args[i + 1];
      if (next !== undefined && !next.startsWith('--')) { out[key] = next; i += 1; }
      else out[key] = true;
    } else out._.push(a);
  }
  return out;
}

function usage() {
  console.log(`arena-memory — mémoire persistante Arena

  node .arena/scripts/arena-memory.js reindex
  node .arena/scripts/arena-memory.js search "<requête>" [--limit 5] [--kind decision] [--scope user]
  node .arena/scripts/arena-memory.js validate --title "..." --body "..."
  node .arena/scripts/arena-memory.js save --title "..." --body "..." [--kind decision] [--tags a,b] [--force]
  node .arena/scripts/arena-memory.js add-error --title "..." --body "..." [--fix "..."]
  node .arena/scripts/arena-memory.js errors [--limit 20]
  node .arena/scripts/arena-memory.js session-start "<label>"
  node .arena/scripts/arena-memory.js session-event <id> --type <type> --detail "..."
  node .arena/scripts/arena-memory.js session-end <id> [--summary "..."]
  node .arena/scripts/arena-memory.js session-last
  node .arena/scripts/arena-memory.js doctor`);
}

if (!cmd) { usage(); process.exit(0); }

if (cmd === 'index' || cmd === 'reindex') {
  const idx = memory.buildIndex();
  console.log(`Index reconstruit : ${idx.count} mémoire(s), ${Object.keys(idx.df).length} termes, ${idx.builtAt}`);
  process.exit(0);
}

if (cmd === 'search') {
  const f = flags(argv.slice(1));
  const q = f._.join(' ');
  const scopes = f.scope ? [String(f.scope)] : ['project', 'team'];
  const res = memory.search(q, { limit: Number(f.limit) || 5, kind: f.kind, scopes });
  if (f.json) { console.log(JSON.stringify(res, null, 2)); process.exit(0); }
  console.log(`${res.results.length} résultat(s) sur ${res.indexCount} mémoire(s) [${scopes.join(', ')}]`);
  for (const r of res.results) {
    console.log(`\n▸ ${r.title}  [${r.kind}/${r.scope}] score ${r.score}`);
    console.log(`  ${r.why}`);
    console.log(`  ${r.excerpt}`);
  }
  process.exit(0);
}

if (cmd === 'validate') {
  const f = flags(argv.slice(1));
  const v = memory.validateKnowledge({
    title: f.title || '', body: f.body || '', kind: f.kind || 'note',
    scope: f.scope || 'project', tags: f.tags ? String(f.tags).split(',') : [],
  });
  console.log(JSON.stringify(v, null, 2));
  process.exit(v.verdict === 'accept' ? 0 : v.verdict === 'reject' ? 2 : 1);
}

if (cmd === 'save') {
  const f = flags(argv.slice(1));
  const res = memory.saveKnowledge({
    title: f.title || '', body: f.body || '', kind: f.kind || 'note',
    scope: f.scope || 'project',
    tags: f.tags ? String(f.tags).split(',').map(t => t.trim()).filter(Boolean) : [],
  }, { force: Boolean(f.force) });
  console.log(JSON.stringify(res, null, 2));
  process.exit(res.saved ? 0 : 1);
}

if (cmd === 'add-error') {
  const f = flags(argv.slice(1));
  const entry = memory.recordError({
    title: f.title || '', body: f.body || '', fix: f.fix || null, source: f.source || 'manual',
  });
  console.log(JSON.stringify(entry, null, 2));
  process.exit(0);
}

if (cmd === 'errors') {
  const f = flags(argv.slice(1));
  console.log(JSON.stringify(memory.listErrors(Number(f.limit) || 20), null, 2));
  process.exit(0);
}

if (cmd === 'session-start') {
  const label = argv.slice(1).join(' ') || '';
  const s = memory.startSession(label);
  console.log(JSON.stringify(s, null, 2));
  process.exit(0);
}

if (cmd === 'session-event') {
  const f = flags(argv.slice(1));
  const id = f._[0];
  const s = memory.appendEvent(id, { type: f.type || 'note', detail: f.detail || '' });
  console.log(`événement ajouté (${s.events.length} au total)`);
  process.exit(0);
}

if (cmd === 'session-end') {
  const f = flags(argv.slice(1));
  const s = memory.endSession(f._[0], f.summary || '');
  console.log(JSON.stringify({ id: s.id, startedAt: s.startedAt, endedAt: s.endedAt, events: s.events.length }, null, 2));
  process.exit(0);
}

if (cmd === 'session-last') {
  const s = memory.latestSession();
  console.log(JSON.stringify(s, null, 2));
  process.exit(s ? 0 : 1);
}

if (cmd === 'doctor') {
  const d = memory.doctor();
  console.log(JSON.stringify(d, null, 2));
  process.exit(d.ok ? 0 : 1);
}

usage();
process.exit(1);
