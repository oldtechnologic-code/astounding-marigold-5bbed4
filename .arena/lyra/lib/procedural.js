'use strict';
/**
 * LYRA — amélioration procédurale (objectif 4).
 *
 * Cycle imposé :
 *   1. erreur observée          → journal .arena/data/errors.jsonl (existant)
 *   2. répétition détectée      → signature ≥ 3 occurrences → candidat
 *   3. correction proposée      → NOUVELLE version, jamais en place
 *   4. évaluation A/B           → exécution d'une suite de tests contre v(n) et v(n+1)
 *   5. décision                 → promotion HUMAINE uniquement (décision du 2026-11-13)
 *   6. rollback                 → restauration de la version précédente, en une commande
 *
 * IMPORTANT — ce que ce module ne fait PAS :
 *   - il ne modifie jamais une procédure automatiquement ;
 *   - il ne modifie aucune instruction centrale (agents, skills, règles ECC) ;
 *   - il ne mesure aucune « intelligence » : il compare des résultats de tests.
 *
 * Une promotion exige : `--by <auteur>` + tous les tests de la suite exécutés.
 * Si un test échoue en v(n+1), la promotion est REFUSÉE même avec `--force` :
 * cela garantirait une régression.
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { readJson, writeJson, writeText, nowIso, sha256 } = require('../../lib/core');
const ledger = require('./ledger');
const memory = require('../../lib/memory');

const ROOT = path.resolve(__dirname, '..', '..', '..');
// Répertoire d'état configurable. Par défaut : l'état réel du dépôt.
// LYRA_DATA_DIR permet aux tests de travailler sur une copie isolée, sans
// polluer la mémoire durable ni les missions de l'utilisateur.
const LYRA_DATA_DIR = process.env.LYRA_DATA_DIR
  ? path.resolve(process.env.LYRA_DATA_DIR)
  : path.join(ROOT, '.arena', 'lyra', 'data');
// Les procédures vivent à côté de l'état : isolation identique en test.
const PROC_DIR = process.env.LYRA_DATA_DIR
  ? path.join(LYRA_DATA_DIR, 'procedures')
  : path.join(ROOT, '.arena', 'lyra', 'procedures');
const DATA = LYRA_DATA_DIR;
const STATE = path.join(DATA, 'procedures.json');

function loadState() {
  return readJson(STATE, { procedures: {} }).procedures;
}

function saveState(procedures) {
  writeJson(STATE, { updatedAt: nowIso(), procedures });
}

function procDir(name) {
  if (!/^[a-z0-9][a-z0-9-]{1,60}$/.test(name)) throw new Error('nom de procédure invalide (a-z0-9-)');
  return path.join(PROC_DIR, name);
}

function listVersions(name) {
  const dir = procDir(name);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter(f => /^v\d+\.md$/.test(f))
    .map(f => Number(f.match(/^v(\d+)\.md$/)[1]))
    .sort((a, b) => a - b);
}

function readVersion(name, version) {
  const file = path.join(procDir(name), `v${version}.md`);
  if (!fs.existsSync(file)) throw new Error(`version inexistante: ${name} v${version}`);
  return { version, file, content: fs.readFileSync(file, 'utf8') };
}

function create(name, content, meta = {}) {
  const versions = listVersions(name);
  if (versions.length > 0) throw new Error(`la procédure ${name} existe déjà (v${versions[versions.length - 1]})`);
  fs.mkdirSync(procDir(name), { recursive: true });
  const file = path.join(procDir(name), 'v1.md');
  writeText(file, content);
  const procedures = loadState();
  procedures[name] = {
    name, active: 1, versions: [{ version: 1, at: nowIso(), hash: sha256(content), note: meta.note || 'création' }],
    createdAt: nowIso(),
  };
  saveState(procedures);
  ledger.append('procedure-created', { name, version: 1 });
  return { name, version: 1, file };
}

/** Propose une nouvelle version sans la promouvoir. */
function propose(name, content, note = '') {
  const versions = listVersions(name);
  if (versions.length === 0) throw new Error(`procédure inexistante: ${name} (utiliser create)`);
  const next = versions[versions.length - 1] + 1;
  const file = path.join(procDir(name), `v${next}.md`);
  writeText(file, content);
  const procedures = loadState();
  procedures[name].versions.push({ version: next, at: nowIso(), hash: sha256(content), note, status: 'proposed' });
  saveState(procedures);
  ledger.append('procedure-proposed', { name, version: next, note });
  return { name, version: next, file };
}

/**
 * Évalue v(n) et v(n+1) contre une suite de commandes réelles.
 * Retourne le résultat brut, sans conclusion.
 */
function evaluate(name, options = {}) {
  const versions = listVersions(name);
  if (versions.length < 2) throw new Error('au moins deux versions sont nécessaires pour un A/B');
  const active = options.active || loadState()[name].active;
  const candidate = options.candidate || versions[versions.length - 1];
  if (candidate === active) throw new Error('candidat identique à la version active');
  const suite = options.suite || [];
  if (!Array.isArray(suite) || suite.length === 0) {
    throw new Error('suite de tests obligatoire : une amélioration non testée n’est pas une amélioration');
  }

  const runSuite = (version) => {
    return suite.map(c => {
      const started = Date.now();
      let status = 'pass';
      let output = '';
      let code = 0;
      try {
        // La version évaluée est transmise à la commande. Sans cela, le même
        // script tournerait à l'identique sur les deux versions et le A/B ne
        // pourrait RIEN attribuer à la version testée.
        output = execFileSync(c.cmd, c.args || [], {
          cwd: ROOT, encoding: 'utf8', timeout: c.timeoutMs || 120000,
          env: {
            ...process.env,
            LYRA_AB_PROCEDURE: name,
            LYRA_AB_VERSION: String(version),
            LYRA_AB_ACTIVE: String(active),
            LYRA_AB_IS_CANDIDATE: String(version === candidate),
          },
        });
      } catch (e) {
        status = 'fail';
        code = e.status === undefined ? -1 : e.status;
        output = `${e.stdout || ''}${e.stderr || ''}`;
      }
      return {
        id: c.id, cmd: `${c.cmd} ${(c.args || []).join(' ')}`,
        version, status, exitCode: code, durationMs: Date.now() - started,
        tail: String(output).trim().split('\n').slice(-4).join('\n'),
      };
    });
  };

  const baseline = runSuite(active);
  const trial = runSuite(candidate);

  const passCount = rows => rows.filter(r => r.status === 'pass').length;
  const regressions = baseline
    .map(b => ({ b, t: trial.find(t => t.id === b.id) }))
    .filter(x => x.b.status === 'pass' && x.t && x.t.status !== 'pass')
    .map(x => x.b.id);
  const improvements = baseline
    .map(b => ({ b, t: trial.find(t => t.id === b.id) }))
    .filter(x => x.b.status !== 'pass' && x.t && x.t.status === 'pass')
    .map(x => x.b.id);

  const result = {
    at: nowIso(),
    procedure: name,
    active, candidate,
    baseline, trial,
    baselinePass: passCount(baseline), trialPass: passCount(trial),
    total: baseline.length,
    regressions,
    improvements,
    verdict: regressions.length > 0 ? 'REFUSÉE'
      : (passCount(trial) > passCount(baseline) ? 'AMÉLIORATION'
        : (passCount(trial) === passCount(baseline) ? 'NEUTRE' : 'RÉGRESSION')),
  };
  fs.mkdirSync(DATA, { recursive: true });
  writeJson(path.join(DATA, `ab-${name}-${Date.now()}.json`), result);
  ledger.append('procedure-evaluated', { name, active, candidate, verdict: result.verdict, regressions: regressions.length });
  return result;
}

/**
 * Promotion : EXIGE un auteur humain. Refusée si régression détectée.
 * @param {object} opts { name, version, by, evaluation }
 */
function promote({ name, version, by, evaluation }) {
  if (!by || String(by).trim().length < 2) {
    throw new Error('promotion refusée : un auteur humain (--by) est obligatoire. Aucune modification automatique.');
  }
  if (!evaluation) throw new Error('promotion refusée : une évaluation A/B est obligatoire avant promotion');
  if (evaluation.regressions && evaluation.regressions.length > 0) {
    throw new Error(`promotion refusée : régression(s) détectée(s) sur ${evaluation.regressions.join(', ')}`);
  }
  if (evaluation.verdict === 'REFUSÉE' || evaluation.verdict === 'RÉGRESSION') {
    throw new Error(`promotion refusée : verdict d’évaluation ${evaluation.verdict}`);
  }
  const procedures = loadState();
  const proc = procedures[name];
  if (!proc) throw new Error(`procédure inconnue: ${name}`);
  const entry = proc.versions.find(v => v.version === version);
  if (!entry) throw new Error(`version inconnue: v${version}`);
  if (proc.active === version) throw new Error(`v${version} est déjà active`);

  const previous = proc.active;
  proc.active = version;
  proc.versions.find(v => v.version === version).status = 'active';
  proc.versions.find(v => v.version === previous).status = 'superseded';
  proc.lastPromotion = { at: nowIso(), by, from: previous, to: version, evaluationVerdict: evaluation.verdict };
  saveState(procedures);
  ledger.append('procedure-promoted', { name, from: previous, to: version, by });

  // Trace en mémoire durable (kind runbook = procédural, côté ECC).
  // Désactivable pour les tests : écrire dans le vault durable depuis une
  // suite de tests polluerait la mémoire réelle de l'utilisateur.
  let memoryResult = null;
  if (process.env.LYRA_SKIP_MEMORY_WRITE === '1') {
    return { name, active: version, previous, by, memory: { saved: false, skipped: true, reason: 'LYRA_SKIP_MEMORY_WRITE=1' } };
  }
  try {
    memoryResult = memory.saveKnowledge({
      title: `Procédure ${name} promue en v${version}`,
      body: `Promotion humaine par ${by} à ${nowIso()}.\nVersion précédente: v${previous}.\n`
        + `Évaluation: ${evaluation.verdict} (${evaluation.trialPass}/${evaluation.total} tests en v${version}, `
        + `${evaluation.baselinePass}/${evaluation.total} en v${previous}).\nRollback: node .arena/scripts/lyra.js procedure rollback ${name}`,
      kind: 'runbook',
      scope: 'project',
      tags: ['lyra', 'procedure', name],
    }, {});
  } catch (e) {
    memoryResult = { saved: false, error: e.message };
  }
  return { name, active: version, previous, by, memory: memoryResult };
}

/** Retour en arrière : réactive la version précédente. Tracé. */
function rollback(name, by = null) {
  const procedures = loadState();
  const proc = procedures[name];
  if (!proc) throw new Error(`procédure inconnue: ${name}`);
  const versions = listVersions(name);
  const idx = versions.indexOf(proc.active);
  if (idx <= 0) throw new Error(`aucune version antérieure à v${proc.active}`);
  const target = versions[idx - 1];
  const from = proc.active;
  proc.active = target;
  proc.versions.find(v => v.version === target).status = 'active';
  proc.versions.find(v => v.version === from).status = 'rolled-back';
  proc.lastRollback = { at: nowIso(), by, from, to: target };
  saveState(procedures);
  ledger.append('procedure-rolled-back', { name, from, to: target, by });
  return { name, from, to: target, by };
}

/**
 * Retire une procédure de l'état et déplace ses fichiers dans
 * `procedures/.trash-<iso>` — DÉPLACEMENT, jamais suppression immédiate.
 * Sert au nettoyage des artefacts de test ; reste tracé dans le journal.
 */
function purge(name) {
  const procedures = loadState();
  if (!procedures[name]) throw new Error(`procédure inconnue: ${name}`);
  const from = procDir(name);
  const trash = path.join(PROC_DIR, `.trash-${new Date().toISOString().replace(/[:.]/g, '-')}`);
  let moved = false;
  if (fs.existsSync(from)) {
    fs.mkdirSync(trash, { recursive: true });
    fs.renameSync(from, path.join(trash, name));
    moved = true;
  }
  delete procedures[name];
  saveState(procedures);
  ledger.append('procedure-purged', { name, movedTo: moved ? trash : null });
  return { name, moved, trash: moved ? trash : null };
}

function status(name) {
  const procedures = loadState();
  if (name) {
    const p = procedures[name];
    if (!p) throw new Error(`procédure inconnue: ${name}`);
    return { ...p, content: readVersion(name, p.active).content };
  }
  return Object.values(procedures).map(p => ({
    name: p.name, active: p.active, versions: p.versions.length,
    lastPromotion: p.lastPromotion || null, lastRollback: p.lastRollback || null,
  }));
}

module.exports = { PROC_DIR, create, propose, evaluate, promote, rollback, purge, status, listVersions, readVersion };
