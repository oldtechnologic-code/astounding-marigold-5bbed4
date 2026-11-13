#!/usr/bin/env node
'use strict';
/**
 * Simulateur Arena:post-tool — équivalent MANUEL de PostToolUse (Claude Code).
 *
 * Usage:
 *   node .arena/hooks/post-tool.js --tool Bash --cmd "npm run build" --exit 0
 *   node .arena/hooks/post-tool.js --tool Edit --file src/foo.ts
 *
 * Code de sortie : 0 = ok (warnings éventuels), 2 = erreur bloquante.
 */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const HOOKS_DIR = path.join(ROOT, '.claude', 'scripts', 'hooks');

const args = process.argv.slice(2);
function opt(name) {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : '';
}
const tool = opt('--tool') || 'Bash';
const cmd = opt('--cmd') || '';
const file = opt('--file') || '';
const exitCode = parseInt(opt('--exit') || '0', 10);

console.log(`[arena:post-tool] tool=${tool} exit=${exitCode}${cmd ? ` cmd="${cmd}"` : ''}${file ? ` file="${file}"` : ''}`);
console.log(`[arena:post-tool] MANUEL — aucun événement automatique dans Arena (voir hooks/README.md)`);

let failed = false;

// --- Discipline de base ---
if (exitCode !== 0) {
  console.log(`⚠️  Échec (exit ${exitCode}). Analyser la sortie avant de continuer.`);
  if (/build|tsc|test|lint/i.test(cmd)) {
    console.log(`   → Invoquer l'agent build-error-resolver : node .arena/scripts/ecc-arena.js agent build-error-resolver "corriger l'erreur"`);
  }
  failed = true;
}
if ((tool === 'Edit' || tool === 'Write') && file && fs.existsSync(path.join(ROOT, file))) {
  const content = fs.readFileSync(path.join(ROOT, file), 'utf8');
  if (/console\.log\s*\(/.test(content)) {
    console.log(`⚠️  WARN (check-console-log): console.log détecté dans ${file}. À retirer avant finalisation.`);
  }
  if (/TODO|FIXME/.test(content)) {
    console.log(`⚠️  WARN: TODO/FIXME présent dans ${file}.`);
  }
}

// --- Appels ECC best-effort ---
function runEccHook(scriptName, payload) {
  const script = path.join(HOOKS_DIR, scriptName);
  if (!fs.existsSync(script)) return;
  const r = spawnSync(process.execPath, [script], {
    input: JSON.stringify(payload),
    encoding: 'utf8',
    timeout: 10000,
    cwd: ROOT,
  });
  const out = (r.stdout || '').trim();
  if (out) console.log(`[ecc:${scriptName}] ${out.slice(0, 500)}`);
  if (r.status === 2) failed = true;
}
if (tool === 'Bash' && cmd) runEccHook('post-bash-dispatcher.js', { tool_name: 'Bash', tool_input: { command: cmd }, exit_code: exitCode });
if ((tool === 'Edit' || tool === 'Write') && file) {
  runEccHook('post-edit-console-warn.js', { tool_name: tool, tool_input: { file_path: file } });
}

console.log(failed ? '[arena:post-tool] VERDICT: ACTION REQUISE' : '[arena:post-tool] VERDICT: OK');
process.exit(failed ? 2 : 0);
