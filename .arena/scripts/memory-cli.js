#!/usr/bin/env node
'use strict';
/**
 * memory-cli — CLI autonome du Memory Vault ECC, SANS dépendance à /tmp/ECC.
 *
 * Réplique l'interface de `scripts/memory.js` d'ECC en s'appuyant uniquement sur
 * la bibliothèque installée `.claude/scripts/lib/memory-vault.js` (présente dans
 * le dépôt). C'est ce qui rend la mémoire persistante au-delà du redémarrage de
 * l'environnement : /tmp disparaît, pas le dépôt.
 *
 * Usage (compatible ECC) :
 *   node .arena/scripts/memory-cli.js init [--scope project|team|user] [--json]
 *   node .arena/scripts/memory-cli.js save --title T (--stdin | --body B) [--kind K] [--tag X]... [--scope S]
 *   node .arena/scripts/memory-cli.js search [query] [--scope S] [--kind K] [--limit N] [--json]
 *   node .arena/scripts/memory-cli.js read <id> [--scope S] [--json]
 *   node .arena/scripts/memory-cli.js doctor [--json]
 *   node .arena/scripts/memory-cli.js handoff --from X --target Y --title T (--stdin | --body B)
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const LIB = path.join(ROOT, '.claude', 'scripts', 'lib', 'memory-vault.js');

if (!fs.existsSync(LIB)) {
  console.error(`Bibliothèque mémoire introuvable : ${path.relative(ROOT, LIB)}`);
  console.error('Réinstaller ECC (.claude/scripts/lib/memory-vault.js).');
  process.exit(1);
}
const V = require(LIB);

const argv = process.argv.slice(2);
const cmd = argv[0];

function flags(args) {
  const out = { _: [], tag: [] };
  for (let i = 0; i < args.length; i += 1) {
    const a = args[i];
    if (a === '--stdin' || a === '--json') { out[a.slice(2)] = true; continue; }
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const next = args[i + 1];
      if (next !== undefined && !next.startsWith('--')) {
        if (key === 'tag') out.tag.push(next); else out[key] = next;
        i += 1;
      } else { out[key] = true; }
    } else out._.push(a);
  }
  return out;
}

function body(f) {
  if (f.stdin) return fs.readFileSync(0, 'utf8');
  return f.body || f._.join(' ') || '';
}

function usage() {
  console.log(`memory-cli — Memory Vault ECC autonome (sans /tmp)

  node .arena/scripts/memory-cli.js init [--scope project|team|user]
  node .arena/scripts/memory-cli.js save --title "..." (--stdin | --body "...") [--kind note] [--tag x]
  node .arena/scripts/memory-cli.js search "requête" [--limit 10] [--kind decision] [--json]
  node .arena/scripts/memory-cli.js read <id>
  node .arena/scripts/memory-cli.js doctor [--json]`);
}

if (!cmd) { usage(); process.exit(0); }

try {
  if (cmd === 'init') {
    const f = flags(argv.slice(1));
    const scopes = f.scope ? [String(f.scope)] : ['project', 'team'];
    const roots = V.initializeVault({ cwd: ROOT, scopes });
    if (f.json) console.log(JSON.stringify(roots, null, 2));
    else {
      console.log(`Vault initialisé : ${scopes.join(', ')}`);
      for (const [k, v] of Object.entries(roots || {})) console.log(`- ${k}: ${v}`);
    }
    process.exit(0);
  }

  if (cmd === 'save') {
    const f = flags(argv.slice(1));
    if (!f.title) { console.error('--title requis'); process.exit(1); }
    const res = V.saveMemory({
      title: String(f.title),
      body: body(f),
      kind: f.kind || 'note',
      scope: f.scope || 'project',
      tags: f.tag.map(t => String(t).toLowerCase()),
      sourceHarness: f['source-harness'] || 'arena',
    }, { cwd: ROOT });
    console.log(`Saved ${res.memory.trust} ${res.memory.kind}: ${res.memory.title}`);
    console.log(`ID: ${res.memory.id}`);
    console.log(`Path: ${res.memory.scope}:${path.relative(path.join(V.resolveVaultRoots({ cwd: ROOT })[res.memory.scope]), res.path)}`);
    process.exit(0);
  }

  if (cmd === 'search') {
    const f = flags(argv.slice(1));
    const query = f._.join(' ');
    const scopes = f.scope ? [String(f.scope)] : ['project', 'team'];
    const res = V.searchMemories(query, {
      cwd: ROOT, scopes,
      limit: Number(f.limit) || 20,
      kinds: f.kind ? [String(f.kind)] : undefined,
    });
    if (f.json) { console.log(JSON.stringify(res, null, 2)); process.exit(0); }
    console.log(`${res.results.length} résultat(s)`);
    for (const r of res.results) {
      console.log(`\n▸ ${r.memory.title} [${r.memory.kind}/${r.memory.scope}] score ${r.score}\n  ${r.excerpt}`);
    }
    process.exit(0);
  }

  if (cmd === 'read') {
    const f = flags(argv.slice(1));
    const id = f._[0];
    if (!id) { console.error('identifiant requis'); process.exit(1); }
    const res = V.readMemoryById(id, { cwd: ROOT, scopes: f.scope ? [String(f.scope)] : ['project', 'team', 'user'] });
    if (f.json) { console.log(JSON.stringify(res, null, 2)); process.exit(0); }
    const m = res.memory || res;
    console.log(`${m.title} [${m.kind}/${m.scope}] — ${m.id}`);
    console.log(`trust=${m.trust} status=${m.status} créé=${m.createdAt}`);
    console.log('');
    console.log(m.body || '(corps vide)');
    process.exit(0);
  }

  if (cmd === 'handoff') {
    const f = flags(argv.slice(1));
    const res = V.saveMemory({
      title: String(f.title || 'handoff'),
      body: body(f),
      kind: 'handoff',
      scope: f.scope || 'project',
      tags: ['handoff'],
      sourceHarness: f.from || 'arena',
      targetHarnesses: f.target ? [String(f.target)] : ['all'],
    }, { cwd: ROOT });
    console.log(`Saved ${res.memory.trust} handoff: ${res.memory.title}`);
    console.log(`ID: ${res.memory.id}`);
    process.exit(0);
  }

  if (cmd === 'doctor') {
    const f = flags(argv.slice(1));
    const res = V.doctorMemoryVault({ cwd: ROOT, scopes: f.scope ? [String(f.scope)] : undefined });
    if (f.json) { console.log(JSON.stringify(res, null, 2)); process.exit(res.ok ? 0 : 1); }
    console.log(`ECC memory doctor: ${res.ok ? 'PASS' : 'FAIL'}`);
    console.log(`Memories: ${res.memoryCount}`);
    console.log(`Invalid files: ${res.invalidFileCount}`);
    console.log(`Duplicate IDs: ${res.duplicateIdCount}`);
    console.log(`Broken links: ${res.brokenLinkCount}`);
    process.exit(res.ok ? 0 : 1);
  }
} catch (e) {
  console.error(`❌ ${e.message}`);
  process.exit(1);
}

usage();
process.exit(1);
