'use strict';
/**
 * Orchestrateur central Arena.
 *
 * RÔLE HONNÊTE : ce moteur n'exécute pas les agents ECC lui-même (impossible :
 * Arena n'a pas d'outil de sous-agent, et ce processus n'est pas un modèle IA).
 * Il exécute ce qui EST exécutable, et organise le reste de façon vérifiable :
 *
 *   1. ROUTAGE      → sélection explicable des agents/skills (router.js)
 *   2. PLAN         → pipeline du type de tâche, avec gates
 *   3. PAQUETS      → pour chaque étape agentique, un prompt complet (agent +
 *                     skills + contexte projet + mémoire + règles d'outils)
 *   4. EXÉCUTION    → l'agent Arena exécute le paquet et enregistre son résultat
 *                     via `arena-orch.js record` (statut + artefacts + résumé)
 *   5. VÉRIFICATION → étape mécanique : tests réels, scan secrets/console, git
 *   6. CONTRÔLES    → doublons, contradictions mémoire, cohérence entre étapes,
 *                     demande de vérification indépendante si contradiction
 *   7. CONSOLIDATION→ rapport final + mémoire (décisions, leçons)
 *
 * Toute étape non exécutée reste `pending` : aucun succès n'est inventé.
 */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const {
  PROJECT_ROOT, readJson, writeJson, writeText, nowIso, sha256, tokenize, uniq, rel,
} = require('./core');
const registry = require('./registry');
const router = require('./router');
const memory = require('./memory');


const ARENA = path.join(PROJECT_ROOT, '.arena');
const RUNS_DIR = path.join(ARENA, 'runs');
const DATA = path.join(ARENA, 'data');

/** Tag ECC : minuscules ASCII, chiffres, tirets (pas d'accents, pas d'espaces). */
function slugify(value) {
  return String(value || '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'inconnu';
}

const SECURITY_SENSITIVE = /(auth|token|session|secret|password|api\/|route|middleware|sql|database|supabase|payment|paiement|reservation|contact|signature|admin)/i;

function loadPipelines() {
  return readJson(path.join(ARENA, 'workflows', 'pipelines.json'), { pipelines: {}, verification: { commands: [], staticChecks: [] } });
}

function runPath(id) {
  return path.join(RUNS_DIR, id, 'run.json');
}

function readRun(id) {
  return readJson(runPath(id), null);
}

function writeRun(run) {
  run.updatedAt = nowIso();
  writeJson(runPath(run.id), run);
  return run;
}

function newRunId() {
  const stamp = new Date().toISOString().replace(/[-:.TZ]/g, '').slice(0, 14);
  return `run_${stamp}_${Math.random().toString(36).slice(2, 6)}`;
}

/** Choix du pipeline selon la tâche (heuristique explicite). */
function choosePipeline(task, intentHint) {
  if (intentHint && loadPipelines().pipelines[intentHint]) return intentHint;
  const t = task.toLowerCase();
  if (/(securite|sécurité|security|faille|vulnerabil|owasp|secret|injection|xss)/.test(t)) return 'security';
  if (/(revois|revoir|review|relis|audit)/.test(t) && !/(implemente|ajoute|crée|creer)/.test(t)) return 'review';
  if (/(documente|documentation|readme|guide)/.test(t)) return 'docs';
  if (/(bug|fix|corrige|corriger|plante|crash|regression|régression|erreur)/.test(t)) return 'bugfix';
  return 'feature';
}

/**
 * Contexte projet borné : extraits réels (README, AGENTS.md, structure).
 * Aucune invention : les fichiers absents sont signalés comme absents.
 */
function projectContext() {
  const files = ['AGENTS.md', 'README.md', 'package.json', 'next.config.mjs'];
  const parts = [];
  for (const f of files) {
    const full = path.join(PROJECT_ROOT, f);
    if (!fs.existsSync(full)) { parts.push(`### ${f}\n(absente)`); continue; }
    const text = fs.readFileSync(full, 'utf8');
    parts.push(`### ${f}\n\`\`\`\n${text.slice(0, f === 'package.json' ? 1200 : 1600)}\n\`\`\``);
  }
  const src = path.join(PROJECT_ROOT, 'src');
  if (fs.existsSync(src)) {
    const dirs = fs.readdirSync(src, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name);
    parts.push(`### structure src/\n${dirs.join(', ')}`);
  }
  return parts.join('\n\n');
}

function memoryContext(task, limit = 4) {
  try {
    const r = memory.search(task, { limit });
    if (!r.results.length) return '(aucune mémoire pertinente)';
    return r.results.map(m => `- [${m.kind}] ${m.title} (score ${m.score})\n  ${m.excerpt}`).join('\n');
  } catch (e) {
    return `(recherche mémoire indisponible: ${e.message})`;
  }
}

function readSkillExcerpt(name, max = 1400) {
  const full = path.join(PROJECT_ROOT, '.claude', 'skills', name, 'SKILL.md');
  if (!fs.existsSync(full)) return `(skill ${name} introuvable)`;
  return fs.readFileSync(full, 'utf8').slice(0, max);
}

function readAgentBody(name) {
  const full = path.join(PROJECT_ROOT, '.claude', 'agents', `${name}.md`);
  if (!fs.existsSync(full)) return { body: `(agent ${name} introuvable)`, tools: [] };
  const text = fs.readFileSync(full, 'utf8');
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(text);
  const fm = m ? m[1] : '';
  const toolsLine = (/^tools:\s*(.+)$/m.exec(fm) || [, ''])[1];
  return { body: (m ? m[2] : text).slice(0, 4000), tools: toolsLine.split(',').map(t => t.trim()).filter(Boolean) };
}

const TOOL_HINTS = {
  Read: 'read_file', Grep: 'bash (rg)', Glob: 'bash (find)', Bash: 'bash',
  Write: 'write_file', Edit: 'edit_file', WebFetch: 'fetch_page', WebSearch: 'web_search',
};

/** Construit le paquet d'exécution d'une étape agentique. */
function buildStepPacket(run, step) {
  const agent = step.agent;
  const { body, tools } = readAgentBody(agent);
  const unmapped = tools.filter(t => !TOOL_HINTS[t]);
  const toolMap = tools.map(t => `- ${t} → ${TOOL_HINTS[t] || '(non mappé : voir .arena/agents/tool-map.json)'}`);

  const skills = (step.skills || []).map(s => `\n#### Skill « ${s} »\n${readSkillExcerpt(s)}\n`).join('');

  const previous = run.steps
    .filter(s => s.status === 'done' && s.result)
    .map(s => `- ${s.id} (${s.agent || 'mécanique'}) → ${s.resultSummary || '(sans résumé)'}`)
    .join('\n') || '(aucune étape terminée)';

  const prompt = [
    `# ÉTAPE ORCHESTRÉE — ${run.id} / ${step.id}`,
    '',
    `**Tâche utilisateur :** ${run.task}`,
    `**Agent ECC :** \`${agent}\``,
    `**Pipeline :** ${run.pipeline} · **Étape ${run.steps.indexOf(step) + 1}/${run.steps.length}**`,
    '',
    '## Règles de l’orchestrateur (impératives)',
    '- Tu exécutes CETTE étape uniquement. Ne prétends pas exécuter les étapes suivantes.',
    '- N’invente aucun résultat de test ni de commande : tu peux les exécuter avec `bash`, et tu rapportes la sortie réelle.',
    '- Si une action est hors de tes moyens (droits, réseau, outil absent), écris-le explicitement dans le compte rendu.',
    '- Produis un compte rendu structuré, puis il sera enregistré via `node .arena/scripts/arena-orch.js record`.',
    '',
    '## Outils disponibles (mapping Arena)',
    ...toolMap,
    unmapped.length ? `\n⚠️ Outils non mappés dans Arena : ${unmapped.join(', ')}` : '',
    '',
    '## Contexte mémoire (extraits du vault ECC)',
    run.memoryContext,
    '',
    '## Contexte projet (borné)',
    run.projectContext,
    '',
    '## Étapes déjà terminées',
    previous,
    '',
    `## Instructions de l’agent (source : .claude/agents/${agent}.md)`,
    body,
    skills,
    '',
    '## Livrable attendu',
    `- Un compte rendu en Markdown (constats, preuves, actions effectuées, limites).`,
    `- Un verdict explicite : OK / À CORRIGER / BLOQUÉ, avec justification.`,
    `- Enregistrement : \`node .arena/scripts/arena-orch.js record --run ${run.id} --step ${step.id} --status done --summary "<résumé>" --artifact <fichier>\``,
  ].filter(Boolean).join('\n');

  return { prompt, tools, unmappedTools: unmapped };
}

/** Étape mécanique : exécute réellement vérifications et commandes. */
function runMechanicalVerification(run, step) {
  const cfg = loadPipelines().verification || { commands: [], staticChecks: [] };
  const results = [];

  for (const c of cfg.commands || []) {
    const started = Date.now();
    const r = spawnSync(c.cmd, c.args, {
      cwd: PROJECT_ROOT, encoding: 'utf8', timeout: c.timeoutMs || 120000,
    });
    const out = `${r.stdout || ''}${r.stderr || ''}`.trim();
    let status = 'pass';
    if (r.error && r.error.code === 'ENOENT') status = 'skipped';
    else if (r.status !== 0) status = 'fail';
    results.push({
      id: c.id, cmd: `${c.cmd} ${c.args.join(' ')}`, status,
      exitCode: r.status, durationMs: Date.now() - started,
      tail: out.split('\n').slice(-6).join('\n'),
    });
  }

  // Contrôles statiques réels
  const staticResults = [];
  if ((cfg.staticChecks || []).includes('secrets')) {
    const g = spawnSync('git', ['grep', '-nIE', 'sk-[A-Za-z0-9]{20,}|ghp_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY-----', '--', 'src', 'scripts'], { cwd: PROJECT_ROOT, encoding: 'utf8' });
    staticResults.push({ check: 'secrets', status: g.stdout && g.stdout.trim() ? 'fail' : 'pass', detail: (g.stdout || '').trim().split('\n').slice(0, 5).join('\n') });
  }
  if ((cfg.staticChecks || []).includes('console-log')) {
    const g = spawnSync('git', ['grep', '-nIE', 'console\\.(log|debug)\\(', '--', 'src'], { cwd: PROJECT_ROOT, encoding: 'utf8' });
    const lines = (g.stdout || '').trim().split('\n').filter(Boolean);
    staticResults.push({ check: 'console-log', status: lines.length ? 'warn' : 'pass', detail: `${lines.length} occurrence(s)`, samples: lines.slice(0, 5) });
  }
  if ((cfg.staticChecks || []).includes('missing-skill-md')) {
    const reg = registry.loadRegistry();
    const missing = reg.skills.filter(s => !s.hasSkillMd).map(s => s.name);
    staticResults.push({ check: 'missing-skill-md', status: missing.length ? 'fail' : 'pass', detail: `${missing.length} skill(s) sans SKILL.md`, samples: missing.slice(0, 5) });
  }

  const failed = results.filter(r => r.status === 'fail');
  const artifact = {
    at: nowIso(), commands: results, staticChecks: staticResults,
    verdict: failed.length ? 'FAIL' : 'PASS',
  };
  const dir = path.join(RUNS_DIR, run.id, 'artifacts');
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `${step.id}.json`);
  writeJson(file, artifact);

  return {
    status: 'done',
    artifact: rel(file),
    hash: sha256(JSON.stringify(artifact)),
    summary: `${artifact.verdict} — ${results.filter(r => r.status === 'pass').length}/${results.length} commandes OK, ${staticResults.filter(s => s.status !== 'pass').length} alerte(s) statique(s)`,
    detail: artifact,
  };
}

/**
 * Verdicts normalisés. Deux verdicts ne sont « opposés » que s'ils expriment
 * des jugements CONTRADICTOIRES sur le même objet. « À CORRIGER » et « BLOQUÉ »
 * vont dans le même sens (problème constaté) : ce n'est pas une divergence.
 */
const VERDICT_CLASS = [
  { re: /^OK$|^PASS$|^APPROVE$/i, cls: 'positive' },
  { re: /^À CORRIGER$|^CHANGES_REQUESTED$|^FAIL$/i, cls: 'negative' },
  { re: /^BLOQUÉ$|^BLOCKED$/i, cls: 'blocked' },
  { re: /^INCOMPLET$|^PENDING$/i, cls: 'incomplete' },
];

function verdictClass(v) {
  if (!v) return null;
  const hit = VERDICT_CLASS.find(x => x.re.test(String(v).trim()));
  return hit ? hit.cls : 'unknown';
}

/** Analyse des contradictions entre comptes rendus d'étapes. */
/** Aligne le drapeau `judgment` des findings sur la définition des étapes.
 *  Nécessaire pour les runs créés avant l'ajout du champ. */
function syncFindings(run) {
  for (const f of run.findings || []) {
    const step = run.steps.find(s => s.id === f.step);
    f.judgment = step ? Boolean(step.judgment) : false;
  }
  return run;
}

function crossCheck(findings) {
  // IMPORTANT : on ne compare que des étapes qui PORTENT UN JUGEMENT sur le même
  // objet (review, security, cross-check). Comparer un plan à une implémentation
  // n'a pas de sens : leurs verdicts portent sur des artefacts différents.
  // (Correction d'un faux positif observé sur run_20261113230005_367b.)
  const out = [];
  const judged = findings.filter(f => f.judgment !== false);
  for (let i = 0; i < judged.length; i += 1) {
    for (let j = i + 1; j < judged.length; j += 1) {
      const a = judged[i];
      const b = judged[j];
      if (!a.summary || !b.summary) continue;
      const ta = uniq(tokenize(`${a.summary} ${(a.findings || []).join(' ')}`));
      const tb = uniq(tokenize(`${b.summary} ${(b.findings || []).join(' ')}`));
      const inter = ta.filter(t => tb.includes(t));
      const un = new Set([...ta, ...tb]).size;
      const jac = un ? inter.length / un : 0;
      const ca = verdictClass(a.verdict);
      const cb = verdictClass(b.verdict);
      const OPPOSED = (x, y) => (x === 'positive' && ['negative', 'blocked'].includes(y))
        || (y === 'positive' && ['negative', 'blocked'].includes(x));
      if (ca && cb && OPPOSED(ca, cb)) {
        out.push({
          kind: 'verdict-divergence', between: [a.step, b.step],
          detail: `verdicts opposés (${ca} vs ${cb}) : ${a.step}=${a.verdict} / ${b.step}=${b.verdict}`,
          requiresIndependentCheck: true,
        });
      }
      if (jac > 0.55) {
        out.push({
          kind: 'possible-redundancy', between: [a.step, b.step],
          detail: `recouvrement de constats élevé (${jac.toFixed(2)}) : vérification non indépendante`,
          requiresIndependentCheck: true,
        });
      }
    }
  }
  return out;
}

/**
 * Crée un run orchestré : route, planifie, prépare les paquets.
 */
function start(task, options = {}) {
  fs.mkdirSync(path.join(RUNS_DIR), { recursive: true });
  const pipelineName = choosePipeline(task, options.pipeline);
  const pipelines = loadPipelines();
  const pipeline = pipelines.pipelines[pipelineName];
  if (!pipeline) throw new Error(`pipeline inconnu: ${pipelineName}`);

  const routing = router.route(task, { files: options.files || [] });
  const securitySensitive = SECURITY_SENSITIVE.test(`${task} ${(options.files || []).join(' ')}`);

  const run = {
    id: newRunId(),
    task,
    pipeline: pipelineName,
    pipelineDescription: pipeline.description,
    createdAt: nowIso(),
    updatedAt: nowIso(),
    status: 'running',
    securitySensitive,
    routing: {
      intents: routing.intents,
      agents: routing.agents.map(a => ({ name: a.name, score: a.score, reasons: a.reasons })),
      skills: routing.skills.map(s => ({ name: s.name, score: s.score, reasons: s.reasons })),
    },
    memoryContext: memoryContext(task),
    projectContext: projectContext(),
    steps: [],
    findings: [],
    contradictions: [],
    consolidation: null,
  };

  for (const s of pipeline.steps) {
    if (s.optionalUnless === 'securitySensitive' && !securitySensitive) {
      run.steps.push({
        id: s.id, agent: s.agent, skills: s.skills || [], mode: s.mode,
        status: 'skipped', skipReason: 'tâche non jugée sensible à la sécurité',
        produces: s.produces, gate: Boolean(s.gate), judgment: Boolean(s.judgment),
      });
      continue;
    }
    run.steps.push({
      id: s.id, agent: s.agent, skills: s.skills || [], mode: s.mode,
      status: 'pending', produces: s.produces, gate: Boolean(s.gate),
      judgment: Boolean(s.judgment),
      independentOf: s.independentOf || [],
      packet: null,
    });
  }

  // Paquets pour les étapes agentiques
  for (const step of run.steps) {
    if (step.mode === 'agentic' && step.agent) {
      const packet = buildStepPacket(run, step);
      step.packet = {
        tools: packet.tools, unmappedTools: packet.unmappedTools,
        bytes: Buffer.byteLength(packet.prompt),
      };
      const dir = path.join(RUNS_DIR, run.id, 'packets');
      fs.mkdirSync(dir, { recursive: true });
      writeText(path.join(dir, `${step.id}.md`), packet.prompt);
      step.packetFile = rel(path.join(dir, `${step.id}.md`));
    }
  }

  writeRun(run);
  return run;
}

/** Enregistre le résultat réel d'une étape (appelé par l'agent après exécution). */
function recordStep(runId, stepId, input) {
  const run = readRun(runId);
  if (!run) throw new Error(`run inconnu: ${runId}`);
  const step = run.steps.find(s => s.id === stepId);
  if (!step) throw new Error(`étape inconnue: ${stepId}`);

  const artifactDir = path.join(RUNS_DIR, run.id, 'artifacts');
  fs.mkdirSync(artifactDir, { recursive: true });

  let artifactPath = null;
  let hash = null;
  if (input.artifact) {
    const src = path.isAbsolute(input.artifact) ? input.artifact : path.join(PROJECT_ROOT, input.artifact);
    if (!fs.existsSync(src)) throw new Error(`artefact introuvable: ${input.artifact}`);
    const content = fs.readFileSync(src);
    hash = sha256(content);
    artifactPath = rel(src);
    step.artifactHash = hash;
  }

  step.status = input.status || 'done';
  step.verdict = input.verdict || null;
  step.resultSummary = input.summary || '';
  step.findings = input.findings || [];
  step.limits = input.limits || [];
  step.completedAt = nowIso();
  step.durationMs = input.durationMs || null;
  if (artifactPath) step.artifact = artifactPath;
  if (input.notes) step.notes = String(input.notes).slice(0, 4000);

  run.findings.push({
    step: step.id, agent: step.agent, summary: step.resultSummary,
    verdict: step.verdict, findings: step.findings,
    judgment: Boolean(step.judgment),
  });

  syncFindings(run);
  run.contradictions = crossCheck(run.findings);
  writeRun(run);
  return run;
}

/** Exécute les étapes mécaniques qui restent. */
function advanceMechanical(runId) {
  const run = readRun(runId);
  if (!run) throw new Error(`run inconnu: ${runId}`);
  for (const step of run.steps) {
    if (step.mode === 'mechanical' && step.status === 'pending') {
      const res = runMechanicalVerification(run, step);
      step.status = res.status;
      step.artifact = res.artifact;
      step.artifactHash = res.hash;
      step.resultSummary = res.summary;
      step.completedAt = nowIso();
      step.detail = res.detail;
      run.findings.push({ step: step.id, agent: null, summary: res.summary, verdict: res.detail.verdict, findings: [], judgment: true });
    }
  }
  syncFindings(run);
  run.contradictions = crossCheck(run.findings);
  writeRun(run);
  return run;
}

/**
 * Consolide : calcule l'état réel (ce qui est fait, ce qui manque),
 * les contradictions, et écrit le rapport + la mémoire.
 */
function consolidate(runId, options = {}) {
  const run = readRun(runId);
  if (!run) throw new Error(`run inconnu: ${runId}`);

  const done = run.steps.filter(s => s.status === 'done');
  const pending = run.steps.filter(s => s.status === 'pending');
  const skipped = run.steps.filter(s => s.status === 'skipped');
  const failed = run.steps.filter(s => s.status === 'failed');
  const verdicts = done.map(s => s.verdict).filter(Boolean);
  const blocker = verdicts.some(v => /À CORRIGER|BLOQUÉ|FAIL|CHANGES_REQUESTED/i.test(v))
    || (run.steps.find(s => s.id === 'verify') || {}).detail?.verdict === 'FAIL';

  const lines = [];
  lines.push(`# Rapport d’orchestration — ${run.id}`);
  lines.push('');
  lines.push(`**Tâche :** ${run.task}`);
  lines.push(`**Pipeline :** ${run.pipeline} (${run.pipelineDescription})`);
  lines.push(`**Créé :** ${run.createdAt} · **Consolidé :** ${nowIso()}`);
  lines.push('');
  lines.push('## 1. Routage');
  lines.push(`Intentions détectées : ${run.routing.intents.map(i => `${i.intent} (${i.hits.join(', ')})`).join(' · ') || 'aucune'}`);
  lines.push('');
  lines.push('| Agent | Score | Justification |');
  lines.push('|---|---|---|');
  for (const a of run.routing.agents.slice(0, 8)) {
    lines.push(`| \`${a.name}\` | ${a.score} | ${a.reasons.join(' ; ')} |`);
  }
  lines.push('');
  lines.push('| Skill | Score |');
  lines.push('|---|---|');
  for (const s of run.routing.skills.slice(0, 8)) {
    lines.push(`| \`${s.name}\` | ${s.score} |`);
  }
  lines.push('');
  lines.push('## 2. Exécution réelle');
  lines.push('| Étape | Agent | Mode | Statut | Verdict | Preuve |');
  lines.push('|---|---|---|---|---|---|');
  for (const s of run.steps) {
    lines.push(`| ${s.id} | ${s.agent || '— (mécanique)'} | ${s.mode} | **${s.status}** | ${s.verdict || '—'} | ${s.artifact ? `\`${s.artifact}\`${s.artifactHash ? ` (sha256 ${s.artifactHash.slice(0, 12)}…)` : ''}` : '—'} |`);
  }
  lines.push('');
  if (pending.length) {
    lines.push(`> ⚠️ **${pending.length} étape(s) encore en attente** : ${pending.map(s => s.id).join(', ')}.`);
    lines.push('> Ces étapes n’ont PAS été exécutées : aucun résultat n’est revendiqué pour elles.');
    lines.push('');
  }
  if (skipped.length) {
    lines.push(`Étapes ignorées : ${skipped.map(s => `${s.id} (${s.skipReason})`).join(' ; ')}`);
    lines.push('');
  }
  if (failed.length) {
    lines.push(`Étapes en échec : ${failed.map(s => s.id).join(', ')}`);
    lines.push('');
  }

  lines.push('## 3. Vérification mécanique');
  const verify = run.steps.find(s => s.detail && s.detail.commands);
  if (verify) {
    lines.push('| Commande | Statut | Code | Durée |');
    lines.push('|---|---|---|---|');
    for (const c of verify.detail.commands) {
      lines.push(`| \`${c.cmd}\` | ${c.status} | ${c.exitCode} | ${c.durationMs} ms |`);
    }
    lines.push('');
    for (const c of verify.detail.staticChecks || []) {
      lines.push(`- ${c.check}: **${c.status}** — ${c.detail}`);
    }
  } else {
    lines.push('(étape de vérification non exécutée)');
  }
  lines.push('');
  lines.push('## 4. Contradictions et vérifications indépendantes');
  if (!run.contradictions.length) lines.push('Aucune contradiction détectée entre les comptes rendus.');
  else {
    for (const c of run.contradictions) {
      lines.push(`- **${c.kind}** entre ${c.between.join(' et ')} — ${c.detail}${c.requiresIndependentCheck ? ' → **vérification indépendante requise**' : ''}`);
    }
  }
  lines.push('');
  lines.push('## 5. Verdict global');
  const globalVerdict = failed.length || blocker ? 'À CORRIGER' : (pending.length ? 'INCOMPLET' : 'OK');
  lines.push(`**${globalVerdict}**`);
  if (globalVerdict !== 'OK') {
    lines.push('');
    if (pending.length) lines.push(`- ${pending.length} étape(s) agentique(s) non exécutée(s) : le moteur ne peut pas les produire lui-même.`);
    if (blocker) lines.push('- Au moins un verdict d’étape ou la vérification mécanique demande une correction.');
    if (run.contradictions.length) lines.push('- Contradiction(s) détectée(s) : une vérification indépendante est demandée avant de conclure.');
  }

  const reportPath = path.join(RUNS_DIR, run.id, 'REPORT.md');
  writeText(reportPath, lines.join('\n'));

  run.status = globalVerdict === 'OK' ? 'consolidated-ok' : 'consolidated-incomplete';
  run.consolidation = {
    at: nowIso(),
    globalVerdict,
    report: rel(reportPath),
    counts: { done: done.length, pending: pending.length, skipped: skipped.length, failed: failed.length },
    contradictions: run.contradictions.length,
  };
  writeRun(run);

  // Mémoire : on sauvegarde un fait vérifiable, pas une conclusion inventée.
  let memoryResult = null;
  if (options.saveMemory !== false) {
    const knowledge = {
      title: `Orchestration ${run.pipeline} — ${run.task.slice(0, 80)}`,
      body: [
        `Run ${run.id} (${run.createdAt}).`,
        `Pipeline: ${run.pipeline}. Verdict global: ${globalVerdict}.`,
        `Étapes: ${done.length} terminées, ${pending.length} en attente, ${skipped.length} ignorées, ${failed.length} en échec.`,
        `Rapport: ${rel(reportPath)}.`,
        run.routing.agents.length ? `Agents routés: ${run.routing.agents.slice(0, 5).map(a => a.name).join(', ')}.` : '',
        run.contradictions.length ? `Contradictions: ${run.contradictions.map(c => c.kind).join(', ')}.` : 'Aucune contradiction détectée.',
      ].filter(Boolean).join('\n'),
      kind: 'context',
      scope: 'project',
      tags: ['orchestration', run.pipeline, slugify(globalVerdict)],
    };
    memoryResult = memory.saveKnowledge(knowledge, {});
  }
  run.memory = memoryResult;
  writeRun(run);

  return { run, reportPath, globalVerdict, memory: memoryResult };
}

function listRuns() {
  if (!fs.existsSync(RUNS_DIR)) return [];
  return fs.readdirSync(RUNS_DIR)
    .filter(d => fs.existsSync(runPath(d)))
    .map(d => {
      const r = readJson(runPath(d), null);
      if (!r) return null;
      return {
        id: r.id, task: r.task, pipeline: r.pipeline, status: r.status,
        createdAt: r.createdAt,
        steps: r.steps.map(s => `${s.id}:${s.status}`).join(' '),
      };
    })
    .filter(Boolean)
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

module.exports = {
  RUNS_DIR,
  start,
  recordStep,
  advanceMechanical,
  consolidate,
  readRun,
  writeRun,
  listRuns,
  choosePipeline,
  buildStepPacket,
  crossCheck,
  runMechanicalVerification,
};
