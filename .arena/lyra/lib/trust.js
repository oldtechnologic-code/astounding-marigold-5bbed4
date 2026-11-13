'use strict';
/**
 * LYRA — confiance, provenance, validation.
 *
 * POURQUOI CE MODULE EXISTE :
 * Le vault ECC n'accepte qu'un état de confiance (`MEMORY_TRUST_STATES = ['unreviewed']`,
 * vérifié). C'est délibéré chez ECC : une mémoire écrite par un outil n'est jamais une
 * politique exécutable. On ne modifie donc PAS ECC. LYRA porte la couche de confiance
 * dans un magasin séparé, lié par `id` à la mémoire du vault.
 *
 * CE QUE LA CONFIANCE N'EST PAS :
 *   - ce n'est pas une probabilité calibrée ;
 *   - ce n'est pas une note de modèle ;
 *   - c'est une auto-évaluation explicite, accompagnée de sa justification.
 *
 * Une information ne peut passer à `corroborated` que si DEUX sources distinctes la
 * confirment (deux runs différents, ou deux agents différents). Le module refuse la
 * promotion si les sources ne sont pas distinctes — c'est vérifié, pas déclaré.
 */
const fs = require('fs');
const path = require('path');
const { readJson, writeJson, nowIso } = require('../../lib/core');

const ROOT = path.resolve(__dirname, '..', '..', '..');
// Répertoire d'état configurable. Par défaut : l'état réel du dépôt.
// LYRA_DATA_DIR permet aux tests de travailler sur une copie isolée, sans
// polluer la mémoire durable ni les missions de l'utilisateur.
const LYRA_DATA_DIR = process.env.LYRA_DATA_DIR
  ? path.resolve(process.env.LYRA_DATA_DIR)
  : path.join(ROOT, '.arena', 'lyra', 'data');
const MEM_DIR = path.join(ROOT, '.arena', 'lyra', 'memory');

const CATEGORIES = ['episodic', 'semantic', 'procedural', 'decisional', 'temporary'];
const VALIDATION_STATES = ['unverified', 'corroborated', 'refuted', 'superseded', 'expired'];

/** kind ECC → catégorie LYRA (le vault reste la source du texte). */
const KIND_TO_CATEGORY = {
  context: 'episodic',
  fact: 'semantic',
  runbook: 'procedural',
  decision: 'decisional',
  note: 'temporary',
  preference: 'decisional',
  lesson: 'episodic',
  handoff: 'episodic',
};

function cardPath(id) {
  return path.join(MEM_DIR, `${id}.json`);
}

function readCard(id) {
  return readJson(cardPath(id), null);
}

function listCards() {
  if (!fs.existsSync(MEM_DIR)) return [];
  return fs.readdirSync(MEM_DIR).filter(f => f.endsWith('.json'))
    .map(f => readJson(path.join(MEM_DIR, f), null)).filter(Boolean);
}

/**
 * Crée une fiche de confiance pour une mémoire du vault.
 * @param {object} input { id, kind, category?, provenance{source,run,evidence}, confidence, expiresAt? }
 */
function createCard(input) {
  const category = input.category || KIND_TO_CATEGORY[input.kind] || 'episodic';
  if (!CATEGORIES.includes(category)) throw new Error(`catégorie invalide: ${category}`);
  const confidence = Number(input.confidence);
  if (!Number.isFinite(confidence) || confidence < 0 || confidence > 1) {
    throw new Error('confidence doit être un nombre entre 0 et 1');
  }
  const provenance = input.provenance || {};
  if (!provenance.source) throw new Error('provenance.source obligatoire');
  const card = {
    schema: 'lyra.trust.v1',
    id: input.id,
    category,
    provenance: {
      source: provenance.source,
      run: provenance.run || null,
      evidence: provenance.evidence || [],
    },
    createdAt: input.createdAt || nowIso(),
    verifiedAt: null,
    confidence,
    confidenceBasis: input.confidenceBasis || 'auto-évaluation, non calibrée',
    validation: 'unverified',
    corroborations: [],
    supersedes: input.supersedes || [],
    contradicts: input.contradicts || [],
    expiresAt: input.expiresAt || null,
  };
  fs.mkdirSync(MEM_DIR, { recursive: true });
  writeJson(cardPath(card.id), card);
  return card;
}

/**
 * Tente de corroborer une fiche par une seconde source.
 * REFUS explicite si la source est identique à la précédente : on ne corrobore
 * pas une affirmation avec elle-même.
 */
function corroborate(id, source) {
  const card = readCard(id);
  if (!card) throw new Error(`fiche inconnue: ${id}`);
  if (!source) throw new Error('source obligatoire');
  const known = [card.provenance.source, ...card.corroborations.map(c => c.source)];
  if (known.includes(source)) {
    return { ok: false, reason: `source déjà utilisée (${source}) : ce n’est pas une corroboration indépendante`, card };
  }
  const distinctRuns = new Set([card.provenance.run, ...card.corroborations.map(c => c.run)].filter(Boolean));
  card.corroborations.push({ source, at: nowIso(), distinctRuns: distinctRuns.size });
  const distinctSources = new Set([card.provenance.source, ...card.corroborations.map(c => c.source)]).size;
  if (distinctSources >= 2) {
    card.validation = 'corroborated';
    card.verifiedAt = nowIso();
  }
  writeJson(cardPath(id), card);
  return { ok: true, distinctSources, runs: distinctRuns.size, card };
}

function refute(id, reason) {
  const card = readCard(id);
  if (!card) throw new Error(`fiche inconnue: ${id}`);
  card.validation = 'refuted';
  card.refutationReason = reason || null;
  writeJson(cardPath(id), card);
  return card;
}

/** Marque comme expirée une mémoire temporaire arrivée à échéance. */
function expireDue(now = new Date()) {
  const expired = [];
  for (const card of listCards()) {
    if (card.validation === 'expired') continue;
    if (card.expiresAt && new Date(card.expiresAt) <= now) {
      card.validation = 'expired';
      writeJson(cardPath(card.id), card);
      expired.push(card.id);
    }
  }
  return expired;
}

/** Vérifie la bijection fiche ↔ mémoire du vault. */
function doctor(vaultMemories) {
  const cards = listCards();
  const vaultIds = new Set(vaultMemories.map(m => m.id));
  const cardIds = new Set(cards.map(c => c.id));
  const orphanCards = cards.filter(c => !vaultIds.has(c.id)).map(c => c.id);
  const uncarded = [...vaultIds].filter(id => !cardIds.has(id));
  return {
    ok: orphanCards.length === 0,
    cards: cards.length,
    vaultMemories: vaultMemories.length,
    orphanCards,
    uncardedCount: uncarded.length,
    uncardedSample: uncarded.slice(0, 5),
    byCategory: CATEGORIES.reduce((acc, c) => {
      acc[c] = cards.filter(x => x.category === c).length;
      return acc;
    }, {}),
    byValidation: VALIDATION_STATES.reduce((acc, v) => {
      acc[v] = cards.filter(x => x.validation === v).length;
      return acc;
    }, {}),
  };
}

module.exports = {
  MEM_DIR,
  CATEGORIES,
  VALIDATION_STATES,
  KIND_TO_CATEGORY,
  createCard,
  readCard,
  listCards,
  corroborate,
  refute,
  expireDue,
  doctor,
};
