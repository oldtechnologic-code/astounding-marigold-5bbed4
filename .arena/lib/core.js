'use strict';
/**
 * Socle commun de l'orchestrateur Arena (aucune dépendance externe).
 * - lecture/écriture JSON atomique
 * - frontmatter YAML minimal (même format que les agents ECC)
 * - tokenisation FR/EN pour le routage et la recherche
 * - hachage d'artefacts (preuve d'intégrité des sorties d'étapes)
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PROJECT_ROOT = path.resolve(__dirname, '..', '..');

const STOPWORDS = new Set(`
a ai as at au aux avec ce ces cet cette dans de des du elle en et eux il ils je la le les leur lui ma mais me meme mes moi mon ne nos notre nous on ou par pas pour qu que qui sa se ses son sur ta te tes toi ton tu un une vos votre vous y
the a an and or of to in for on with without by from at as is are be been being this that these those it its if then than so such can could should would will may might must do does did not no yes into over under about after before more less most very also only just use used using make made get got set new old
`.trim().split(/\s+/));

function stripAccents(s) {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function tokenize(text) {
  if (!text) return [];
  return stripAccents(String(text).toLowerCase())
    .split(/[^a-z0-9+#.\-]+/)
    .map(t => t.replace(/^[.\-]+|[.\-]+$/g, ''))
    .filter(t => t.length >= 2 && !STOPWORDS.has(t));
}

function uniq(arr) {
  return [...new Set(arr)];
}

function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return fallback;
  }
}

function writeJson(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp-${process.pid}`;
  fs.writeFileSync(tmp, `${JSON.stringify(data, null, 2)}\n`);
  fs.renameSync(tmp, file);
}

function writeText(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp-${process.pid}`;
  fs.writeFileSync(tmp, text.endsWith('\n') ? text : `${text}\n`);
  fs.renameSync(tmp, file);
}

function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

/** Frontmatter YAML minimal : clés scalaires + listes inline [a, b]. */
function parseFrontmatter(text) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text || '');
  if (!m) return { data: {}, body: text || '' };
  const data = {};
  for (const raw of m[1].split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const i = line.indexOf(':');
    if (i <= 0) continue;
    const key = line.slice(0, i).trim();
    let value = line.slice(i + 1).trim();
    if (value.startsWith('[') && value.endsWith(']')) {
      value = value.slice(1, -1).split(',').map(v => v.trim().replace(/^["']|["']$/g, '')).filter(Boolean);
    } else {
      value = value.replace(/^["']|["']$/g, '');
    }
    data[key] = value;
  }
  return { data, body: text.slice(m[0].length) };
}

function jaccard(a, b) {
  const A = new Set(a);
  const B = new Set(b);
  if (A.size === 0 && B.size === 0) return 0;
  let inter = 0;
  for (const x of A) if (B.has(x)) inter += 1;
  const union = A.size + B.size - inter;
  return union === 0 ? 0 : inter / union;
}

function nowIso() {
  return new Date().toISOString();
}

function rel(p) {
  return path.relative(PROJECT_ROOT, p) || '.';
}

module.exports = {
  PROJECT_ROOT,
  STOPWORDS,
  stripAccents,
  tokenize,
  uniq,
  readJson,
  writeJson,
  writeText,
  sha256,
  parseFrontmatter,
  jaccard,
  nowIso,
  rel,
};
