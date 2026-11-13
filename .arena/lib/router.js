'use strict';
/**
 * Routeur : sélectionne les agents et skills pertinents pour une tâche.
 *
 * Méthode (explicable, pas de boîte noire) :
 *   score = BM25(description agent) + bonus nom exact cité dans la tâche
 *         + bonus type de tâche (feature/bug/review/security/build/docs/test)
 *         + bonus contexte fichier (extension → reviewer de langage)
 *   Les skills sont scorés de la même façon, plus un bonus si un agent
 *   sélectionné les référence (arête du graphe de dépendances).
 *
 * Retour : classement avec le détail des points (transparence totale).
 */
const { loadRegistry, loadGraph, buildGraph } = require('./registry');
const { tokenize, uniq, readJson } = require('./core');
const path = require('path');

/** Profil projet : préférences et pénalités de domaine (fichier, donc modifiable). */
let _profile = null;
function profile() {
  if (_profile) return _profile;
  _profile = readJson(path.join(__dirname, '..', 'data', 'project-profile.json'), {
    preferredAgents: [], preferredSkills: [], excludedDomains: { markers: [], penalty: 6 }, routing: {},
  });
  _profile._excluded = (_profile.excludedDomains && _profile.excludedDomains.markers || [])
    .map(m => { try { return new RegExp(m, 'i'); } catch { return null; } })
    .filter(Boolean);
  return _profile;
}

function excludedPenalty(name, description) {
  const p = profile();
  const hay = `${name} ${description}`;
  const hit = p._excluded.find(re => re.test(hay));
  return hit ? { penalty: p.excludedDomains.penalty || 6, marker: String(hit) } : null;
}

/** Intentions détectées par mots-clés (FR + EN). */
const INTENTS = {
  plan: ['planifie', 'planifier', 'plan', 'conception', 'architecture', 'concevoir', 'design', 'roadmap', 'decompose', 'decouper'],
  implement: ['implemente', 'implémenter', 'ajoute', 'ajouter', 'créer', 'creer', 'developpe', 'développer', 'feature', 'fonctionnalite', 'fonctionnalité', 'code'],
  test: ['test', 'tests', 'tdd', 'couverture', 'coverage', 'unitaire', 'unit', 'e2e', 'integration', 'intégration', 'vitest', 'jest', 'playwright'],
  review: ['revois', 'revoir', 'review', 'relis', 'audit', 'qualite', 'qualité', 'verifie', 'vérifier', 'vérifie', 'critique'],
  security: ['securite', 'sécurité', 'security', 'faille', 'vulnerabilite', 'vulnérabilité', 'secret', 'auth', 'injection', 'xss', 'csrf', 'owasp'],
  build: ['build', 'compile', 'compiler', 'erreur', 'error', 'typecheck', 'tsc', 'lint', 'casse'],
  docs: ['documente', 'documenter', 'documentation', 'readme', 'docs', 'guide'],
  refactor: ['refactor', 'refactoriser', 'nettoie', 'nettoyer', 'simplifie', 'simplifier', 'dette', 'dead code', 'duplication'],
  perf: ['performance', 'lent', 'lenteur', 'optimise', 'optimiser', 'memoire', 'memory leak', 'bundle'],
  frontend: ['ui', 'ux', 'composant', 'composants', 'component', 'tailwind', 'css', 'react', 'accessibilite', 'accessibilité', 'a11y', 'responsive', 'design'],
  backend: ['api', 'endpoint', 'serveur', 'server', 'route', 'base de donnees', 'base de données', 'sql', 'postgres', 'prisma', 'supabase', 'migration'],
  debug: ['bug', 'debug', 'plante', 'crash', 'ne marche pas', 'regression', 'régression', 'corrige', 'corriger', 'fix'],
  explore: ['explore', 'explorer', 'comprendre', 'cartographie', 'analyse le code', 'où est', 'ou est', 'trouve', 'cherche'],
};

/** Agent canonique recommandé par intention (rôles de base ECC). */
const INTENT_AGENTS = {
  plan: ['planner', 'architect'],
  implement: ['code-architect', 'tdd-guide'],
  test: ['tdd-guide', 'pr-test-analyzer'],
  review: ['code-reviewer'],
  security: ['security-reviewer'],
  build: ['build-error-resolver'],
  docs: ['doc-updater'],
  refactor: ['refactor-cleaner', 'code-simplifier'],
  perf: ['performance-optimizer'],
  frontend: ['react-reviewer', 'a11y-architect'],
  backend: ['database-reviewer'],
  debug: ['silent-failure-hunter', 'build-error-resolver'],
  explore: ['code-explorer'],
};

const EXT_AGENTS = {
  '.ts': ['typescript-reviewer'],
  '.tsx': ['react-reviewer', 'typescript-reviewer'],
  '.js': ['typescript-reviewer'],
  '.jsx': ['react-reviewer'],
  '.py': ['python-reviewer'],
  '.go': ['go-reviewer'],
  '.rs': ['rust-reviewer'],
  '.java': ['java-reviewer'],
  '.kt': ['kotlin-reviewer'],
  '.swift': ['swift-reviewer'],
  '.rb': ['ruby-reviewer'],
  '.php': ['php-reviewer'],
  '.vue': ['vue-reviewer'],
  '.cs': ['csharp-reviewer'],
  '.cpp': ['cpp-reviewer'],
  '.cc': ['cpp-reviewer'],
  '.dart': ['flutter-reviewer'],
  '.fsharp': ['fsharp-reviewer'],
  '.sql': ['database-reviewer'],
};

function loadGraphSafe() {
  const g = loadGraph();
  if (g) return g;
  return buildGraph();
}

function detectIntents(task) {
  const t = ` ${task.toLowerCase()} `;
  const found = [];
  for (const [intent, words] of Object.entries(INTENTS)) {
    const hits = words.filter(w => t.includes(w));
    if (hits.length) found.push({ intent, hits, weight: hits.length });
  }
  found.sort((a, b) => b.weight - a.weight);
  return found;
}

function bm25Score(queryTokens, docTokens, dfMap, N, avgLen, k1 = 1.2, b = 0.75, cap = 8) {
  let score = 0;
  const counts = {};
  for (const t of docTokens) counts[t] = (counts[t] || 0) + 1;
  const len = docTokens.length || 1;
  for (const q of queryTokens) {
    const f = counts[q];
    if (!f) continue;
    const df = dfMap[q] || 1;
    const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));
    score += idf * ((f * (k1 + 1)) / (f + k1 * (1 - b + b * (len / (avgLen || 1)))));
  }
  // Plafond : un BM25 très élevé sur un corpus de 314 descriptions courtes
  // signifie « beaucoup de mots communs », pas « pertinent ». On l'écrête pour
  // que les signaux explicites (intention, agent lié, profil projet) décident.
  return Math.min(score, cap);
}

/**
 * @param {string} task  description de la tâche
 * @param {object} opts  { files: string[] (chemins touchés), limit }
 */
function route(task, opts = {}) {
  const reg = loadRegistry();
  const graph = loadGraphSafe();
  const files = opts.files || [];
  const limit = opts.limit || 6;

  const qTokens = uniq(tokenize(task));
  const intents = detectIntents(task);
  const intentNames = intents.map(i => i.intent);

  // Corpus agents pour IDF
  const agentDocs = reg.agents.map(a => ({ agent: a, tokens: a.bodyTokens.concat(tokenize(a.description)) }));
  const df = {};
  for (const d of agentDocs) for (const t of uniq(d.tokens)) df[t] = (df[t] || 0) + 1;
  const N = agentDocs.length;
  const avgLen = agentDocs.reduce((a, d) => a + d.tokens.length, 0) / Math.max(N, 1);

  const mentioned = reg.agents.filter(a => new RegExp(`(?<![a-z0-9-])${a.name}(?![a-z0-9-])`, 'i').test(task)).map(a => a.name);

  const agentScores = agentDocs.map(({ agent, tokens }) => {
    const reasons = [];
    const bm = bm25Score(qTokens, tokens, df, N, avgLen);
    if (bm > 0) reasons.push(`bm25=${bm.toFixed(2)}`);

    let bonus = 0;
    if (mentioned.includes(agent.name)) { bonus += 10; reasons.push('nom cité +10'); }

    for (const intent of intentNames) {
      if ((INTENT_AGENTS[intent] || []).includes(agent.name)) {
        bonus += 4;
        reasons.push(`intention:${intent} +4`);
      }
    }

    for (const f of files) {
      const ext = f.slice(f.lastIndexOf('.'));
      if ((EXT_AGENTS[ext] || []).includes(agent.name)) {
        bonus += 3;
        reasons.push(`extension ${ext} +3`);
      }
    }

    // reviewers de langage adaptés au projet
    if (/react|next|component/i.test(task) && /react/.test(agent.name)) { bonus += 1.5; reasons.push('react/next +1.5'); }
    if (/typescript|\.ts\b|type/i.test(task) && /typescript/.test(agent.name)) { bonus += 1.5; reasons.push('typescript +1.5'); }

    if (profile().preferredAgents.includes(agent.name)) { bonus += 1; reasons.push('agent du profil projet +1'); }

    const ex = excludedPenalty(agent.name, `${agent.description} ${agent.name}`);
    if (ex) { bonus -= ex.penalty; reasons.push(`domaine hors projet (${ex.marker}) -${ex.penalty}`); }

    const unav = (profile().unavailableAgents && profile().unavailableAgents.agents) || {};
    let degraded = null;
    if (unav[agent.name]) {
      const pen = (profile().unavailableAgents && profile().unavailableAgents.penalty) || 5;
      bonus -= pen;
      degraded = unav[agent.name];
      reasons.push(`outils indisponibles (${degraded}) -${pen}`);
    }

    return { name: agent.name, description: agent.description, tools: agent.tools, model: agent.model,
      score: Number((bm + bonus).toFixed(2)), reasons, degraded };
  }).filter(x => x.score > 0).sort((a, b) => b.score - a.score);

  const minScore = (profile().routing && profile().routing.minScore) || 1.5;
  const selectedAgents = agentScores.filter(a => a.score >= minScore).slice(0, limit);

  // Skills : IDF sur les 314 descriptions
  const skillDocs = reg.skills.map(s => ({ skill: s, tokens: s.bodyTokens.concat(tokenize(s.description)) }));
  const sdf = {};
  for (const d of skillDocs) for (const t of uniq(d.tokens)) sdf[t] = (sdf[t] || 0) + 1;
  const sN = skillDocs.length;
  const sAvg = skillDocs.reduce((a, d) => a + d.tokens.length, 0) / Math.max(sN, 1);

  const skillsFromAgents = new Set(
    (graph.coverage ? graph.topSkillsByInDegree.map(s => s.skill) : [])
  );
  const skillMentioned = reg.skills.filter(s => new RegExp(`(?<![a-z0-9-])${s.name}(?![a-z0-9-])`, 'i').test(task)).map(s => s.name);

  // skills liés aux agents retenus (arêtes réelles)
  const skillByAgent = new Set();
  for (const a of selectedAgents) {
    const skillFile = reg.byName.agent.get(a.name);
    if (!skillFile) continue;
    for (const s of reg.skills) {
      if (new RegExp(`(?<![a-z0-9-])${s.name}(?![a-z0-9-])`, 'i').test(require('fs').readFileSync(skillFile.file, 'utf8').toLowerCase())) {
        skillByAgent.add(s.name);
      }
    }
  }

  const skillScores = skillDocs.map(({ skill, tokens }) => {
    const reasons = [];
    const bm = bm25Score(qTokens, tokens, sdf, sN, sAvg);
    if (bm > 0) reasons.push(`bm25=${bm.toFixed(2)}`);
    let bonus = 0;
    if (skillMentioned.includes(skill.name)) { bonus += 10; reasons.push('nom cité +10'); }
    if (skillByAgent.has(skill.name)) { bonus += 3; reasons.push('référencé par un agent retenu +3'); }
    for (const intent of intentNames) {
      const intentSkills = {
        test: ['tdd-workflow', 'react-testing', 'e2e-testing', 'verification-loop'],
        review: ['code-review', 'verification-loop', 'coding-standards'],
        security: ['security-review', 'security-scan'],
        build: ['nextjs-turbopack', 'typescript-patterns'],
        frontend: ['react-patterns', 'design-system', 'accessibility', 'frontend-design-direction'],
        backend: ['backend-patterns', 'api-design', 'postgres-patterns', 'prisma-patterns'],
        docs: ['context-and-decisions', 'code-tour'],
        plan: ['plan-canvas', 'context-and-decisions'],
        debug: ['agent-introspection-debugging'],
        explore: ['code-tour', 'change-impact'],
        perf: ['react-performance', 'performance-optimizer'],
        refactor: ['refactoring-patterns', 'code-simplification'],
        implement: ['tdd-workflow', 'typescript-patterns'],
      }[intent] || [];
      if (intentSkills.includes(skill.name)) { bonus += 4; reasons.push(`intention:${intent} +4`); }
    }
    if (profile().preferredSkills.includes(skill.name)) { bonus += 1; reasons.push('skill du profil projet +1'); }
    const ex = excludedPenalty(skill.name, `${skill.description} ${skill.name}`);
    if (ex) { bonus -= ex.penalty; reasons.push(`domaine hors projet (${ex.marker}) -${ex.penalty}`); }

    const hasSignal = bonus > 0;
    const weakOnly = !hasSignal && bm < ((profile().routing && profile().routing.weakBm25Threshold) || 7.5);
    if (weakOnly) return null; // aucun signal explicite et BM25 faible → bruit
    return { name: skill.name, description: skill.description, score: Number((bm + bonus).toFixed(2)), reasons };
  }).filter(Boolean).filter(x => x.score > 0).sort((a, b) => b.score - a.score);

  return {
    task,
    intents: intents.map(i => ({ intent: i.intent, hits: i.hits })),
    agents: selectedAgents,
    skills: skillScores.filter(s => s.score >= minScore).slice(0, opts.skillLimit || (profile().routing && profile().routing.skillLimit) || 8),
    mentioned: { agents: mentioned, skills: skillMentioned },
    corpus: { agents: N, skills: sN },
    files,
  };
}

/** Agents/commands officiels pour une commande ECC donnée (registre officiel). */
function forCommand(name) {
  const reg = loadRegistry();
  const cmd = reg.byName.command.get(name);
  if (!cmd) return null;
  const g = readJson(require('path').join(__dirname, '..', 'data', 'edges.json'), { edges: [] });
  const edges = g.edges.filter(e => e.from === `command:${name}`);
  return {
    command: name,
    description: cmd.description,
    official: cmd.official,
    agents: edges.filter(e => e.kind === 'invokes').map(e => e.to.replace('agent:', '')),
    skills: edges.filter(e => e.kind === 'uses-skill').map(e => e.to.replace('skill:', '')),
    edges,
  };
}

module.exports = { route, forCommand, detectIntents, INTENTS, INTENT_AGENTS, EXT_AGENTS };
