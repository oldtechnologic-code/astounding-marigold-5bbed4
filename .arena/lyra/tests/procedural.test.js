/**
 * LYRA — tests du cycle procédural : A/B → promotion humaine → rollback.
 *
 * RÉEL      : les suites A/B exécutent de VRAIS processus (node -e) ; un échec
 *             de commande est un vrai échec. La promotion est réellement
 *             refusée sans auteur humain ou en cas de régression, et le
 *             rollback réactive réellement la version précédente.
 * LIMITE    : les « versions » testées ici sont des fichiers leurres ; ce test
 *             valide le MÉCANISME de décision, pas la qualité d'une procédure
 *             métier.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');

// Isolation complète : état ET procédures dans un répertoire jetable, et
// aucune écriture dans le vault mémoire durable.
const SANDBOX = fs.mkdtempSync(path.join(os.tmpdir(), 'lyra-proc-'));
process.env.LYRA_DATA_DIR = SANDBOX;
process.env.LYRA_SKIP_MEMORY_WRITE = '1';

const procedural = require('../lib/procedural');
const ledger = require('../lib/ledger');

test.after(() => { try { fs.rmSync(SANDBOX, { recursive: true, force: true }); } catch { /* best-effort */ } });

const NAME = `test-proc-${process.pid}-${Date.now().toString(36)}`;
const node = process.execPath;

// Deux suites : une qui passe toujours, une qui ne passe que si un marqueur
// est présent dans l'environnement simulé par le fichier leurre.
// La commande LIT la version dans l'environnement : le résultat dépend donc
// réellement de la version évaluée, ce qui rend le A/B attribuable.
const SUITE_OK = [{ id: 'always-passes', cmd: node, args: ['-e', 'process.exit(0)'] }];
const SUITE_PAR_VERSION = [
  { id: 'passe-si-v2', cmd: node, args: ['-e', 'process.exit(process.env.LYRA_AB_VERSION === "2" ? 0 : 4)'] },
];
// Une seule commande échoue, et seulement sur la version candidate.
const SUITE_FAIL = [
  { id: 'toujours-ok', cmd: node, args: ['-e', 'process.exit(0)'] },
  { id: 'echoue-sur-v2', cmd: node, args: ['-e', 'process.exit(process.env.LYRA_AB_VERSION === "2" ? 3 : 0)'] },
];

test('create() puis propose() créent v1 et v2 réellement sur disque', () => {
  procedural.create(NAME, '# Procédure de test\n\nÉtape 1.', { author: 'test' });
  procedural.propose(NAME, '# Procédure de test\n\nÉtape 1.\nÉtape 2 (nouvelle).', 'ajout étape 2');
  assert.deepEqual(procedural.listVersions(NAME), [1, 2]);
  assert.match(procedural.readVersion(NAME, 2).content, /Étape 2/);
  assert.equal(procedural.status(NAME).active, 1);
});

test('evaluate() refuse un A/B sans suite de tests', () => {
  assert.throws(() => procedural.evaluate(NAME, { suite: [] }), /suite de tests obligatoire/i);
});

test('evaluate() détecte une régression réelle (une commande échoue)', () => {
  // clause de sortie documentée : le A/B porte sur les deux dernières versions.
  const r = procedural.evaluate(NAME, { suite: SUITE_FAIL, active: 1, candidate: 2 });
  assert.equal(r.verdict, 'REFUSÉE');
  assert.deepEqual(r.regressions, ['echoue-sur-v2']);
  assert.equal(r.baselinePass, 2, 'v1 doit passer les deux cas');
  assert.equal(r.trialPass, 1, 'v2 doit échouer sur echoue-sur-v2');
});

test('evaluate() rend NEUTRE quand la suite passe des deux côtés', () => {
  // La même suite passe sur v1 et v2 → NEUTRE. On vérifie la mesure, pas un
  // score inventé.
  const r = procedural.evaluate(NAME, { suite: SUITE_OK, active: 1, candidate: 2 });
  assert.equal(r.verdict, 'NEUTRE');
  assert.equal(r.regressions.length, 0);
  assert.equal(r.total, 1);
});

test('evaluate() attribue le résultat à la VERSION (env LYRA_AB_VERSION lu par le test)', () => {
  const r = procedural.evaluate(NAME, { suite: SUITE_PAR_VERSION, active: 1, candidate: 2 });
  // v1 échoue (exit 4), v2 passe (exit 0) → amélioration, pas un hasard
  assert.equal(r.baseline[0].status, 'fail');
  assert.equal(r.trial[0].status, 'pass');
  assert.deepEqual(r.improvements, ['passe-si-v2']);
  assert.equal(r.verdict, 'AMÉLIORATION');
});

test('promote() refuse sans auteur humain (--by absent)', () => {
  const r = procedural.evaluate(NAME, { suite: SUITE_OK, active: 1, candidate: 2 });
  assert.throws(() => procedural.promote({ name: NAME, version: 2, evaluation: r }),
    /auteur humain \(--by\) est obligatoire/i);
  // aucun effet de bord : la version active n'a pas bougé
  assert.equal(procedural.status(NAME).active, 1);
});

test('promote() refuse une promotion sans évaluation A/B', () => {
  assert.throws(() => procedural.promote({ name: NAME, version: 2, by: 'ahmed' }),
    /évaluation A\/B est obligatoire/i);
});

test('promote() refuse une évaluation en régression', () => {
  const r = procedural.evaluate(NAME, { suite: SUITE_FAIL, active: 1, candidate: 2 });
  assert.throws(() => procedural.promote({ name: NAME, version: 2, by: 'ahmed', evaluation: r }),
    /régression/i);
  assert.equal(procedural.status(NAME).active, 1);
});

test('promote() réussit avec auteur humain + évaluation valide, et journalise', () => {
  const before = ledger.list(500).length;
  const r = procedural.evaluate(NAME, { suite: SUITE_OK, active: 1, candidate: 2 });
  const promoted = procedural.promote({ name: NAME, version: 2, by: 'ahmed', evaluation: r });
  assert.equal(promoted.active, 2);
  assert.equal(promoted.previous, 1);
  assert.equal(procedural.status(NAME).active, 2);
  assert.ok(ledger.list(500).length > before, 'la promotion doit être journalisée');
  const entry = ledger.list(500).find((e) => e.kind === 'procedure-promoted' && e.payload && e.payload.name === NAME);
  assert.ok(entry, 'entrée procedure-promoted absente du journal');
  assert.equal(entry.payload.by, 'ahmed');
});

test('rollback() réactive la version précédente et le journalise', () => {
  const rb = procedural.rollback(NAME, 'ahmed');
  assert.equal(rb.from, 2);
  assert.equal(rb.to, 1);
  assert.equal(procedural.status(NAME).active, 1);
  const entry = ledger.list(500).find((e) => e.kind === 'procedure-rolled-back' && e.payload && e.payload.name === NAME);
  assert.ok(entry, 'entrée procedure-rolled-back absente du journal');
});

test('rollback() refuse quand il n’existe aucune version antérieure', () => {
  assert.throws(() => procedural.rollback(NAME, 'ahmed'), /aucune version antérieure/i);
});

test('nettoyage : les artefacts de test ne restent pas dans l’état', () => {
  procedural.purge(NAME);
  assert.equal(procedural.status().some((p) => p.name === NAME), false);
});

test('le journal reste intègre après tout le cycle', () => {
  const v = ledger.verify();
  assert.equal(v.ok, true, `chaîne rompue : ${JSON.stringify(v).slice(0, 200)}`);
});
