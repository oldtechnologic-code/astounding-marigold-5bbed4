'use strict';
/**
 * LYRA — objectifs en cours, tâches, continuité inter-sessions.
 *
 * Un « objectif » (mission) est la seule source de vérité sur CE QUI est poursuivi.
 * Il porte des critères d'acceptation vérifiables, pas des intentions vagues.
 *
 * Machine à états stricte : todo → doing → blocked → done → verified.
 * Interdiction de sauter de todo à done : la vérification est une étape distincte.
 */
const fs = require('fs');
const path = require('path');
const { readJson, writeJson, nowIso } = require('../../lib/core');
const ledger = require('./ledger');

const ROOT = path.resolve(__dirname, '..', '..', '..');
// Répertoire d'état configurable. Par défaut : l'état réel du dépôt.
// LYRA_DATA_DIR permet aux tests de travailler sur une copie isolée, sans
// polluer la mémoire durable ni les missions de l'utilisateur.
const LYRA_DATA_DIR = process.env.LYRA_DATA_DIR
  ? path.resolve(process.env.LYRA_DATA_DIR)
  : path.join(ROOT, '.arena', 'lyra', 'data');
const DATA = LYRA_DATA_DIR;
const MISSIONS = path.join(DATA, 'missions.json');

const TASK_STATES = ['todo', 'doing', 'blocked', 'done', 'verified'];
const ALLOWED_TRANSITIONS = {
  todo: ['doing', 'blocked'],
  doing: ['done', 'blocked', 'todo'],
  blocked: ['doing', 'todo'],
  done: ['verified', 'doing'],
  verified: ['doing'],
};

function readAll() {
  return readJson(MISSIONS, { missions: [] }).missions;
}

function writeAll(missions) {
  writeJson(MISSIONS, { updatedAt: nowIso(), missions });
}

function newId() {
  return `mission_${new Date().toISOString().replace(/[-:.TZ]/g, '').slice(0, 14)}_${Math.random().toString(36).slice(2, 6)}`;
}

function create({ goal, acceptance = [], owner = 'arena', notes = '' }) {
  if (!goal || goal.trim().length < 10) throw new Error('un objectif doit être explicite (≥ 10 caractères)');
  if (!Array.isArray(acceptance) || acceptance.length === 0) {
    throw new Error('au moins un critère d’acceptation vérifiable est requis — sinon l’objectif n’est pas évaluable');
  }
  const missions = readAll();
  const mission = {
    id: newId(),
    goal: goal.trim(),
    acceptance,
    owner,
    notes,
    createdAt: nowIso(),
    updatedAt: nowIso(),
    status: 'open', // open | closed | abandoned
    tasks: acceptance.map((c, i) => ({
      id: `t${i + 1}`, label: String(c), state: 'todo', updatedAt: nowIso(), evidence: null,
    })),
    runs: [],
    decisions: [],
    sessions: [],
  };
  missions.push(mission);
  writeAll(missions);
  ledger.append('mission-created', { mission: mission.id, goal: mission.goal, criteria: acceptance.length });
  return mission;
}

function get(id) {
  return readAll().find(m => m.id === id) || null;
}

function list(includeClosed = false) {
  return readAll().filter(m => includeClosed || m.status === 'open');
}

function update(id, patch) {
  const missions = readAll();
  const m = missions.find(x => x.id === id);
  if (!m) throw new Error(`mission inconnue: ${id}`);
  Object.assign(m, patch, { updatedAt: nowIso() });
  writeAll(missions);
  return m;
}

function transitionTask(missionId, taskId, nextState, evidence = null) {
  if (!TASK_STATES.includes(nextState)) throw new Error(`état invalide: ${nextState}`);
  const missions = readAll();
  const m = missions.find(x => x.id === missionId);
  if (!m) throw new Error(`mission inconnue: ${missionId}`);
  const t = m.tasks.find(x => x.id === taskId);
  if (!t) throw new Error(`tâche inconnue: ${taskId}`);
  const allowed = ALLOWED_TRANSITIONS[t.state] || [];
  if (!allowed.includes(nextState)) {
    throw new Error(`transition interdite ${t.state} → ${nextState} (autorisées: ${allowed.join(', ') || 'aucune'})`);
  }
  if (nextState === 'verified' && !evidence) {
    throw new Error('le passage à « verified » exige une preuve (fichier, fichier de sortie, empreinte)');
  }
  t.state = nextState;
  t.updatedAt = nowIso();
  if (evidence) t.evidence = evidence;
  m.updatedAt = nowIso();
  if (m.tasks.every(x => x.state === 'verified')) m.status = 'closed';
  writeAll(missions);
  ledger.append('task-transition', { mission: missionId, task: taskId, from: t.state, to: nextState });
  return m;
}

function linkRun(missionId, runId) {
  const missions = readAll();
  const m = missions.find(x => x.id === missionId);
  if (!m) throw new Error(`mission inconnue: ${missionId}`);
  if (!m.runs.includes(runId)) m.runs.push(runId);
  m.updatedAt = nowIso();
  writeAll(missions);
  return m;
}

/**
 * Continuité : état complet d'une mission, destiné à une NOUVELLE session.
 * Ne dépend d'aucune variable de processus.
 */
function resume(missionId) {
  const m = get(missionId) || list(false)[0];
  if (!m) return { found: false, message: 'aucune mission ouverte' };
  const tasksByState = TASK_STATES.reduce((acc, s) => {
    acc[s] = m.tasks.filter(t => t.state === s).map(t => t.id);
    return acc;
  }, {});
  const nextTask = m.tasks.find(t => t.state !== 'verified') || null;
  return {
    found: true,
    mission: {
      id: m.id, goal: m.goal, status: m.status,
      createdAt: m.createdAt, updatedAt: m.updatedAt,
      acceptance: m.acceptance,
      tasks: m.tasks,
      runs: m.runs,
    },
    progress: tasksByState,
    nextTask,
    resumable: m.status === 'open',
  };
}

module.exports = { MISSIONS, TASK_STATES, ALLOWED_TRANSITIONS, create, get, list, update, transitionTask, linkRun, resume };
