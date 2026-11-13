'use strict';
/**
 * Couche mémoire Arena — s'appuie sur le Memory Vault ECC installé
 * (.claude/scripts/lib/memory-vault.js → .ecc/memory/{project,team,user}).
 *
 * Ce module AJOUTE ce que le vault ECC ne fournit pas :
 *  - recherche hybride (BM25-like + recouvrement de tokens) avec explication du score
 *  - détection de contradictions entre mémoires (heuristique assumée, pas sémantique)
 *  - validation avant intégration (doublon exact / quasi-doublon / conflit / secret)
 *  - index inversé persisté (.arena/data/memory-index.json) pour recherche rapide
 *  - journal d'erreurs et corrections (.arena/data/errors.jsonl)
 *  - sessions (.arena/data/sessions/<id>.json)
 *
 * Le vault ECC reste la source de vérité des mémoires : on n'écrit QUE par
 * saveMemory() d'ECC (create-only, rejet de secrets, permissions 0700).
 */
const fs = require('fs');
const path = require('path');
const os = require('os');
const { PROJECT_ROOT, tokenize, uniq, readJson, writeJson, nowIso, sha256 } = require('./core');

const VAULT = require(path.join(PROJECT_ROOT, '.claude', 'scripts', 'lib', 'memory-vault.js'));

const DATA = path.join(PROJECT_ROOT, '.arena', 'data');
const INDEX_FILE = path.join(DATA, 'memory-index.json');
const ERRORS_FILE = path.join(DATA, 'errors.jsonl');
const SESSIONS_DIR = path.join(DATA, 'sessions');

const SCOPES = ['project', 'team', 'user'];

function vaultRoots() {
  return VAULT.resolveVaultRoots({ cwd: PROJECT_ROOT });
}

function readAll(scopes = ['project', 'team']) {
  const loaded = VAULT.readMemoryFiles({ scopes });
  // readMemoryFiles renvoie { entries: [{ memory, path }], invalidFiles, ... }
  const list = Array.isArray(loaded) ? loaded : (loaded.entries || loaded.memories || loaded.results || []);
  return list.map(entry => (entry && entry.memory) ? entry.memory : entry).filter(Boolean);
}

/** Récupère le corps complet (le lecteur ECC ne renvoie que les métadonnées). */
function readBody(memory) {
  const roots = vaultRoots();
  const root = roots[memory.scope];
  const file = path.join(root, `${memory.kind}s`, `${memory.id}.md`);
  try {
    const text = fs.readFileSync(file, 'utf8');
    const m = /^---\r?\n[\s\S]*?\r?\n---\r?\n?([\s\S]*)$/.exec(text);
    return (m ? m[1] : text).trim();
  } catch {
    return '';
  }
}

function withBody(memories) {
  return memories.map(m => ({ ...m, body: readBody(m) }));
}

// ---------------------------------------------------------------- index

function buildIndex(scopes = ['project', 'team']) {
  const memories = withBody(readAll(scopes));
  const docs = {};
  const df = {};
  for (const mem of memories) {
    const tokens = tokenize(`${mem.title} ${mem.body} ${(mem.tags || []).join(' ')} ${mem.kind}`);
    const counts = {};
    for (const t of tokens) counts[t] = (counts[t] || 0) + 1;
    docs[mem.id] = {
      id: mem.id, title: mem.title, kind: mem.kind, scope: mem.scope,
      trust: mem.trust, status: mem.status, tags: mem.tags || [],
      links: mem.links || [], createdAt: mem.createdAt, tokens: counts,
      length: tokens.length, body: mem.body,
    };
    for (const t of Object.keys(counts)) df[t] = (df[t] || 0) + 1;
  }
  const index = {
    builtAt: nowIso(),
    scopes,
    count: memories.length,
    avgLength: memories.length ? memories.reduce((a, m) => a + docs[m.id].length, 0) / memories.length : 0,
    df, docs,
  };
  writeJson(INDEX_FILE, index);
  return index;
}

function loadIndex() {
  const idx = readJson(INDEX_FILE, null);
  if (idx && idx.count !== undefined) return idx;
  return buildIndex();
}

// ---------------------------------------------------------------- search

/**
 * Recherche hybride : BM25 normalisé (poids fort) + recouvrement de tokens du titre
 * + bonus kind/tag. Retourne le score et son explication (transparence).
 */
function search(query, options = {}) {
  const scopes = options.scopes || options.scope || ['project', 'team'];
  // On interroge toujours l'index reconstruit si le scope demandé diffère.
  const index = Array.isArray(scopes) && scopes.join(',') === 'project,team'
    ? loadIndex() : buildIndex(scopes);
  const qTokens = uniq(tokenize(query));
  const limit = Math.max(1, Math.min(Number(options.limit) || 10, 50));
  const kindFilter = options.kind ? String(options.kind) : null;

  if (qTokens.length === 0) {
    // pas de requête → les plus récentes
    const recent = Object.values(index.docs)
      .filter(d => !kindFilter || d.kind === kindFilter)
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
      .slice(0, limit)
      .map(d => ({ id: d.id, title: d.title, kind: d.kind, score: 0, why: 'récence (requête vide)' }));
    return { query, results: recent, indexCount: index.count, scopes };
  }

  const N = Math.max(index.count, 1);
  const avgdl = index.avgLength || 1;
  const k1 = 1.2;
  const b = 0.75;
  const results = [];
  for (const d of Object.values(index.docs)) {
    if (kindFilter && d.kind !== kindFilter) continue;
    let bm25 = 0;
    const matched = [];
    for (const t of qTokens) {
      const f = d.tokens[t];
      if (!f) continue;
      const df = index.df[t] || 1;
      const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));
      bm25 += idf * ((f * (k1 + 1)) / (f + k1 * (1 - b + b * (d.length / avgdl))));
      matched.push(t);
    }
    const titleTokens = uniq(tokenize(d.title));
    const titleOverlap = qTokens.filter(t => titleTokens.includes(t)).length / qTokens.length;
    const tagOverlap = qTokens.filter(t => (d.tags || []).includes(t)).length / qTokens.length;
    const kindBonus = qTokens.includes(d.kind) ? 0.15 : 0;
    const raw = bm25 + titleOverlap * 2 + tagOverlap * 1 + kindBonus;
    if (raw <= 0) continue;
    results.push({
      id: d.id, title: d.title, kind: d.kind, scope: d.scope, tags: d.tags,
      trust: d.trust, createdAt: d.createdAt,
      score: Number(raw.toFixed(3)),
      why: `bm25=${bm25.toFixed(2)} titre=${(titleOverlap * 2).toFixed(2)} tags=${tagOverlap.toFixed(2)} tokens=${matched.join('/')}`,
      excerpt: buildExcerpt(d.body, matched),
    });
  }
  results.sort((a, b2) => b2.score - a.score);

  // Déduplication : plusieurs mémoires peuvent avoir un texte identique
  // (imports répétés, vaults project+team). On garde la meilleure et on
  // compte les occurrences au lieu de répéter la même information.
  const seen = new Map();
  for (const r of results) {
    const key = `${r.title}::${(r.excerpt || '').slice(0, 120)}`;
    if (seen.has(key)) {
      const prev = seen.get(key);
      prev.duplicates = (prev.duplicates || 0) + 1;
      prev.alsoIn = [...(prev.alsoIn || []), r.id];
    } else {
      seen.set(key, r);
    }
  }
  const deduped = [...seen.values()];
  return { query, results: deduped.slice(0, limit), indexCount: index.count, scopes };
}

function buildExcerpt(body, tokens, max = 260) {
  const text = (body || '').replace(/\s+/g, ' ').trim();
  if (!text) return '';
  const lower = text.toLowerCase();
  let best = 0;
  for (const t of tokens) {
    const i = lower.indexOf(t);
    if (i >= 0 && (best === 0 || i < best)) best = i;
  }
  const start = Math.max(0, best - 90);
  return `${start > 0 ? '…' : ''}${text.slice(start, start + max)}${text.length > start + max ? '…' : ''}`;
}

// ---------------------------------------------------------------- contradictions

const NEGATIONS = ['pas', 'jamais', 'aucun', 'aucune', 'interdit', 'impossible', 'refuse', 'refusé',
  'ne doit', 'not', 'never', 'avoid', 'cannot', "don't", 'do not', 'disabled', 'deprecated'];

const ANTONYMS = [
  ['activer', 'desactiver'], ['enable', 'disable'], ['always', 'never'],
  ['require', 'forbid'], ['obligatoire', 'optionnel'], ['automatique', 'manuel'],
  ['allowed', 'blocked'], ['autorise', 'interdit'], ['persistant', 'ephemere'],
  ['production', 'developpement'],
];

/**
 * Détecte des contradictions plausibles entre une nouvelle connaissance et
 * l'existant. Heuristique explicite : recouvrement lexical élevé + polarité
 * opposée (négation ou antonymes). Ce n'est PAS de l'analyse sémantique.
 */
function detectContradictions(candidate, memories) {
  const findings = [];
  const candTokens = uniq(tokenize(`${candidate.title} ${candidate.body}`));
  const candNeg = NEGATIONS.some(n => `${candidate.title} ${candidate.body}`.toLowerCase().includes(n));
  for (const mem of memories) {
    if (mem.id === candidate.id) continue;
    const memTokens = uniq(tokenize(`${mem.title} ${mem.body}`));
    const overlap = jaccardLocal(candTokens, memTokens);
    if (overlap < 0.45) continue;
    const memNeg = NEGATIONS.some(n => `${mem.title} ${mem.body}`.toLowerCase().includes(n));
    const polarityFlip = candNeg !== memNeg;
    const antonym = findAntonymPair(candTokens, memTokens);
    if (polarityFlip || antonym) {
      findings.push({
        againstId: mem.id, againstTitle: mem.title, overlap: Number(overlap.toFixed(2)),
        reason: polarityFlip ? 'polarité opposée (négation d’un côté seulement)' : `antonymes: ${antonym}`,
      });
    }
  }
  return findings;
}

function jaccardLocal(a, b) {
  const A = new Set(a); const B = new Set(b);
  if (!A.size || !B.size) return 0;
  let inter = 0;
  for (const x of A) if (B.has(x)) inter += 1;
  return inter / (A.size + B.size - inter);
}

function findAntonymPair(a, b) {
  const sa = new Set(a); const sb = new Set(b);
  for (const [x, y] of ANTONYMS) {
    if ((sa.has(x) && sb.has(y)) || (sa.has(y) && sb.has(x))) return `${x}/${y}`;
  }
  return null;
}

// ---------------------------------------------------------------- validation & save

/**
 * Valide une connaissance candidate avant intégration.
 * Retourne { verdict: 'accept'|'duplicate'|'conflict', ... } sans écrire.
 */
function validateKnowledge({ title, body, kind = 'note', scope = 'project', tags = [] }) {
  const index = loadIndex();
  const existing = Object.values(index.docs);
  const candTokens = uniq(tokenize(`${title} ${body}`));

  const secretKinds = VAULT.findPotentialSecrets(JSON.stringify({ title, body }));
  if (secretKinds.length > 0) {
    return { verdict: 'reject', reason: `secret suspecté (${secretKinds.join(', ')})` };
  }

  const exact = existing.find(d => d.title === title && (d.body || '').trim() === String(body).trim());
  if (exact) return { verdict: 'duplicate', reason: 'titre + corps identiques', againstId: exact.id };

  let best = null;
  for (const d of existing) {
    const j = jaccardLocal(candTokens, uniq(tokenize(`${d.title} ${d.body}`)));
    if (!best || j > best.j) best = { id: d.id, title: d.title, j };
  }
  if (best && best.j >= 0.9) {
    return { verdict: 'duplicate', reason: `quasi-doublon (Jaccard ${best.j.toFixed(2)})`, againstId: best.id };
  }

  const contradictions = detectContradictions({ title, body }, existing.map(d => ({ ...d })));
  if (contradictions.length > 0) {
    return { verdict: 'conflict', reason: 'contradiction possible détectée', contradictions };
  }
  return { verdict: 'accept', reason: 'aucun doublon ni contradiction détectée', similarityBest: best };
}

/**
 * Enregistre une connaissance après validation.
 * options.force = true → enregistre malgré un conflit (décision humaine explicite).
 */
function saveKnowledge(input, options = {}) {
  const validation = validateKnowledge(input);
  if (validation.verdict === 'reject') {
    return { saved: false, validation };
  }
  if ((validation.verdict === 'duplicate' || validation.verdict === 'conflict') && !options.force) {
    return { saved: false, validation };
  }
  const mem = VAULT.saveMemory({
    title: input.title,
    body: input.body,
    kind: input.kind || 'note',
    scope: input.scope || 'project',
    tags: (input.tags || []).map(t => String(t).toLowerCase()),
    links: input.links || [],
    sourceHarness: input.sourceHarness || 'arena',
  }, { cwd: PROJECT_ROOT });
  buildIndex();
  return {
    saved: true,
    id: mem.memory.id,
    path: path.relative(PROJECT_ROOT, mem.path),
    validation,
    forced: options.force === true && validation.verdict !== 'accept',
  };
}

// ---------------------------------------------------------------- erreurs & corrections

function recordError(entry) {
  fs.mkdirSync(DATA, { recursive: true });
  const line = {
    at: nowIso(),
    id: `err_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
    ...entry,
  };
  fs.appendFileSync(ERRORS_FILE, `${JSON.stringify(line)}\n`);
  return line;
}

function listErrors(limit = 50) {
  if (!fs.existsSync(ERRORS_FILE)) return [];
  const lines = fs.readFileSync(ERRORS_FILE, 'utf8').split('\n').filter(Boolean);
  return lines.slice(-limit).map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
}

// ---------------------------------------------------------------- sessions

function sessionPath(id) {
  return path.join(SESSIONS_DIR, `${id}.json`);
}

function startSession(label = '') {
  const id = `sess_${new Date().toISOString().replace(/[-:.TZ]/g, '').slice(0, 14)}_${Math.random().toString(36).slice(2, 6)}`;
  const session = {
    id, label, startedAt: nowIso(), endedAt: null,
    events: [], runs: [], decisions: [],
    project: path.basename(PROJECT_ROOT),
  };
  writeJson(sessionPath(id), session);
  return session;
}

function appendEvent(sessionId, event) {
  const file = sessionPath(sessionId);
  const session = readJson(file, null);
  if (!session) throw new Error(`session inconnue: ${sessionId}`);
  session.events.push({ at: nowIso(), ...event });
  writeJson(file, session);
  return session;
}

function endSession(sessionId, summary = '') {
  const file = sessionPath(sessionId);
  const session = readJson(file, null);
  if (!session) throw new Error(`session inconnue: ${sessionId}`);
  session.endedAt = nowIso();
  session.summary = summary;
  writeJson(file, session);
  return session;
}

function latestSession() {
  if (!fs.existsSync(SESSIONS_DIR)) return null;
  const files = fs.readdirSync(SESSIONS_DIR).filter(f => f.endsWith('.json')).sort();
  if (!files.length) return null;
  return readJson(path.join(SESSIONS_DIR, files[files.length - 1]), null);
}

// ---------------------------------------------------------------- doctor

function doctor() {
  const eccl = VAULT.doctorMemoryVault({ cwd: PROJECT_ROOT });
  const index = loadIndex();
  const files = fs.existsSync(SESSIONS_DIR) ? fs.readdirSync(SESSIONS_DIR).length : 0;
  const errors = listErrors(1000).length;
  const stale = index.builtAt && eccl.memoryCount !== index.count;
  return {
    ok: eccl.ok && !stale,
    vault: {
      ok: eccl.ok, memoryCount: eccl.memoryCount, invalidFiles: eccl.invalidFileCount,
      duplicateIds: eccl.duplicateIdCount, brokenLinks: eccl.brokenLinkCount,
    },
    index: { count: index.count, builtAt: index.builtAt, stale, divergent: stale ? eccl.memoryCount : null },
    sessions: files,
    errorsLogged: errors,
    scopes: SCOPES,
    roots: vaultRoots(),
  };
}

module.exports = {
  VAULT,
  SCOPES,
  vaultRoots,
  readAll,
  readBody,
  buildIndex,
  loadIndex,
  search,
  detectContradictions,
  validateKnowledge,
  saveKnowledge,
  recordError,
  listErrors,
  startSession,
  appendEvent,
  endSession,
  latestSession,
  doctor,
  ERRORS_FILE,
  SESSIONS_DIR,
};
