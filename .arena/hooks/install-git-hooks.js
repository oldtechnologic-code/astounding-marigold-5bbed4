#!/usr/bin/env node
'use strict';
/**
 * Installe les passerelles git -> hooks Arena, SANS ÉCRASER les hooks existants.
 *
 * Méthode non destructive :
 *   1. si .git/hooks/<hook> n'existe pas  → on installe notre script
 *   2. s'il existe                        → on le renomme en <hook>.ecc-preexisting
 *                                           (une seule fois) puis on installe un
 *                                           wrapper qui appelle LES DEUX
 *   3. un manifeste .arena/data/git-hooks.json conserve l'état pour restauration
 *
 * `--uninstall` restaure exactement l'état d'origine.
 * `--status`    affiche l'état sans rien toucher.
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { PROJECT_ROOT, readJson, writeJson, nowIso } = require('../lib/core');

const GIT_HOOKS_DIR = path.join(PROJECT_ROOT, '.git', 'hooks');
const MANIFEST = path.join(PROJECT_ROOT, '.arena', 'data', 'git-hooks.json');
const ARENA_HOOKS = ['pre-commit', 'commit-msg', 'pre-push', 'post-merge'];

const args = process.argv.slice(2);
const status = args.includes('--status');
const uninstall = args.includes('--uninstall');

function gitHooksPath() {
  try {
    const p = execFileSync('git', ['rev-parse', '--git-path', 'hooks'], { cwd: PROJECT_ROOT, encoding: 'utf8' }).trim();
    return path.isAbsolute(p) ? p : path.join(PROJECT_ROOT, p);
  } catch {
    return GIT_HOOKS_DIR;
  }
}

const HOOKS_DIR = gitHooksPath();

function manifest() {
  return readJson(MANIFEST, { installedAt: null, hooks: {} });
}

function wrapperBody(hook) {
  const pre = `.ecc-preexisting`;
  return `#!/bin/sh
# Wrapper Arena — installe par .arena/hooks/install-git-hooks.js
# Ordre : hook preexistant (si present) puis passerelle Arena.
# Desinstallation : node .arena/hooks/install-git-hooks.js --uninstall
ROOT="$(git rev-parse --show-toplevel)"
if [ -x "$ROOT/.git/hooks/${hook}${pre}" ]; then
  "$ROOT/.git/hooks/${hook}${pre}" "$@" || exit $?
fi
if [ "${hook}" = "commit-msg" ]; then
  node "$ROOT/.arena/hooks/git-check.js" --event commit-msg --message-file "$1" || exit $?
else
  node "$ROOT/.arena/hooks/git-check.js" --event ${hook} "$@" || exit $?
fi
exit 0
`;
}

function install() {
  const m = manifest();
  m.hooks = m.hooks || {};
  for (const hook of ARENA_HOOKS) {
    const target = path.join(HOOKS_DIR, hook);
    const backup = `${target}.ecc-preexisting`;
    const entry = m.hooks[hook] || {};

    if (fs.existsSync(target) && !entry.installed && !fs.existsSync(backup)) {
      const content = fs.readFileSync(target, 'utf8');
      if (content.includes('Wrapper Arena — installe par')) {
        entry.installed = true;
      } else {
        fs.renameSync(target, backup);
        entry.preexistingBackedUp = true;
        entry.preexistingPath = path.relative(PROJECT_ROOT, backup);
        console.log(`↪ ${hook} existant préservé → ${path.relative(PROJECT_ROOT, backup)}`);
      }
    } else if (fs.existsSync(backup)) {
      entry.preexistingBackedUp = true;
      entry.preexistingPath = path.relative(PROJECT_ROOT, backup);
    }

    fs.writeFileSync(target, wrapperBody(hook), { mode: 0o755 });
    fs.chmodSync(target, 0o755);
    entry.installed = true;
    entry.installedAt = entry.installedAt || nowIso();
    m.hooks[hook] = entry;
    console.log(`✅ ${hook} installé (wrapper non destructif)`);
  }
  m.installedAt = m.installedAt || nowIso();
  m.hooksDir = path.relative(PROJECT_ROOT, HOOKS_DIR);
  writeJson(MANIFEST, m);
  console.log(`\nManifeste : ${path.relative(PROJECT_ROOT, MANIFEST)}`);
}

function remove() {
  const m = manifest();
  for (const hook of ARENA_HOOKS) {
    const target = path.join(HOOKS_DIR, hook);
    const backup = `${target}.ecc-preexisting`;
    if (fs.existsSync(target) && fs.readFileSync(target, 'utf8').includes('Wrapper Arena — installe par')) {
      fs.unlinkSync(target);
      console.log(`🗑  ${hook} (wrapper Arena) retiré`);
    }
    if (fs.existsSync(backup)) {
      fs.renameSync(backup, target);
      fs.chmodSync(target, 0o755);
      console.log(`↩ ${hook} d’origine restauré`);
    }
  }
  writeJson(MANIFEST, { uninstalledAt: nowIso(), hooks: {} });
  console.log('\nÉtat d’origine restauré.');
}

function show() {
  const m = manifest();
  console.log(`Répertoire hooks : ${HOOKS_DIR}`);
  console.log(`Manifeste        : ${fs.existsSync(MANIFEST) ? 'présent' : 'absent'}`);
  for (const hook of ARENA_HOOKS) {
    const target = path.join(HOOKS_DIR, hook);
    const backup = `${target}.ecc-preexisting`;
    const installed = fs.existsSync(target) && fs.readFileSync(target, 'utf8').includes('Wrapper Arena');
    console.log(`  ${hook.padEnd(12)} wrapper_arena=${installed ? 'oui' : 'non'}  preexistant=${fs.existsSync(backup) ? 'sauvegardé' : '—'}`);
  }
  console.log(`\nmanifeste: ${JSON.stringify(m.hooks)}`);
}

if (status) show();
else if (uninstall) remove();
else install();
