#!/usr/bin/env node
'use strict';
/**
 * arena-orch — orchestrateur multi-agents pour Arena.
 *
 * Commandes :
 *   start <tâche> [--pipeline <nom>] [--file <chemin>]...
 *   packet <run> <étape>            affiche le paquet d'exécution d'une étape
 *   record <run> <étape> ...        enregistre le résultat RÉEL d'une étape
 *   advance <run>                   exécute les étapes mécaniques (tests réels)
 *   consolidate <run>               rapport + contradictions + mémoire
 *   status <run> | list             état d'un run / liste
 *   route <tâche>                   routage seul (agents + skills)
 *   graph                           graphe de dépendances
 */
const fs = require('fs');
const path = require('path');
const { PROJECT_ROOT, readJson, writeText, rel } = require('../lib/core');
const orch = require('../lib/orchestrator');
const router = require('../lib/router');
const registry = require('../lib/registry');

const argv = process.argv.slice(2);
const cmd = argv[0];

function flags(args) {
  const out = { _: [] };
  for (let i = 0; i < args.length; i += 1) {
    const a = args[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const next = args[i + 1];
      if (next !== undefined && !next.startsWith('--')) { out[key] = next; i += 1; }
      else out[key] = true;
    } else out._.push(a);
  }
  return out;
}

function usage() {
  console.log(`arena-orch — orchestrateur ECC/Arena

  node .arena/scripts/arena-orch.js start "<tâche>" [--pipeline feature|bugfix|review|security|docs] [--file src/x.ts]
  node .arena/scripts/arena-orch.js packet <run> <étape>
  node .arena/scripts/arena-orch.js record --run <run> --step <étape> --status done --verdict OK --summary "..." [--artifact fichier]
  node .arena/scripts/arena-orch.js advance <run>
  node .arena/scripts/arena-orch.js consolidate <run> [--no-memory]
  node .arena/scripts/arena-orch.js status <run> | list
  node .arena/scripts/arena-orch.js route "<tâche>"
  node .arena/scripts/arena-orch.js graph [--rebuild]`);
}

if (!cmd) { usage(); process.exit(0); }

if (cmd === 'start') {
  const f = flags(argv.slice(1));
  const task = f._.join(' ').trim();
  if (!task) { console.error('tâche manquante'); process.exit(1); }
  const files = f.file ? (Array.isArray(f.file) ? f.file : [f.file]) : [];
  const run = orch.start(task, { pipeline: f.pipeline, files });
  console.log(`Run créé : ${run.id}`);
  console.log(`Pipeline : ${run.pipeline} — ${run.pipelineDescription}`);
  console.log(`Sensible sécurité : ${run.securitySensitive ? 'oui' : 'non'}`);
  console.log('');
  console.log('Routage :');
  for (const a of run.routing.agents.slice(0, 6)) console.log(`  agent ${a.name} (${a.score}) — ${a.reasons.join('; ')}`);
  for (const s of run.routing.skills.slice(0, 6)) console.log(`  skill ${s.name} (${s.score})`);
  console.log('');
  console.log('Étapes :');
  for (const s of run.steps) {
    console.log(`  ${s.id.padEnd(12)} ${String(s.status).padEnd(8)} ${s.mode.padEnd(10)} ${s.agent || '—'}${s.packetFile ? `  → ${s.packetFile}` : ''}`);
  }
  console.log(`\nPaquets : .arena/runs/${run.id}/packets/`);
  console.log(`Suite : node .arena/scripts/arena-orch.js packet ${run.id} <étape>`);
  process.exit(0);
}

if (cmd === 'packet') {
  const [runId, stepId] = argv.slice(1);
  const run = orch.readRun(runId);
  if (!run) { console.error(`run inconnu: ${runId}`); process.exit(1); }
  const step = run.steps.find(s => s.id === stepId);
  if (!step) { console.error(`étape inconnue: ${stepId}`); process.exit(1); }
  if (!step.packetFile) {
    console.error(`étape ${stepId} n'a pas de paquet (mode ${step.mode}, statut ${step.status})`);
    if (step.skipReason) console.error(`raison : ${step.skipReason}`);
    process.exit(1);
  }
  process.stdout.write(fs.readFileSync(path.join(PROJECT_ROOT, step.packetFile), 'utf8'));
  process.exit(0);
}

if (cmd === 'record') {
  const f = flags(argv.slice(1));
  const runId = f.run || f._[0];
  const stepId = f.step || f._[1];
  if (!runId || !stepId) { usage(); process.exit(1); }
  const findings = f.finding ? (Array.isArray(f.finding) ? f.finding : [f.finding]) : [];
  const limits = f.limit ? (Array.isArray(f.limit) ? f.limit : [f.limit]) : [];
  try {
    const run = orch.recordStep(runId, stepId, {
      status: f.status || 'done',
      verdict: f.verdict || null,
      summary: f.summary || '',
      findings, limits,
      artifact: f.artifact || null,
      notes: f.notes || null,
      durationMs: f.duration ? Number(f.duration) : null,
    });
    const step = run.steps.find(s => s.id === stepId);
    console.log(`✅ étape ${stepId} → ${step.status}${step.verdict ? ` (verdict ${step.verdict})` : ''}`);
    if (step.artifact) console.log(`   artefact : ${step.artifact} (sha256 ${String(step.artifactHash).slice(0, 16)}…)`);
    console.log(`   étapes restantes : ${run.steps.filter(s => s.status === 'pending').map(s => s.id).join(', ') || 'aucune'}`);
    if (run.contradictions.length) {
      console.log(`⚠️  ${run.contradictions.length} contradiction(s) :`);
      for (const c of run.contradictions) console.log(`   - ${c.kind} ${c.between.join('/')} : ${c.detail}`);
    }
    process.exit(0);
  } catch (e) {
    console.error(`❌ ${e.message}`);
    process.exit(1);
  }
}

if (cmd === 'advance') {
  const runId = argv[1];
  try {
    const run = orch.advanceMechanical(runId);
    for (const s of run.steps) {
      if (s.mode === 'mechanical') {
        console.log(`${s.id} : ${s.status} — ${s.resultSummary || ''}`);
        if (s.detail && s.detail.commands) {
          for (const c of s.detail.commands) console.log(`   ${c.status.padEnd(8)} ${c.cmd} (exit ${c.exitCode}, ${c.durationMs} ms)`);
          for (const c of s.detail.staticChecks || []) console.log(`   ${String(c.status).padEnd(8)} ${c.check} — ${c.detail}`);
        }
      }
    }
    process.exit(0);
  } catch (e) {
    console.error(`❌ ${e.message}`);
    process.exit(1);
  }
}

if (cmd === 'consolidate') {
  const f = flags(argv.slice(1));
  const runId = f._[0];
  try {
    const res = orch.consolidate(runId, { saveMemory: !f['no-memory'] });
    console.log(`Verdict global : ${res.globalVerdict}`);
    console.log(`Rapport        : ${rel(res.reportPath)}`);
    if (res.memory) {
      if (res.memory.saved) console.log(`Mémoire        : ${res.memory.id} (${res.memory.path})`);
      else console.log(`Mémoire        : non enregistrée — ${res.memory.validation.verdict} : ${res.memory.validation.reason}`);
    }
    process.exit(0);
  } catch (e) {
    console.error(`❌ ${e.message}`);
    process.exit(1);
  }
}

if (cmd === 'status') {
  const run = orch.readRun(argv[1]);
  if (!run) { console.error('run inconnu'); process.exit(1); }
  console.log(`Run ${run.id} — ${run.pipeline} — ${run.status}`);
  console.log(`Tâche : ${run.task}`);
  for (const s of run.steps) {
    console.log(`  ${s.id.padEnd(12)} ${String(s.status).padEnd(9)} ${s.verdict || ''} ${s.artifact || ''}`);
  }
  if (run.contradictions.length) {
    console.log('Contradictions :');
    for (const c of run.contradictions) console.log(`  - ${c.kind} ${c.between.join('/')}: ${c.detail}`);
  }
  if (run.consolidation) console.log(`Consolidation : ${run.consolidation.globalVerdict} → ${run.consolidation.report}`);
  process.exit(0);
}

if (cmd === 'list') {
  const runs = orch.listRuns();
  if (!runs.length) { console.log('(aucun run)'); process.exit(0); }
  for (const r of runs) console.log(`${r.id}  ${String(r.status).padEnd(24)} ${r.pipeline.padEnd(9)} ${r.task.slice(0, 60)}`);
  process.exit(0);
}

if (cmd === 'route') {
  const task = argv.slice(1).join(' ');
  const r = router.route(task, {});
  console.log(`Intentions : ${r.intents.map(i => i.intent).join(', ') || 'aucune'}`);
  console.log('\nAgents :');
  for (const a of r.agents) console.log(`  ${a.name.padEnd(24)} ${String(a.score).padStart(6)}  ${a.reasons.join('; ')}`);
  console.log('\nSkills :');
  for (const s of r.skills) console.log(`  ${s.name.padEnd(28)} ${String(s.score).padStart(6)}  ${s.reasons.join('; ')}`);
  process.exit(0);
}

if (cmd === 'graph') {
  const f = flags(argv.slice(1));
  const g = f.rebuild ? registry.buildGraph() : (registry.loadGraph() || registry.buildGraph());
  console.log(JSON.stringify(g, null, 2));
  process.exit(0);
}

usage();
process.exit(1);
