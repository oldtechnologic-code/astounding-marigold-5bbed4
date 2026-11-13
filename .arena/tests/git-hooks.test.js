/**
 * Contrat des passerelles git -> hooks Arena.
 * Vérifie que les hooks sont installés sans écraser l'existant, que la
 * désinstallation restaure l'état, et que le garde pre-push bloque bien.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { spawnSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const INSTALLER = path.join(ROOT, '.arena', 'hooks', 'install-git-hooks.js');
const GITCHECK = path.join(ROOT, '.arena', 'hooks', 'git-check.js');
const HOOKS_DIR = path.join(ROOT, '.git', 'hooks');

function node(args, opts = {}) {
  return spawnSync(process.execPath, args, { cwd: ROOT, encoding: 'utf8', timeout: 60000, ...opts });
}

test('les 4 hooks git sont des wrappers Arena', () => {
  for (const h of ['pre-commit', 'commit-msg', 'pre-push', 'post-merge']) {
    const p = path.join(HOOKS_DIR, h);
    assert.ok(fs.existsSync(p), `${h} absent`);
    assert.match(fs.readFileSync(p, 'utf8'), /Wrapper Arena/, `${h} n'est pas un wrapper Arena`);
    assert.ok(fs.statSync(p).mode & 0o111, `${h} n'est pas exécutable`);
  }
});

test('le hook commit-msg préexistant a été sauvegardé, pas écrasé', () => {
  const backup = path.join(HOOKS_DIR, 'commit-msg.ecc-preexisting');
  assert.ok(fs.existsSync(backup), 'sauvegarde du hook préexistant absente');
  const content = fs.readFileSync(backup, 'utf8');
  assert.match(content, /Co-authored-by: arena-agent/, 'le contenu du hook d’origine ne correspond pas');
});

test('pre-push bloque par défaut (aucune publication non autorisée)', () => {
  const r = node([GITCHECK, '--event', 'pre-push']);
  assert.equal(r.status, 1, 'pre-push devrait bloquer');
  assert.match(r.stdout, /publication non autorisée/i);
});

test('pre-push autorise si ECC_PUSH_ALLOW=1 et branche de travail', () => {
  const branch = spawnSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).stdout.trim();
  const r = node([GITCHECK, '--event', 'pre-push', 'origin'], { env: { ...process.env, ECC_PUSH_ALLOW: '1' } });
  if (branch === 'arena/bbf23da7-astounding-marigold-5bbed4') {
    assert.equal(r.status, 0, `push sur la branche de travail devrait être autorisé : ${r.stdout}`);
  } else {
    assert.equal(r.status, 1, 'branche non autorisée : le blocage est attendu');
  }
});

test('commit-msg accepte un message conventionnel', () => {
  const tmp = path.join(ROOT, '.arena', 'data', `.msg-${process.pid}.txt`);
  fs.mkdirSync(path.dirname(tmp), { recursive: true });
  fs.writeFileSync(tmp, 'feat(hooks): ancrer les motifs de secrets\n');
  try {
    const r = node([GITCHECK, '--event', 'commit-msg', '--message-file', tmp]);
    assert.equal(r.status, 0, r.stdout);
    assert.match(r.stdout, /conventionnel/);
  } finally {
    fs.unlinkSync(tmp);
  }
});

test('commit-msg rejette un message vide', () => {
  const tmp = path.join(ROOT, '.arena', 'data', `.msg-empty-${process.pid}.txt`);
  fs.mkdirSync(path.dirname(tmp), { recursive: true });
  fs.writeFileSync(tmp, '   \n');
  try {
    const r = node([GITCHECK, '--event', 'commit-msg', '--message-file', tmp]);
    assert.equal(r.status, 1);
    assert.match(r.stdout, /vide/);
  } finally {
    fs.unlinkSync(tmp);
  }
});

test('l’installeur est idempotent et réversible', () => {
  const before = fs.readFileSync(path.join(HOOKS_DIR, 'pre-commit'), 'utf8');
  const again = node([INSTALLER]);
  assert.equal(again.status, 0);
  assert.equal(fs.readFileSync(path.join(HOOKS_DIR, 'pre-commit'), 'utf8'), before, 'réinstallation a modifié le wrapper');

  // réversibilité : on désinstalle puis on réinstalle
  const off = node([INSTALLER, '--uninstall']);
  assert.equal(off.status, 0);
  assert.ok(fs.existsSync(path.join(HOOKS_DIR, 'commit-msg')), 'commit-msg d’origine non restauré après désinstallation');
  assert.doesNotMatch(fs.readFileSync(path.join(HOOKS_DIR, 'commit-msg'), 'utf8'), /Wrapper Arena/);

  const on = node([INSTALLER]);
  assert.equal(on.status, 0);
  assert.match(fs.readFileSync(path.join(HOOKS_DIR, 'pre-commit'), 'utf8'), /Wrapper Arena/);
});
