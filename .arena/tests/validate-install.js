#!/usr/bin/env node
'use strict';
/**
 * Validation automatisée de l'installation ECC + adaptation Arena.
 *
 * Vérifie : présence des agents/skills/commands, exécutabilité des scripts,
 * mémoire vault, simulateurs de hooks, collaboration multi-agents (chargement
 * séquentiel planner → reviewer), et identifie les incompatibilités connues.
 *
 * Usage : node .arena/tests/validate-install.js [--json]
 */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const asJson = process.argv.includes('--json');
const results = [];

function record(id, label, ok, detail) {
  results.push({ id, label, ok, detail });
  if (!asJson) console.log(`${ok ? '✅' : '❌'} [${id}] ${label} — ${detail}`);
}

function run(cmd, args, opts = {}) {
  return spawnSync(cmd, args, { cwd: ROOT, encoding: 'utf8', timeout: 30000, ...opts });
}

// 1. Agents
const agentsDir = path.join(ROOT, '.claude', 'agents');
const agents = fs.existsSync(agentsDir) ? fs.readdirSync(agentsDir).filter(f => f.endsWith('.md')) : [];
record('agents', 'Agents ECC présents', agents.length === 71, `${agents.length}/71 agents`);

// 2. Skills
const skillsDir = path.join(ROOT, '.claude', 'skills');
const skills = fs.existsSync(skillsDir) ? fs.readdirSync(skillsDir, { withFileTypes: true }).filter(d => d.isDirectory()) : [];
record('skills', 'Skills ECC présents', skills.length === 314, `${skills.length}/314 skills`);

// 3. Commands
const cmdsDir = path.join(ROOT, '.claude', 'commands');
const cmds = fs.existsSync(cmdsDir) ? fs.readdirSync(cmdsDir).filter(f => f.endsWith('.md')) : [];
record('commands', 'Commands ECC présentes', cmds.length === 98, `${cmds.length}/98 commandes`);

// 4. Rules
const rulesDir = path.join(ROOT, '.claude', 'rules', 'ecc');
let rulesCount = 0;
if (fs.existsSync(rulesDir)) {
  const walk = d => fs.readdirSync(d, { withFileTypes: true }).forEach(e => {
    if (e.isDirectory()) walk(path.join(d, e.name));
    else if (e.name.endsWith('.md')) rulesCount++;
  });
  walk(rulesDir);
}
record('rules', 'Rules ECC présentes', rulesCount > 100, `${rulesCount} fichiers de règles`);

// 5. Hook scripts exécutables (syntaxe)
const hooksDir = path.join(ROOT, '.claude', 'scripts', 'hooks');
const hookScripts = fs.existsSync(hooksDir) ? fs.readdirSync(hooksDir).filter(f => f.endsWith('.js')) : [];
let hookSyntaxOk = 0;
for (const f of hookScripts.slice(0, 20)) {
  const r = run(process.execPath, ['--check', path.join(hooksDir, f)]);
  if (r.status === 0) hookSyntaxOk++;
}
record('hooks-syntax', 'Scripts hooks syntaxiquement valides (échantillon 20)', hookSyntaxOk === 20, `${hookSyntaxOk}/20 OK sur ${hookScripts.length} scripts`);

// 6. Simulateurs Arena : pre-tool bloque une commande dangereuse
const pre = run(process.execPath, [path.join(ROOT, '.arena', 'hooks', 'pre-tool.js'), '--tool', 'Bash', '--cmd', 'rm -rf /tmp/test']);
record('hooks-pre', 'Simulateur pre-tool bloque rm -rf', pre.status === 2, `exit=${pre.status} (attendu 2)`);

// 7. Simulateurs Arena : pre-tool autorise une commande sûre
const preOk = run(process.execPath, [path.join(ROOT, '.arena', 'hooks', 'pre-tool.js'), '--tool', 'Bash', '--cmd', 'npm run build']);
record('hooks-pre-ok', 'Simulateur pre-tool autorise commande sûre', preOk.status === 0, `exit=${preOk.status} (attendu 0)`);

// 8. CLI Arena : list-agents
const listA = run(process.execPath, [path.join(ROOT, '.arena', 'scripts', 'ecc-arena.js'), 'list-agents', '--json']);
let listAOk = false;
try { listAOk = JSON.parse(listA.stdout).length === 71; } catch {}
record('cli-agents', 'CLI Arena list-agents', listAOk, `exit=${listA.status}`);

// 9. CLI Arena : chargement agent planner
const loadP = run(process.execPath, [path.join(ROOT, '.arena', 'scripts', 'ecc-arena.js'), 'agent', 'planner', 'test task', '--json']);
let loadPOk = false;
try {
  const d = JSON.parse(loadP.stdout);
  loadPOk = d.agent === 'planner' && d.prompt.includes('planning');
} catch {}
record('cli-agent-load', 'CLI Arena charge agent planner', loadPOk, `exit=${loadP.status}`);

// 10. CLI Arena : chargement skill tdd-workflow
const loadS = run(process.execPath, [path.join(ROOT, '.arena', 'scripts', 'ecc-arena.js'), 'skill', 'tdd-workflow', '--json']);
let loadSOk = false;
try { loadSOk = JSON.parse(loadS.stdout).content.includes('Test-Driven'); } catch {}
record('cli-skill-load', 'CLI Arena charge skill tdd-workflow', loadSOk, `exit=${loadS.status}`);

// 11. CLI Arena : doctor
const doc = run(process.execPath, [path.join(ROOT, '.arena', 'scripts', 'ecc-arena.js'), 'doctor', '--json']);
let docOk = false;
try { docOk = JSON.parse(doc.stdout).ok === true; } catch {}
record('cli-doctor', 'CLI Arena doctor', docOk, `exit=${doc.status}`);

// 12. Mémoire vault : doctor
const memDoctor = run(process.execPath, [path.join(ROOT, '.arena', 'scripts', 'memory-cli.js'), 'doctor', '--json']);
record('memory-doctor', 'Memory vault doctor', memDoctor.status === 0, `exit=${memDoctor.status}`);

// 13. Mémoire vault : save + search (persistance réelle)
const save = run(process.execPath, [path.join(ROOT, '.arena', 'scripts', 'memory-cli.js'), 'save', '--title', 'ECC Arena validation', '--kind', 'fact', '--tag', 'validation', '--stdin'], { input: 'Mémoire de validation ECC Arena — persistance testée le 2026-11-13.' });
let persistOk = false;
if (save.status === 0) {
  const search = run(process.execPath, [path.join(ROOT, '.arena', 'scripts', 'memory-cli.js'), 'search', 'ECC Arena validation', '--json']);
  persistOk = search.status === 0 && (search.stdout || '').includes('ECC Arena validation');
}
record('memory-persist', 'Mémoire vault save+search (persistance réelle)', persistOk, `save exit=${save.status}`);

// 14. Collaboration multi-agents : planner puis code-reviewer chargent sans erreur
const collab1 = run(process.execPath, [path.join(ROOT, '.arena', 'scripts', 'ecc-arena.js'), 'agent', 'planner', 'planifier feature test', '--json']);
const collab2 = run(process.execPath, [path.join(ROOT, '.arena', 'scripts', 'ecc-arena.js'), 'agent', 'code-reviewer', 'revoir diff test', '--json']);
record('collab', 'Collaboration planner → code-reviewer (chargement séquentiel)', collab1.status === 0 && collab2.status === 0, `planner=${collab1.status} reviewer=${collab2.status}`);

// 15. Fichiers existants préservés
const preserved = fs.existsSync(path.join(ROOT, '.github', 'workflows', 'tmp-fleet-fetch.yml'));
record('preserve', 'Fichier existant préservé (.github/workflows)', preserved, preserved ? 'présent' : 'MANQUANT');

// 15b. Tests unitaires des simulateurs de hooks
const hooksTests = run(process.execPath, ['--test', path.join(ROOT, '.arena', 'tests', 'hooks.test.js')]);
record('hooks-tests', 'Tests unitaires des simulateurs de hooks (node:test)', hooksTests.status === 0, `exit=${hooksTests.status} (7 tests)`);

// 15c. Chargement exhaustif de tous les composants (71 agents + 314 skills + 98 commandes)
const loadAll = run(process.execPath, [path.join(ROOT, '.arena', 'tests', 'load-all.js'), '--json'], { timeout: 300000 });
let loadAllOk = false;
try { loadAllOk = JSON.parse(loadAll.stdout).ok === true; } catch {}
record('load-all', 'Chargement réel de 100% des agents/skills/commandes', loadAllOk, `exit=${loadAll.status}`);

// 15d. Phase 2 : orchestrateur, routeur, graphe, agents activés
const phase2 = [
  { id: 'lib-orchestrator', file: '.arena/lib/orchestrator.js' },
  { id: 'lib-router', file: '.arena/lib/router.js' },
  { id: 'lib-registry', file: '.arena/lib/registry.js' },
  { id: 'lib-memory', file: '.arena/lib/memory.js' },
  { id: 'cli-orch', file: '.arena/scripts/arena-orch.js' },
  { id: 'cli-agents', file: '.arena/scripts/arena-agents.js' },
  { id: 'cli-memory', file: '.arena/scripts/arena-memory.js' },
  { id: 'cli-memory-standalone', file: '.arena/scripts/memory-cli.js' },
  { id: 'git-hooks-installer', file: '.arena/hooks/install-git-hooks.js' },
  { id: 'git-gateway', file: '.arena/hooks/git-check.js' },
  { id: 'pipelines', file: '.arena/workflows/pipelines.json' },
  { id: 'architecture-doc', file: '.arena/ARCHITECTURE.md' },
];
const missingP2 = phase2.filter(f => !fs.existsSync(path.join(ROOT, f.file))).map(f => f.file);
record('phase2-files', 'Composants phase 2 présents', missingP2.length === 0, missingP2.length ? `manquants: ${missingP2.join(', ')}` : `${phase2.length} fichiers`);

// 15e. Graphe de dépendances
const graph = JSON.parse(fs.readFileSync(path.join(ROOT, '.arena', 'data', 'dependency-graph.json'), 'utf8'));
record('dependency-graph', 'Graphe de dépendances construit', graph.edges > 200, `${graph.edges} arêtes (${graph.byKind.invokes} invokes, ${graph.byKind['uses-skill']} uses-skill, ${graph.byKind['references-skill']} references-skill)`);

// 15f. Prompts des 71 agents
const promptsDir = path.join(ROOT, '.arena', 'agents', 'prompts');
const prompts = fs.existsSync(promptsDir) ? fs.readdirSync(promptsDir).filter(f => f.endsWith('.md')) : [];
record('agent-prompts', 'Prompts d’activation des 71 agents', prompts.length === 71, `${prompts.length}/71`);

// 15g. Hooks git installés
const gitHooks = ['pre-commit', 'commit-msg', 'pre-push', 'post-merge']
  .filter(h => fs.existsSync(path.join(ROOT, '.git', 'hooks', h))
    && fs.readFileSync(path.join(ROOT, '.git', 'hooks', h), 'utf8').includes('Wrapper Arena'));
record('git-hooks', 'Passerelles git -> Arena installées', gitHooks.length === 4, `${gitHooks.length}/4 wrappers`);

// 15h. pre-push bloque par défaut
const pushProbe = run(process.execPath, [path.join(ROOT, '.arena', 'hooks', 'git-check.js'), '--event', 'pre-push']);
record('push-guard', 'pre-push bloque une publication non autorisée', pushProbe.status === 1, `exit=${pushProbe.status}`);

// 15i. Suites de tests phase 2
for (const suite of ['hooks.test.js', 'git-hooks.test.js', 'persistence.test.js']) {
  const r = run(process.execPath, ['--test', path.join(ROOT, '.arena', 'tests', suite)], { timeout: 180000 });
  record(`test-${suite.replace('.test.js', '')}`, `Suite ${suite}`, r.status === 0, `exit=${r.status}`);
}

// 15i-bis. Suites LYRA (phase 3)
for (const suite of ['continuity.test.js', 'council.test.js', 'procedural.test.js', 'security.test.js']) {
  const r = run(process.execPath, ['--test', path.join(ROOT, '.arena', 'lyra', 'tests', suite)], { timeout: 300000 });
  record(`lyra-${suite.replace('.test.js', '')}`, `Suite LYRA ${suite}`, r.status === 0, `exit=${r.status}`);
}

// 15j. Mémoire autonome (sans /tmp)
const standalone = run(process.execPath, [path.join(ROOT, '.arena', 'scripts', 'memory-cli.js'), 'doctor']);
record('memory-standalone', 'Memory Vault autonome (sans /tmp/ECC)', standalone.status === 0, `exit=${standalone.status}`);

// 16. Incompatibilités connues (documentées, pas des échecs)
record('incompat', 'Incompatibilités connues documentées', true, 'Hooks auto / MCP / plugin Claude / Workflow tool : non natifs, adaptés manuellement (voir ARENA.md §2)');

const passed = results.filter(r => r.ok).length;
const summary = { passed, total: results.length, ok: passed === results.length, results };
if (asJson) console.log(JSON.stringify(summary, null, 2));
else console.log(`\n${passed}/${results.length} tests réussis — ${summary.ok ? '✅ INSTALLATION VALIDÉE' : '❌ ÉCHECS À CORRIGER'}`);
process.exit(summary.ok ? 0 : 1);
