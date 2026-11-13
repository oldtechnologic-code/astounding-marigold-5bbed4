/**
 * Preuve de persistance : les connaissances survivent à un NOUVEAU PROCESSUS
 * et à la perte de /tmp (répertoire non persistant de l'environnement).
 *
 * Ce fichier écrit une connaissance avec un identifiant unique, puis lance
 * des processus Node totalement séparés pour la relire.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { spawnSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const MEMORY = path.join(ROOT, '.arena', 'scripts', 'arena-memory.js');
const CLI = path.join(ROOT, '.arena', 'scripts', 'memory-cli.js');

function runNode(args, opts = {}) {
  return spawnSync(process.execPath, args, { cwd: ROOT, encoding: 'utf8', timeout: 60000, ...opts });
}

const UNIQUE_TITLE = `Persistance ${process.pid} ${Date.now()}`;
const UNIQUE_BODY = 'Cette connaissance doit être retrouvée par un processus distinct.';

test('une connaissance est retrouvable depuis un processus séparé', () => {
  // 1. écriture (processus 1)
  const saved = runNode([MEMORY, 'save', '--title', UNIQUE_TITLE, '--body', UNIQUE_BODY, '--kind', 'fact', '--tags', 'persistance']);
  assert.equal(saved.status, 0, saved.stdout + saved.stderr);
  const parsed = JSON.parse(saved.stdout);
  assert.equal(parsed.saved, true, `non enregistrée : ${JSON.stringify(parsed.validation)}`);

  // 2. lecture (processus 2, isolé)
  const found = runNode([CLI, 'search', UNIQUE_TITLE, '--json']);
  assert.equal(found.status, 0);
  const results = JSON.parse(found.stdout).results;
  assert.ok(results.some(r => r.memory.title === UNIQUE_TITLE), 'connaissance absente du second processus');

  // 3. lecture par identifiant (processus 3)
  const read = runNode([CLI, 'read', parsed.id, '--json']);
  assert.equal(read.status, 0);
  const mem = JSON.parse(read.stdout);
  const body = (mem.memory || mem).body || '';
  assert.match(body, /retrouvée par un processus distinct/, 'corps de mémoire non retrouvé');
});

test('la mémoire ne dépend pas de /tmp/ECC (test fonctionnel, pas textuel)', () => {
  // Un test qui cherche la chaîne "/tmp/ECC" dans un fichier est faux : un
  // commentaire suffit à le faire échouer. On teste le COMPORTEMENT : les
  // scripts doivent fonctionner alors que /tmp/ECC est inaccessible.
  const realTmp = '/tmp/ECC';
  const hidden = '/tmp/ECC.__persistence_probe';
  const moved = fs.existsSync(realTmp);

  try {
    if (moved) fs.renameSync(realTmp, hidden);
    const doctor = runNode([path.join(ROOT, '.arena', 'scripts', 'memory-cli.js'), 'doctor']);
    assert.equal(doctor.status, 0, `memory-cli échoue sans /tmp/ECC : ${doctor.stdout}${doctor.stderr}`);
    assert.match(doctor.stdout, /PASS/);

    const session = runNode([path.join(ROOT, '.arena', 'hooks', 'session-start.js')]);
    assert.equal(session.status, 0);
    assert.match(session.stdout, /Mémoire \(5 dernières\)/);
    assert.doesNotMatch(session.stdout, /memory\.js ECC introuvable/);
  } finally {
    if (moved && fs.existsSync(hidden)) fs.renameSync(hidden, realTmp);
  }
});

test('l’index de recherche reste cohérent avec le vault', () => {
  const d = runNode([MEMORY, 'doctor', '--json']);
  assert.equal(d.status, 0);
  const doc = JSON.parse(d.stdout);
  assert.equal(doc.index.stale, false, 'index désynchronisé du vault');
  assert.equal(doc.vault.invalidFiles, 0);
});
