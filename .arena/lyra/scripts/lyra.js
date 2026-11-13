#!/usr/bin/env node
'use strict';
/**
 * lyra — CLI de la couche cognitive LYRA (au-dessus d'ECC et de l'orchestrateur).
 *
 * Ce n'est pas un agent. C'est un ensemble de procédures déterministes qui
 * structurent, tracent et vérifient ce que l'agent Arena fait.
 *
 * Usage : node .arena/scripts/lyra.js <commande> …
 *   (aussi : node .arena/lyra/scripts/lyra.js)
 */
const path = require('path');
const fs = require('fs');
const ROOT = path.resolve(__dirname, '..', '..', '..');

const mission = require('../lib/mission');
const decisions = require('../lib/decisions');
const trust = require('../lib/trust');
const council = require('../lib/council');
const procedural = require('../lib/procedural');
const ledger = require('../lib/ledger');
const context = require('../lib/context');
const memory = require('../../lib/memory');
const orchestrator = require('../../lib/orchestrator');

const argv = process.argv.slice(2);
const cmd = argv[0];

const REPEATABLE = new Set(['criterion', 'rejected', 'evidence']);

function parse(args) {
  const out = { _: [] };
  for (let i = 0; i < args.length; i += 1) {
    const a = args[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const next = args[i + 1];
      const value = (next !== undefined && !next.startsWith('--')) ? (i += 1, next) : true;
      if (REPEATABLE.has(key)) {
        if (!Array.isArray(out[key])) out[key] = [];
        out[key].push(value);
      } else {
        out[key] = value;
      }
    } else out._.push(a);
  }
  return out;
}

function json(f) { return Boolean(f.json); }
function out(obj, f) {
  if (json(f)) console.log(JSON.stringify(obj, null, 2));
  else console.log(typeof obj === 'string' ? obj : JSON.stringify(obj, null, 2));
}

function usage() {
  console.log(`LYRA — couche cognitive au-dessus d'ECC (structure, trace, vérifie — n'exécute pas d'agent)

OBJECTIFS / MISSIONS
  lyra mission create "<but>" --criterion "<critère>" [--criterion ...] [--notes "…"]
  lyra mission list [--all] [--json]
  lyra mission show <id> [--json]
  lyra mission task <mission> <tâche> <todo|doing|blocked|done|verified> [--evidence "…"]
  lyra mission link-run <mission> <run>
  lyra mission resume [<id>] [--json]        état restituable à une nouvelle session

CONTEXTE
  lyra context "<tâche>" [--mission <id>] [--budget 8000] [--json]

MÉMOIRE STRUCTURÉE
  lyra memory doctor [--json]                 bijection fiches ↔ vault
  lyra memory card <id> --source "<agent:…>" [--run <run>] [--confidence 0.6] [--expires <ISO>]
  lyra memory corroborate <id> --source "<autre source>"
  lyra memory refute <id> --reason "…"
  lyra memory expire                             applique les échéances
  lyra memory save --title "…" --body "…" --kind fact --source "<agent:…>" [--confidence 0.5]
                                                  écrit dans le vault ECC + crée la fiche

DÉCISIONS
  lyra decision open --topic "…" --choice "…" --rationale "…" --rejected "a" --rejected "b" \\
                     --source "<agent>" [--confidence 0.7] [--supersedes <id>]
  lyra decision list [--status active] [--json]
  lyra decision conflicts
  lyra decision revert <id> --reason "…"

CONSEIL CONTRADICTOIRE
  lyra council open "<question>" [--run <run>]
  lyra council packet <id> <rôle>              (rôles: proposer critic factchecker devil synthesis)
  lyra council submit <id> <rôle> --file <json>
  lyra council close <id>
  lyra council show <id> | list

PROCÉDURES (amélioration continue)
  lyra procedure create <nom> --file <md>
  lyra procedure propose <nom> --file <md> --note "…"
  lyra procedure evaluate <nom> --suite .arena/lyra/data/suites/<nom>.json
  lyra procedure promote <nom> --version N --by "<humain>" --evaluation <fichier-ab.json>
  lyra procedure rollback <nom> [--by "<humain>"]
  lyra procedure purge <nom>            (déplacement en .trash, pas de suppression)
  lyra procedure status [<nom>]

TRAÇABILITÉ
  lyra ledger verify | list [--limit 20]

DIAGNOSTIC
  lyra doctor [--json]`);
}

try {
  // ───────────────────────────── MISSIONS
  if (cmd === 'mission') {
    const sub = argv[1];
    const f = parse(argv.slice(2));
    if (sub === 'create') {
      const goal = f._.join(' ');
      const acceptance = Array.isArray(f.criterion) ? f.criterion : (f.criterion ? [f.criterion] : []);
      const m = mission.create({ goal, acceptance, notes: f.notes || '' });
      out(m, f);
    } else if (sub === 'list') {
      const list = mission.list(Boolean(f.all));
      if (json(f)) out(list, f);
      else list.forEach(m => console.log(`${m.id}  ${m.status.padEnd(8)} ${m.tasks.filter(t => t.state === 'verified').length}/${m.tasks.length}  ${m.goal.slice(0, 70)}`));
    } else if (sub === 'show') {
      const m = mission.get(f._[0]);
      if (!m) throw new Error(`mission inconnue: ${f._[0]}`);
      out(m, f);
    } else if (sub === 'task') {
      const [mid, tid, state] = f._;
      const m = mission.transitionTask(mid, tid, state, f.evidence || null);
      out(m.tasks.find(t => t.id === tid), f);
    } else if (sub === 'link-run') {
      out(mission.linkRun(f._[0], f._[1]), f);
    } else if (sub === 'resume') {
      const r = mission.resume(f._[0]);
      if (json(f)) out(r, f);
      else if (!r.found) console.log(r.message);
      else {
        console.log(`Mission ${r.mission.id} — ${r.mission.status}`);
        console.log(`But : ${r.mission.goal}`);
        console.log(`Critères : ${r.mission.acceptance.length}`);
        console.log(`Avancement : ${Object.entries(r.progress).filter(([, v]) => v.length).map(([k, v]) => `${k}=${v.join(',')}`).join(' · ')}`);
        console.log(r.nextTask ? `Prochaine : ${r.nextTask.id} « ${r.nextTask.label} » (${r.nextTask.state})` : 'Prochaine : aucune');
      }
    } else usage();
    process.exit(0);
  }

  // ───────────────────────────── CONTEXTE
  if (cmd === 'context') {
    const f = parse(argv.slice(1));
    const res = context.build({
      task: f._.join(' '), missionId: f.mission || null,
      budget: Number(f.budget) || undefined,
    });
    if (json(f)) out(res, f);
    else {
      console.log(res.text);
      console.log(`\n--- budget ${res.used}/${res.budget} caractères (${res.remaining} restants) ---`);
      console.log(res.note);
      res.truncated.forEach(t => console.log(`  omis: ${t.label} (${t.reason})`));
    }
    process.exit(0);
  }

  // ───────────────────────────── MÉMOIRE
  if (cmd === 'memory') {
    const sub = argv[1];
    const f = parse(argv.slice(2));
    if (sub === 'doctor') {
      const d = trust.doctor(memory.readAll(['project', 'team']));
      out(d, f);
      process.exit(d.ok ? 0 : 1);
    }
    if (sub === 'card') {
      const c = trust.createCard({
        id: f._[0],
        kind: f.kind || 'fact',
        category: f.category || undefined,
        provenance: { source: f.source, run: f.run || null, evidence: f.evidence ? [f.evidence] : [] },
        confidence: f.confidence === undefined ? 0.5 : Number(f.confidence),
        expiresAt: f.expires || null,
      });
      out(c, f);
      process.exit(0);
    }
    if (sub === 'corroborate') {
      const r = trust.corroborate(f._[0], f.source);
      out(r, f);
      process.exit(r.ok ? 0 : 1);
    }
    if (sub === 'refute') {
      out(trust.refute(f._[0], f.reason), f);
      process.exit(0);
    }
    if (sub === 'backfill') {
      // Crée une fiche de confiance pour chaque mémoire du vault qui n'en a pas.
      // Ne modifie AUCUNE mémoire : la fiche est un fichier séparé.
      const F = require('../../../.arena/lyra/lib/trust');
      const KIND_CAT = F.KIND_TO_CATEGORY;
      const vault = memory.readAll(['project', 'team']);
      const existing = new Set(F.listCards().map(c => c.id));
      let created = 0;
      for (const m of vault) {
        if (existing.has(m.id)) continue;
        try {
          F.createCard({
            id: m.id, kind: m.kind, category: KIND_CAT[m.kind] || 'episodic',
            provenance: { source: m.sourceHarness === 'arena' ? 'agent:arena' : `harness:${m.sourceHarness || 'unknown'}`, run: null, evidence: [] },
            confidence: 0.4,
            confidenceBasis: 'fiche rétroactive : héritée d’une mémoire antérieure à LYRA, non réévaluée',
          });
          created += 1;
        } catch (e) { console.error(`  échec ${m.id}: ${e.message}`); }
      }
      console.log(`${created} fiche(s) créée(s) sur ${vault.length} mémoire(s) (${vault.length - created - 0} déjà présentes ou ignorées)`);
      process.exit(0);
    }
    if (sub === 'expire') {
      const ids = trust.expireDue();
      console.log(ids.length ? `expirées: ${ids.join(', ')}` : 'aucune mémoire à expirer');
      process.exit(0);
    }
    if (sub === 'save') {
      const saved = memory.saveKnowledge({
        title: f.title, body: f.body, kind: f.kind || 'note', scope: f.scope || 'project',
        tags: f.tags ? String(f.tags).split(',') : [],
      }, { force: Boolean(f.force) });
      if (!saved.saved) { out(saved, f); process.exit(1); }
      const card = trust.createCard({
        id: saved.id, kind: f.kind || 'note',
        provenance: { source: f.source || 'agent:arena', run: f.run || null, evidence: f.evidence ? [f.evidence] : [] },
        confidence: f.confidence === undefined ? 0.5 : Number(f.confidence),
        expiresAt: f.expires || null,
      });
      out({ memory: { id: saved.id, path: saved.path }, card }, f);
      process.exit(0);
    }
    usage();
    process.exit(1);
  }

  // ───────────────────────────── DÉCISIONS
  if (cmd === 'decision') {
    const sub = argv[1];
    const f = parse(argv.slice(2));
    const arr = v => (v === undefined ? [] : (Array.isArray(v) ? v : [v]));
    if (sub === 'open') {
      const d = decisions.open({
        topic: f.topic, choice: f.choice, rationale: f.rationale,
        rejected: arr(f.rejected), confidence: f.confidence === undefined ? 0.5 : Number(f.confidence),
        provenance: { source: f.source, run: f.run || null },
        supersedes: f.supersedes || null,
      });
      out(d, f);
    } else if (sub === 'list') {
      out(decisions.list(f.status || null), f);
    } else if (sub === 'conflicts') {
      const c = decisions.findConflicts();
      if (json(f)) out(c, f);
      else if (!c.length) console.log('aucune décision active contradictoire détectée');
      else c.forEach(x => console.log(`⚠️  ${x.a} ↔ ${x.b} : ${x.detail}`));
      process.exit(c.length ? 1 : 0);
    } else if (sub === 'revert') {
      out(decisions.revert(f._[0], f.reason), f);
    } else { usage(); process.exit(1); }
    process.exit(0);
  }

  // ───────────────────────────── CONSEIL
  if (cmd === 'council') {
    const sub = argv[1];
    const f = parse(argv.slice(2));
    if (sub === 'open') {
      const c = council.open(f._.join(' '), { run: f.run || null });
      console.log(`Conseil ${c.id} ouvert — ${c.roles.length} rôles`);
      console.log(`⚠️ ${c.modelNotice}`);
      c.roles.forEach(r => console.log(`  ${r.id.padEnd(12)} ${r.instruction.slice(0, 70)}…`));
    } else if (sub === 'packet') {
      process.stdout.write(council.packet(f._[0], f._[1]));
    } else if (sub === 'submit') {
      const payload = JSON.parse(fs.readFileSync(f.file, 'utf8'));
      const c = council.submit(f._[0], f._[1], payload);
      console.log(`✅ contribution ${f._[1]} enregistrée (${c.roles.filter(r => r.status === 'done').length}/${c.roles.length})`);
    } else if (sub === 'close') {
      const c = council.close(f._[0]);
      out(c.verdict, f);
      process.exit(c.verdict.code === 'CORROBORÉE' ? 0 : 1);
    } else if (sub === 'show') {
      out(council.read(f._[0]), f);
    } else if (sub === 'list') {
      const l = council.list();
      l.forEach(c => console.log(`${c.id}  ${(c.verdict ? c.verdict.code : 'ouvert').padEnd(14)} ${c.question.slice(0, 60)}`));
    } else { usage(); process.exit(1); }
    process.exit(0);
  }

  // ───────────────────────────── PROCÉDURES
  if (cmd === 'procedure') {
    const sub = argv[1];
    const f = parse(argv.slice(2));
    if (sub === 'create') {
      out(procedural.create(f._[0], fs.readFileSync(f.file, 'utf8'), { note: f.note }), f);
    } else if (sub === 'propose') {
      out(procedural.propose(f._[0], fs.readFileSync(f.file, 'utf8'), f.note || ''), f);
    } else if (sub === 'evaluate') {
      const suite = JSON.parse(fs.readFileSync(f.suite, 'utf8'));
      const r = procedural.evaluate(f._[0], {
        suite: suite.tests, active: Number(f.active) || undefined, candidate: Number(f.candidate) || undefined,
      });
      out(r, f);
      process.exit(r.regressions.length ? 1 : 0);
    } else if (sub === 'promote') {
      const evaluation = JSON.parse(fs.readFileSync(f.evaluation, 'utf8'));
      const r = procedural.promote({ name: f._[0], version: Number(f.version), by: f.by, evaluation });
      out(r, f);
    } else if (sub === 'rollback') {
      out(procedural.rollback(f._[0], f.by || null), f);
    } else if (sub === 'purge') {
      // Retrait NON destructif : les fichiers sont déplacés dans procedures/.trash-*
      out(procedural.purge(f._[0]), f);
    } else if (sub === 'status') {
      out(procedural.status(f._[0]), f);
    } else { usage(); process.exit(1); }
    process.exit(0);
  }

  // ───────────────────────────── LEDGER
  if (cmd === 'ledger') {
    const sub = argv[1];
    const f = parse(argv.slice(2));
    if (sub === 'verify') {
      const v = ledger.verify();
      out(v, f);
      process.exit(v.ok ? 0 : 1);
    }
    if (sub === 'list') {
      const entries = ledger.list(Number(f.limit) || 20);
      if (json(f)) out(entries, f);
      else entries.forEach(e => console.log(`#${String(e.seq).padStart(3)} ${e.at}  ${e.kind.padEnd(22)} ${JSON.stringify(e.payload).slice(0, 80)}`));
      process.exit(0);
    }
    usage();
    process.exit(1);
  }

  // ───────────────────────────── DOCTOR
  if (cmd === 'doctor') {
    const f = parse(argv.slice(1));
    const vaultMemories = memory.readAll(['project', 'team']);
    const memoryDoctor = memory.doctor();
    const trustDoctor = trust.doctor(vaultMemories);
    const ledgerCheck = ledger.verify();
    const decisionConflicts = decisions.findConflicts();
    const procs = procedural.status();
    const report = {
      ok: memoryDoctor.ok && trustDoctor.ok && ledgerCheck.ok,
      memory: {
        vaultCount: memoryDoctor.vault.memoryCount,
        invalidFiles: memoryDoctor.vault.invalidFiles,
        duplicates: memoryDoctor.vault.duplicateIds,
        brokenLinks: memoryDoctor.vault.brokenLinks,
        indexStale: memoryDoctor.index.stale,
      },
      trust: trustDoctor,
      ledger: { ok: ledgerCheck.ok, entries: ledgerCheck.entries, problems: ledgerCheck.problems.length },
      decisions: { total: decisions.list().length, active: decisions.list('active').length, conflicts: decisionConflicts.length },
      procedures: procs.map(p => ({ name: p.name, active: p.active, versions: p.versions })),
      councils: council.list().length,
      limits: [
        'confiance = auto-évaluation non calibrée, pas une probabilité',
        'contradictions détectées par heuristique lexicale, pas par compréhension',
        'aucun apprentissage de poids de modèle',
      ],
    };
    out(report, f);
    process.exit(report.ok ? 0 : 1);
  }

  usage();
  process.exit(cmd ? 1 : 0);
} catch (e) {
  console.error(`❌ ${e.message}`);
  process.exit(1);
}
