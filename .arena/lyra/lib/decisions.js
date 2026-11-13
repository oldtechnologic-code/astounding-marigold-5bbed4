'use strict';
/**
 * LYRA — mémoire décisionnelle : décisions, justifications, alternatives écartées.
 *
 * Une décision sans alternative écartée n'est pas une décision : c'est une évidence.
 * Le champ `rejected` est donc obligatoire. C'est ce qui permet, plus tard, de
 * comprendre POURQUOI et de rouvrir un choix.
 *
 * Cohérence : deux décisions actives sur le même sujet avec des conclusions
 * opposées sont signalées. La détection est lexicale (Jaccard + polarité),
 * pas sémantique — c'est une heuristique assumée.
 */
const fs = require('fs');
const path = require('path');
const { readJson, writeJson, nowIso, tokenize, jaccard } = require('../../lib/core');
const ledger = require('./ledger');

const ROOT = path.resolve(__dirname, '..', '..', '..');
// Répertoire d'état configurable. Par défaut : l'état réel du dépôt.
// LYRA_DATA_DIR permet aux tests de travailler sur une copie isolée, sans
// polluer la mémoire durable ni les missions de l'utilisateur.
const LYRA_DATA_DIR = process.env.LYRA_DATA_DIR
  ? path.resolve(process.env.LYRA_DATA_DIR)
  : path.join(ROOT, '.arena', 'lyra', 'data');
const DATA = LYRA_DATA_DIR;
const FILE = path.join(DATA, 'decisions.json');

const STATUSES = ['active', 'superseded', 'reverted'];

const NEGATIONS = ['ne pas', 'jamais', 'refus', 'interdit', 'non ', 'pas de ', 'avoid', 'never', "don't", 'do not'];

function readAll() {
  return readJson(FILE, { decisions: [] }).decisions;
}

function writeAll(decisions) {
  writeJson(FILE, { updatedAt: nowIso(), decisions });
}

function newId() {
  return `dec_${new Date().toISOString().replace(/[-:.TZ]/g, '').slice(0, 14)}_${Math.random().toString(36).slice(2, 6)}`;
}

function open({ topic, choice, rationale, rejected = [], confidence = 0.5, provenance = {}, supersedes = null }) {
  if (!topic || !choice) throw new Error('topic et choice sont obligatoires');
  if (!rationale || rationale.trim().length < 10) throw new Error('rationale trop courte : une décision doit être justifiée');
  if (!Array.isArray(rejected) || rejected.length === 0) {
    throw new Error('au moins une alternative écartée est obligatoire (rejected) — sinon ce n’est pas une décision');
  }
  if (!provenance.source) throw new Error('provenance.source obligatoire');
  const decisions = readAll();
  const decision = {
    id: newId(),
    topic: topic.trim(),
    choice: choice.trim(),
    rationale: rationale.trim(),
    rejected,
    confidence: Math.max(0, Math.min(1, Number(confidence))),
    provenance,
    status: 'active',
    createdAt: nowIso(),
    supersedes: supersedes || null,
    reversedAt: null,
    reversalReason: null,
  };
  if (supersedes) {
    const old = decisions.find(d => d.id === supersedes);
    if (old) { old.status = 'superseded'; old.supersededAt = nowIso(); old.supersededBy = decision.id; }
  }
  decisions.push(decision);
  writeAll(decisions);
  ledger.append('decision-opened', { decision: decision.id, topic: decision.topic, supersedes: decision.supersedes });
  return decision;
}

function list(status = null) {
  return readAll().filter(d => !status || d.status === status);
}

function get(id) {
  return readAll().find(d => d.id === id) || null;
}

function revert(id, reason) {
  const decisions = readAll();
  const d = decisions.find(x => x.id === id);
  if (!d) throw new Error(`décision inconnue: ${id}`);
  if (!reason) throw new Error('motif de retour en arrière obligatoire');
  d.status = 'reverted';
  d.reversedAt = nowIso();
  d.reversalReason = reason;
  writeAll(decisions);
  ledger.append('decision-reverted', { decision: id, reason });
  return d;
}

/**
 * Détecte des décisions actives potentiellement contradictoires.
 * Heuristique : sujet lexicalement proche (Jaccard ≥ 0.35) + polarité opposée.
 */
function findConflicts(decisions = readAll().filter(d => d.status === 'active')) {
  const out = [];
  for (let i = 0; i < decisions.length; i += 1) {
    for (let j = i + 1; j < decisions.length; j += 1) {
      const a = decisions[i];
      const b = decisions[j];
      const ta = tokenize(`${a.topic} ${a.choice} ${a.rationale}`);
      const tb = tokenize(`${b.topic} ${b.choice} ${b.rationale}`);
      const sim = jaccard(ta, tb);
      if (sim < 0.35) continue;
      const negA = NEGATIONS.some(n => `${a.choice} ${a.rationale}`.toLowerCase().includes(n));
      const negB = NEGATIONS.some(n => `${b.choice} ${b.rationale}`.toLowerCase().includes(n));
      if (negA !== negB) {
        out.push({
          a: a.id, b: b.id, similarity: Number(sim.toFixed(2)),
          detail: `sujets proches (${sim.toFixed(2)}) avec polarité opposée`,
          requiresReview: true,
        });
      }
    }
  }
  return out;
}

module.exports = { FILE, STATUSES, open, list, get, revert, findConflicts, readAll };
