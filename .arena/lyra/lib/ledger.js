'use strict';
/**
 * LYRA — journal chaîné (traçabilité des changements).
 *
 * Chaque entrée contient le hash de la précédente : la chaîne est vérifiable.
 * Si une entrée est modifiée ou supprimée, `verify()` le détecte.
 *
 * Limite honnête : ce n'est pas une blockchain. Un acteur qui réécrit TOUT le
 * journal ET recalcule tous les hashes ne sera pas détecté. Le chaînage protège
 * contre l'altération accidentelle et la suppression isolée, pas contre une
 * réécriture complète avec accès en écriture.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..', '..', '..');
// Répertoire d'état configurable. Par défaut : l'état réel du dépôt.
// LYRA_DATA_DIR permet aux tests de travailler sur une copie isolée, sans
// polluer la mémoire durable ni les missions de l'utilisateur.
const LYRA_DATA_DIR = process.env.LYRA_DATA_DIR
  ? path.resolve(process.env.LYRA_DATA_DIR)
  : path.join(ROOT, '.arena', 'lyra', 'data');
const LEDGER_FILE = path.join(LYRA_DATA_DIR, 'ledger.jsonl');

const GENESIS = '0000000000000000000000000000000000000000000000000000000000000000';

function hashEntry(entry) {
  const { hash, ...rest } = entry;
  return crypto.createHash('sha256').update(JSON.stringify(rest)).digest('hex');
}

function readAll() {
  if (!fs.existsSync(LEDGER_FILE)) return [];
  return fs.readFileSync(LEDGER_FILE, 'utf8')
    .split('\n')
    .filter(Boolean)
    .map(line => { try { return JSON.parse(line); } catch { return null; } })
    .filter(Boolean);
}

function lastHash() {
  const all = readAll();
  return all.length ? all[all.length - 1].hash : GENESIS;
}

/**
 * Ajoute une entrée. `kind` décrit la nature du changement.
 * Renvoie l'entrée écrite.
 */
function append(kind, payload = {}) {
  fs.mkdirSync(path.dirname(LEDGER_FILE), { recursive: true });
  const entry = {
    seq: readAll().length + 1,
    at: new Date().toISOString(),
    kind,
    prev: lastHash(),
    payload,
  };
  entry.hash = hashEntry(entry);
  fs.appendFileSync(LEDGER_FILE, `${JSON.stringify(entry)}\n`);
  return entry;
}

/** Vérifie l'intégrité de la chaîne. */
function verify() {
  const all = readAll();
  const problems = [];
  let expectedPrev = GENESIS;
  for (let i = 0; i < all.length; i += 1) {
    const e = all[i];
    const recomputed = hashEntry(e);
    if (recomputed !== e.hash) {
      problems.push({ seq: e.seq, issue: 'hash invalide (entrée modifiée)', expected: recomputed, found: e.hash });
    }
    if (e.prev !== expectedPrev) {
      problems.push({ seq: e.seq, issue: 'chaînage rompu', expectedPrev, foundPrev: e.prev });
    }
    expectedPrev = e.hash;
  }
  return {
    ok: problems.length === 0,
    entries: all.length,
    head: all.length ? all[all.length - 1].hash : GENESIS,
    problems,
    limitation: 'Détecte l’altération isolée ; ne détecte pas une réécriture complète du journal.',
  };
}

function list(limit = 20, kind = null) {
  const all = readAll().filter(e => !kind || e.kind === kind);
  return all.slice(-limit);
}

module.exports = { LEDGER_FILE, GENESIS, append, verify, list, readAll, hashEntry };
