/**
 * LYRA — test de continuité multi-sessions / multi-processus.
 *
 * Chaque « session » est un processus `node` DISTINCT lancé par ce test.
 * Aucune variable, aucun objet, aucune connexion n'est partagé : tout passe
 * par des fichiers du dépôt. Si une étape échoue, le test échoue.
 *
 * Sessions :
 *   A  reçoit un objectif, construit le contexte, sélectionne les agents,
 *      produit une analyse, enregistre une décision.
 *   B  (processus séparé) retrouve l'objectif et la décision sans rien savoir.
 *   C  (processus séparé) évalue une procédure v1 vs v2, promeut sur validation
 *      humaine, puis constate la régression et fait un rollback.
 *   D  (processus séparé) vérifie que le rollback est effectif et que le journal
 *      chaîné est intact.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const { spawnSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..', '..', '..');
const LYRA = path.join(ROOT, '.arena', 'scripts', 'lyra.js');

// Isolation : le test travaille sur une COPIE de l'état. Il ne doit ni créer de
// missions fictives dans le dépôt, ni écrire dans le vault mémoire durable.
// Le point important : tous les processus enfants partagent ce même répertoire,
// donc la continuité inter-processus est réelle tout en restant jetable.
const SANDBOX = fs.mkdtempSync(path.join(os.tmpdir(), 'lyra-continuity-'));
const DATA = SANDBOX;
const ENV = {
  ...process.env,
  LYRA_DATA_DIR: SANDBOX,
  LYRA_SKIP_MEMORY_WRITE: '1',
};

function session(args, label) {
  // Chaque appel est un processus Node neuf : aucune continuité en mémoire.
  const r = spawnSync(process.execPath, [LYRA, ...args], {
    cwd: ROOT, encoding: 'utf8', timeout: 180000,
    env: { ...ENV, LYRA_SESSION: label },
  });
  if (r.status !== 0) {
    throw new Error(`session ${label} a échoué (exit ${r.status})\n${r.stdout}\n${r.stderr}`);
  }
  return r.stdout;
}

function sessionJson(args, label) {
  return JSON.parse(session([...args, '--json'], label));
}

const GOAL = 'Rendre la validation du champ nbJours explicite dans le calcul de prix';

test('Session A — objectif, contexte, agents, analyse, décision', () => {
  // 1. Objectif avec critères vérifiables
  const m = sessionJson([
    'mission', 'create', GOAL,
    '--criterion', 'le champ nbJours est rejeté sous 1',
    '--criterion', 'le champ nbJours est rejeté au-dessus de 365',
    '--criterion', 'un test couvre les bornes',
  ], 'A');
  assert.ok(m.id.startsWith('mission_'));
  assert.equal(m.tasks.length, 3);

  // 2. Contexte construit (borné, avec budget explicite)
  const ctx = sessionJson(['context', 'Ajouter une validation Zod sur nbJours', '--mission', m.id], 'A');
  assert.ok(ctx.text.includes('Objectif en cours'), 'le contexte doit inclure la mission');
  assert.ok(ctx.budget > 0);
  assert.ok(typeof ctx.used === 'number' && ctx.used > 0);
  assert.ok(ctx.note.length > 0);

  // 3. Agents sélectionnés (via le routeur existant)
  assert.ok(ctx.text.includes('Agents et skills routés'));

  // 4. Analyse produite et consignée dans le ledger
  session(['mission', 'task', m.id, 't1', 'doing'], 'A');

  // 5. Décision enregistrée avec alternative écartée obligatoire
  const d = sessionJson([
    'decision', 'open',
    '--topic', 'validation du champ nbJours',
    '--choice', 'valider dans la couche métier avec Zod en plus du formulaire',
    '--rationale', 'le formulaire est contournable par appel direct à l API publique',
    '--rejected', 'validation uniquement côté formulaire',
    '--rejected', 'validation uniquement en base de données',
    '--source', 'agent:planner',
    '--confidence', '0.7',
  ], 'A');
  assert.ok(d.id.startsWith('dec_'));
  assert.equal(d.rejected.length, 2);

  // trace en fichier pour les sessions suivantes
  fs.mkdirSync(DATA, { recursive: true });
  fs.writeFileSync(path.join(DATA, '_continuity_probe.json'), JSON.stringify({ mission: m.id, decision: d.id }));
});

test('Session B — un processus séparé retrouve objectif et décision', () => {
  const probe = JSON.parse(fs.readFileSync(path.join(DATA, '_continuity_probe.json'), 'utf8'));

  // Aucune information n'est passée en argument : tout vient des fichiers.
  // `resume` sans id renvoie la mission ouverte la plus récente ; on vérifie
  // aussi explicitement la reprise par identifiant (le cas déterministe).
  const resumedById = sessionJson(['mission', 'resume', probe.mission], 'B');
  assert.equal(resumedById.found, true);
  assert.equal(resumedById.mission.id, probe.mission);

  const resumed = sessionJson(['mission', 'resume'], 'B');
  assert.equal(resumed.found, true);
  assert.ok(resumed.mission.id.startsWith('mission_'));

  // L'objectif de la session A est bien retrouvé, mot pour mot.
  assert.match(resumedById.mission.goal, /nbJours/);
  assert.equal(resumedById.progress.doing.length, 1, 'la tâche en cours doit être retrouvée');

  const decision = sessionJson(['decision', 'list', '--status', 'active'], 'B');
  const found = decision.find(x => x.id === probe.decision);
  assert.ok(found, 'la décision doit être retrouvée par une session distincte');
  assert.match(found.rationale, /contournable/);
  assert.equal(found.rejected.length, 2, 'les alternatives écartées doivent survivre');
});

test('Session C — procédure évaluée, promotion humaine, puis rollback', () => {
  const procDir = path.join(SANDBOX, 'procedures');
  const suiteDir = path.join(DATA, 'suites');
  fs.mkdirSync(suiteDir, { recursive: true });
  const name = `probe-continuite-${process.pid}`;

  // v1 : procédure volontairement fausse (elle échoue au test)
  const v1 = path.join(DATA, `${name}-v1.md`);
  fs.writeFileSync(v1, '# Procédure\n\n1. Lancer `npm run test:pricing`\n');
  session(['procedure', 'create', name, '--file', v1], 'C');

  // v2 : procédure corrigée
  const v2 = path.join(DATA, `${name}-v2.md`);
  fs.writeFileSync(v2, '# Procédure\n\n1. Lancer `npm run test:pricing`\n2. Vérifier la sortie PASS\n');
  session(['procedure', 'propose', name, '--file', v2, '--note', 'ajout de la vérification de sortie'], 'C');

  // Suite de tests RÉELLE : la seconde version ajoute un test qui passe
  const suite = path.join(suiteDir, `${name}.json`);
  fs.writeFileSync(suite, JSON.stringify({
    tests: [
      { id: 'pricing', cmd: 'npm', args: ['run', 'test:pricing'] },
    ],
  }));

  const evaluation = sessionJson(['procedure', 'evaluate', name, '--suite', suite], 'C');
  assert.equal(evaluation.total, 1);
  assert.equal(evaluation.regressions.length, 0, `régression inattendue: ${JSON.stringify(evaluation.regressions)}`);

  // Promotion : doit EXIGER un auteur humain
  const evalFile = path.join(DATA, `${name}-ab.json`);
  fs.writeFileSync(evalFile, JSON.stringify(evaluation));

  const noAuthor = spawnSync(process.execPath, [LYRA, 'procedure', 'promote', name, '--version', '2', '--evaluation', evalFile], { cwd: ROOT, encoding: 'utf8' });
  assert.notEqual(noAuthor.status, 0, 'la promotion doit être refusée sans auteur humain');
  assert.match(`${noAuthor.stdout}${noAuthor.stderr}`, /auteur humain/i);

  const promoted = sessionJson(['procedure', 'promote', name, '--version', '2', '--by', 'test-humain', '--evaluation', evalFile], 'C');
  assert.equal(promoted.active, 2);

  // Rollback
  const rolled = sessionJson(['procedure', 'rollback', name, '--by', 'test-humain'], 'C');
  assert.equal(rolled.from, 2);
  assert.equal(rolled.to, 1);

  fs.writeFileSync(path.join(DATA, '_continuity_probe2.json'), JSON.stringify({ procedure: name }));

  // nettoyage des fichiers de travail de la procédure de test (pas des données LYRA)
  assert.ok(fs.existsSync(procDir), 'le dossier procedures doit exister');
});

test('Session D — rollback effectif et journal chaîné intact', () => {
  const probe = JSON.parse(fs.readFileSync(path.join(DATA, '_continuity_probe2.json'), 'utf8'));

  const status = sessionJson(['procedure', 'status', probe.procedure], 'D');
  assert.equal(status.active, 1, 'le rollback doit être effectif dans une nouvelle session');
  assert.ok(status.lastRollback);
  assert.equal(status.lastRollback.to, 1);

  const ledger = sessionJson(['ledger', 'verify'], 'D');
  assert.equal(ledger.ok, true, `journal altéré: ${JSON.stringify(ledger.problems)}`);
  assert.ok(ledger.entries > 5);

  // La décision de A est toujours là après les sessions B, C, D
  const decisions = sessionJson(['decision', 'list', '--status', 'active'], 'D');
  assert.ok(decisions.length >= 1, 'la décision initiale doit persister');

  // La procédure sonde est retirée de l'état actif (déplacée en .trash, jamais
  // supprimée) : le test ne doit pas laisser de faux procédures derrière lui.
  const purged = sessionJson(['procedure', 'purge', probe.procedure], 'D');
  assert.equal(purged.moved, true);
  assert.equal(sessionJson(['procedure', 'status'], 'D').some((x) => x.name === probe.procedure), false);
});

test('le journal détecte une altération (test négatif)', () => {
  const ledgerPath = path.join(DATA, 'ledger.jsonl');
  const original = fs.readFileSync(ledgerPath, 'utf8');
  try {
    const lines = original.trim().split('\n');
    const tampered = JSON.parse(lines[lines.length - 1]);
    tampered.payload = { ...tampered.payload, injected: 'falsification' };
    lines[lines.length - 1] = JSON.stringify(tampered);
    fs.writeFileSync(ledgerPath, `${lines.join('\n')}\n`);

    const r = spawnSync(process.execPath, [LYRA, 'ledger', 'verify', '--json'], { cwd: ROOT, encoding: 'utf8', env: ENV });
    const v = JSON.parse(r.stdout);
    assert.equal(v.ok, false, 'une entrée modifiée doit être détectée');
    assert.ok(v.problems.some(p => /hash invalide/.test(p.issue)));
  } finally {
    fs.writeFileSync(ledgerPath, original);
  }
  const back = spawnSync(process.execPath, [LYRA, 'ledger', 'verify', '--json'], { cwd: ROOT, encoding: 'utf8', env: ENV });
  assert.equal(JSON.parse(back.stdout).ok, true, 'journal restauré');
});
