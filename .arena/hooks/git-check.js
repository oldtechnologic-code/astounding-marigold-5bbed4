#!/usr/bin/env node
'use strict';
/**
 * Passerelle ÉVÉNEMENTS RÉELS : git -> simulateurs de hooks Arena.
 *
 * Arena n'émet pas d'événements d'outils (PreToolUse…). En revanche, le dépôt git
 * émet de vrais événements, et ses hooks sont exécutés par git lui-même.
 * Ce script est le point d'ancrage concret : il traduit un événement git en
 * verdict de hook Arena, en réutilisant les VRAIS scripts ECC.
 *
 * Événements couverts :
 *   pre-commit     -> qualité (console.log, secrets) + pre-tool Bash sur les fichiers indexés
 *   commit-msg     -> format du message + prévention de --no-verify bypass
 *   pre-push       -> interdit la publication sans autorisation explicite (ECC_PUSH_ALLOW=1)
 *   post-merge     -> session-start partiel (mémoire + état du projet)
 *
 * IMPORTANT : ce script LIT et BLOQUE, il ne modifie jamais un fichier du dépôt.
 * Usage direct (manuel, hors git) :
 *   node .arena/hooks/git-check.js --event pre-commit
 *   node .arena/hooks/git-check.js --event pre-push
 * Code de sortie : 0 = autorisé, 1 = bloqué (git annule l'opération).
 */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const HOOKS = path.join(ROOT, '.claude', 'scripts', 'hooks');

const args = process.argv.slice(2);
const opt = name => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : '';
};
const event = opt('--event') || 'pre-commit';
const log = msg => process.stdout.write(`[arena:git:${event}] ${msg}\n`);

const SECRET_PATTERNS = [
  { re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/, label: 'clé privée PEM' },
  { re: /\b(ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}/, label: 'token GitHub' },
  { re: /\bsk-[A-Za-z0-9]{20,}/, label: 'clé API sk-*' },
  { re: /\bAKIA[0-9A-Z]{16}\b/, label: 'clé AWS' },
  { re: /\bxox[baprs]-[A-Za-z0-9-]{10,}/, label: 'token Slack' },
  { re: /postgres(ql)?:\/\/[^\s"']*:[^\s"'@]+@/i, label: 'URL de base avec mot de passe' },
];
/* Fichiers exemptés du scan de secrets : documentation et fixtures de test uniquement.
   Volontairement étroit — une exemption large rendrait le scan inutile. */
const ALLOWED_SECRET_FILES = /(^|\/)(\.env\.example|.*\.md|\.arena\/tests\/.*|\.arena\/data\/.*|scripts\/test\/.*)$/i;

function stagedFiles() {
  const r = spawnSync('git', ['diff', '--cached', '--name-only', '--diff-filter=ACM'], { cwd: ROOT, encoding: 'utf8' });
  return (r.stdout || '').split('\n').map(s => s.trim()).filter(Boolean);
}

function scanSecrets(files) {
  const hits = [];
  for (const f of files) {
    if (ALLOWED_SECRET_FILES.test(f)) continue;
    let content;
    try {
      content = spawnSync('git', ['show', `:${f}`], { cwd: ROOT, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 }).stdout || '';
    } catch { continue; }
    for (const p of SECRET_PATTERNS) {
      if (p.re.test(content)) hits.push({ file: f, kind: p.label });
    }
  }
  return hits;
}

function scanConsoleLog(files) {
  const hits = [];
  for (const f of files) {
    if (!/\.(ts|tsx|js|jsx|mjs|cjs)$/.test(f)) continue;
    if (/^\.arena\//.test(f) || /(^|\/)(scripts|__tests__|tests?)\//.test(f)) continue;
    const content = spawnSync('git', ['show', `:${f}`], { cwd: ROOT, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 }).stdout || '';
    const matches = content.split('\n').filter(l => /console\.(log|debug)\s*\(/.test(l) && !/eslint-disable|arena:/.test(l));
    if (matches.length) hits.push({ file: f, count: matches.length });
  }
  return hits;
}

let blocked = false;

if (event === 'pre-commit') {
  const files = stagedFiles();
  log(`${files.length} fichier(s) indexé(s)`);

  const secrets = scanSecrets(files);
  if (secrets.length) {
    blocked = true;
    log('⛔ BLOCK — secrets potentiels dans le commit :');
    for (const s of secrets) log(`   ${s.file} → ${s.kind}`);
    log('   Retirer le secret, utiliser une variable d’environnement, puis réindexer.');
  } else {
    log('✅ aucun secret détecté dans les fichiers indexés');
  }

  const consoleLogs = scanConsoleLog(files);
  if (consoleLogs.length) {
    // Avertissement, non bloquant : intent du hook ECC post-edit-console-warn
    log('⚠️  console.log/debug détectés (non bloquant) :');
    for (const c of consoleLogs) log(`   ${c.file} → ${c.count} ligne(s)`);
  }

  // Appel du VRAI hook ECC (gateguard) sur la commande git en cours
  const gateguard = path.join(HOOKS, 'pre-bash-dispatcher.js');
  if (fs.existsSync(gateguard)) {
    const r = spawnSync(process.execPath, [gateguard], {
      input: JSON.stringify({ tool_name: 'Bash', tool_input: { command: 'git commit -m "(hook pre-commit)"' } }),
      encoding: 'utf8', timeout: 15000, cwd: ROOT,
    });
    const out = (r.stdout || '').trim();
    if (out) log(`ecc:pre-bash-dispatcher → ${out.slice(0, 200)}`);
    if (r.status === 2) blocked = true;
  }

  // Fichier confidentiel non ignoré ? (.env réel)
  for (const f of files) {
    if (/(^|\/)\.env(\.local|\.production|\.development)?$/.test(f)) {
      blocked = true;
      log(`⛔ BLOCK — fichier d’environnement réel indexé: ${f}`);
    }
  }
}

if (event === 'commit-msg') {
  const file = opt('--message-file') || process.argv[2];
  const msg = file && fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  const firstLine = msg.split('\n')[0].trim();
  const conventional = /^(feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert)(\([\w\-./]+\))?!?:\s+\S/.test(firstLine);
  if (!firstLine) {
    blocked = true;
    log('⛔ BLOCK — message de commit vide');
  } else if (!conventional) {
    log(`⚠️  message non conventionnel (toléré) : "${firstLine.slice(0, 80)}"`);
  } else {
    log(`✅ message conventionnel : "${firstLine.slice(0, 80)}"`);
  }
  if (msg.includes('--no-verify')) {
    blocked = true;
    log('⛔ BLOCK — mention de contournement --no-verify');
  }
}

if (event === 'pre-push') {
  // Sécurité : ECC ne publie rien sans autorisation explicite (consigne utilisateur).
  const allow = process.env.ECC_PUSH_ALLOW === '1';
  const positional = process.argv.slice(2).filter((a, i, arr) => !a.startsWith('--') && !(i > 0 && arr[i - 1].startsWith('--')));
  const remote = positional[0] || '(remote inconnu)';
  const branch = (spawnSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).stdout || '').trim();
  log(`tentative de push vers ${remote}, branche ${branch}`);
  if (!allow) {
    blocked = true;
    log('⛔ BLOCK — publication non autorisée. Aucun push sans accord explicite de l’utilisateur.');
    log('   Pour autoriser ponctuellement : ECC_PUSH_ALLOW=1 git push …');
  } else {
    log('✅ push autorisé par ECC_PUSH_ALLOW=1');
    if (branch !== 'arena/bbf23da7-astounding-marigold-5bbed4') {
      blocked = true;
      log(`⛔ BLOCK — branche non autorisée (${branch}). La session ne pousse que sa branche de travail.`);
    }
  }
}

if (event === 'post-merge') {
  log('synchronisation de l’index mémoire après merge');
  const r = spawnSync(process.execPath, [path.join(ROOT, '.arena', 'scripts', 'arena-memory.js'), 'reindex'], {
    encoding: 'utf8', timeout: 30000, cwd: ROOT,
  });
  log((r.stdout || '').trim().split('\n').slice(-1)[0] || `exit=${r.status}`);
}

log(blocked ? 'VERDICT: BLOCK' : 'VERDICT: OK');
process.exit(blocked ? 1 : 0);
