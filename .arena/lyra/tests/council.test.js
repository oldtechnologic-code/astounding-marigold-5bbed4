/**
 * LYRA — tests des garde-fous du conseil contradictoire.
 *
 * RÉEL      : machine à états des 5 rôles, refus de clôture, obligation de
 *             preuve, règle VRAI/FAUX, détection de paraphrase, étiquette
 *             d'indépendance, idempotence de la clôture.
 * SIMULÉ    : les contributions sont des objets JSON écrits par le test.
 *             Aucun modèle n'est appelé. Ces tests prouvent que la structure
 *             REFUSE de conclure sans conditions remplies — pas la qualité
 *             d'un raisonnement.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');

// Isolation : les conseils de test vont dans un répertoire jetable, jamais dans
// l'état réel du dépôt. LYRA_DATA_DIR doit être défini AVANT le require.
const SANDBOX = fs.mkdtempSync(path.join(os.tmpdir(), 'lyra-council-'));
process.env.LYRA_DATA_DIR = SANDBOX;

const council = require('../lib/council');

test.after(() => { try { fs.rmSync(SANDBOX, { recursive: true, force: true }); } catch { /* best-effort */ } });

const QUESTION = 'Faut-il ajouter une couche de validation ? (test)';

const OUT = {
  proposer: { proposal: 'Ajouter une validation explicite dans la route.', assumptions: ['la route accepte du JSON brut'] },
  critic: { criticism: 'Cela duplique les règles du calcul de prix et fige les codes erreur du client.', risks: ['divergence de codes'] },
  devil: { counterPosition: 'La validation devrait rester côté formulaire pour limiter la maintenance.' },
  synthesis: { conclusion: 'Valider, sans modifier les codes erreur.' },
  factcheckerOk: { claims: [{ claim: 'la route existe', verdict: 'VRAI' }], evidence: [{ file: 'route.ts' }] },
};

function fresh() { return council.open(QUESTION).id; }

function fill(id, roles = ['proposer', 'critic', 'devil', 'synthesis']) {
  for (const r of roles) council.submit(id, r, OUT[r]);
  return id;
}

test('open() inscrit l’étiquette d’indépendance et l’avertissement de modèle', () => {
  const c = council.open(QUESTION);
  assert.equal(c.independence, 'procedural');
  assert.match(c.modelNotice, /même modèle|pas un panel/i);
  // l'étiquette est persistée, pas seulement retournée
  assert.equal(council.read(c.id).independence, 'procedural');
});

test('close() est INCOMPLET tant que des rôles manquent', () => {
  const c = council.close(fill(fresh(), ['proposer', 'critic']));
  assert.equal(c.verdict.code, 'INCOMPLET');
  assert.deepEqual(c.verdict.pendingRoles.sort(), ['devil', 'factchecker', 'synthesis']);
});

test('close() refuse une conclusion sans preuve exécutée', () => {
  const id = fill(fresh());
  council.submit(id, 'factchecker', { claims: [{ claim: 'x', verdict: 'NON VÉRIFIABLE' }], evidence: [] });
  const v = council.close(id).verdict;
  assert.equal(v.code, 'NON CONCLUANTE');
  assert.ok(v.guards.some((g) => g.guard === 'no-evidence'));
});

test('close() est NON CONCLUANTE si aucune affirmation n’est classée', () => {
  const id = fill(fresh());
  council.submit(id, 'factchecker', { claims: [], evidence: [{ command: 'ls', output: 'ok' }] });
  const v = council.close(id).verdict;
  assert.equal(v.code, 'NON CONCLUANTE');
  assert.ok(v.guards.some((g) => g.guard === 'no-claims'));
});

test('close() est RÉFUTÉE dès qu’une affirmation est FAUX, même avec des preuves', () => {
  const id = fill(fresh());
  council.submit(id, 'factchecker', {
    claims: [
      { claim: 'la route existe', verdict: 'VRAI' },
      { claim: 'aucune validation n’existe déjà', verdict: 'FAUX' },
    ],
    evidence: [{ command: 'grep -n zod route.ts', output: '3:import { z } from "zod"' }],
  });
  const v = council.close(id).verdict;
  assert.equal(v.code, 'RÉFUTÉE');
  assert.equal(v.claims.false, 1);
  assert.equal(v.claims.true, 1);
});

test('close() n’est CORROBORÉE qu’avec ≥1 VRAI, 0 FAUX et des preuves', () => {
  const id = fill(fresh());
  council.submit(id, 'factchecker', OUT.factcheckerOk);
  const v = council.close(id).verdict;
  assert.equal(v.code, 'CORROBORÉE');
  assert.equal(v.claims.true, 1);
  assert.equal(v.claims.false, 0);
});

test('le verdict rappelle toujours qu’il vient d’un seul modèle', () => {
  const id = fill(fresh());
  council.submit(id, 'factchecker', OUT.factcheckerOk);
  const v = council.close(id).verdict;
  assert.equal(v.independence, 'procedural');
  assert.match(v.caveat, /UN modèle/i);
});

test('une critique qui paraphrase la proposition est signalée', () => {
  const same = 'Ajouter une validation explicite dans la route avant tout accès à la base de données.';
  const id = council.open(QUESTION).id;
  council.submit(id, 'proposer', { proposal: same, assumptions: [] });
  council.submit(id, 'critic', { criticism: same, risks: [] });
  council.submit(id, 'devil', OUT.devil);
  council.submit(id, 'synthesis', OUT.synthesis);
  council.submit(id, 'factchecker', OUT.factcheckerOk);
  const v = council.close(id).verdict;
  assert.ok(v.guards.some((g) => g.guard === 'paraphrase'), 'paraphrase non signalée');
  assert.ok(v.critiqueSimilarity > 0.85);
});

test('submit() refuse un rôle inconnu et un champ obligatoire manquant', () => {
  const id = fresh();
  assert.throws(() => council.submit(id, 'avocat', {}), /rôle inconnu/i);
  assert.throws(() => council.submit(id, 'critic', { risks: [] }), /champs obligatoires manquants/i);
});

test('un conseil clos n’est pas re-closable silencieusement', () => {
  const id = fill(fresh());
  council.submit(id, 'factchecker', OUT.factcheckerOk);
  const first = council.close(id).verdict;
  const second = council.close(id).verdict;
  // Le module ne refuse pas, mais le second appel ne doit rien changer :
  // même code, même horodatage, même trace comptable.
  assert.equal(second.code, first.code);
  assert.equal(second.at, first.at);
});
