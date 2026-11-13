#!/usr/bin/env node
'use strict';
/**
 * ecc-arena — CLI unifiée ECC pour Arena AI.
 *
 * Arena n'a pas de système natif Claude Code (pas de plugin, pas de slash,
 * pas de subagent_type, pas d'événements hooks). Ce CLI charge les composants
 * ECC installés (`.claude/`) et produit des prompts/procédures que l'agent
 * Arena suit réellement. Voir `.arena/ARENA.md`.
 *
 * Usage:
 *   node .arena/scripts/ecc-arena.js list-agents [--json]
 *   node .arena/scripts/ecc-arena.js list-skills [--json]
 *   node .arena/scripts/ecc-arena.js list-commands [--json]
 *   node .arena/scripts/ecc-arena.js agent <nom> "<tâche>" [--json]
 *   node .arena/scripts/ecc-arena.js skill <nom> [--json]
 *   node .arena/scripts/ecc-arena.js command <nom> [--json]
 *   node .arena/scripts/ecc-arena.js doctor [--json]
 *   node .arena/scripts/ecc-arena.js memory <args...>   (passe-plat vers ECC memory.js)
 */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const CLAUDE_DIR = path.join(ROOT, '.claude');
const AGENTS_DIR = path.join(CLAUDE_DIR, 'agents');
const SKILLS_DIR = path.join(CLAUDE_DIR, 'skills');
const COMMANDS_DIR = path.join(CLAUDE_DIR, 'commands');
const TOOL_MAP = JSON.parse(fs.readFileSync(path.join(ROOT, '.arena', 'agents', 'tool-map.json'), 'utf8'));

function parseFrontmatter(text) {
  const m = text.match(/^---\n([\s\S]*?)\n---/);
  if (!m) return {};
  const out = {};
  for (const line of m[1].split('\n')) {
    const i = line.indexOf(':');
    if (i > 0) out[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  return out;
}

function listAgents() {
  return fs.readdirSync(AGENTS_DIR).filter(f => f.endsWith('.md')).sort().map(f => {
    const text = fs.readFileSync(path.join(AGENTS_DIR, f), 'utf8');
    const fm = parseFrontmatter(text);
    return { name: fm.name || f.slice(0, -3), file: f, description: fm.description || '', tools: fm.tools || '', model: fm.model || '' };
  });
}

function listSkills() {
  return fs.readdirSync(SKILLS_DIR, { withFileTypes: true })
    .filter(d => d.isDirectory())
    .map(d => d.name)
    .sort()
    .map(name => {
      const p = path.join(SKILLS_DIR, name, 'SKILL.md');
      let description = '';
      if (fs.existsSync(p)) {
        const fm = parseFrontmatter(fs.readFileSync(p, 'utf8'));
        description = fm.description || '';
      }
      return { name, description };
    });
}

function listCommands() {
  return fs.readdirSync(COMMANDS_DIR).filter(f => f.endsWith('.md')).sort().map(f => {
    const fm = parseFrontmatter(fs.readFileSync(path.join(COMMANDS_DIR, f), 'utf8'));
    return { name: f.slice(0, -3), file: f, description: fm.description || '' };
  });
}

function arenaToolsFor(eccTools) {
  return (eccTools || '').split(',').map(t => t.trim()).filter(Boolean).map(t => {
    const entry = TOOL_MAP.mapping[t];
    return entry ? `${t} → ${entry.arena}` : `${t} → (non mappé, voir tool-map.json)`;
  });
}

function cmdAgent(name, task, asJson) {
  const agents = listAgents();
  const agent = agents.find(a => a.name === name);
  if (!agent) {
    console.error(`Agent inconnu : ${name}. Voir : node .arena/scripts/ecc-arena.js list-agents`);
    process.exit(1);
  }
  const filePath = path.join(AGENTS_DIR, agent.file);
  const body = fs.readFileSync(filePath, 'utf8');
  const prompt = [
    `# Agent ECC chargé dans Arena : ${agent.name}`,
    ``,
    `> Adaptation manuelle (docs/MANUAL-ADAPTATION-GUIDE.md d'ECC) : Arena n'a pas`,
    `> d'outil subagent_type. L'agent Arena principal suit les instructions ci-dessous`,
    `> en utilisant le mapping d'outils Arena. Ce n'est PAS une exécution native`,
    `> de sous-agent Claude Code.`,
    ``,
    `## Tâche`,
    task || '(aucune tâche fournie)',
    ``,
    `## Outils ECC → Arena`,
    ...arenaToolsFor(agent.tools).map(t => `- ${t}`),
    ``,
    `## Instructions de l'agent (source : .claude/agents/${agent.file})`,
    ``,
    body,
    ``,
    `## Rappel Arena`,
    `- Suivre les instructions ci-dessus étape par étape.`,
    `- Utiliser read_file / bash / write_file / edit_file selon le mapping.`,
    `- Terminer par un rapport : ce qui a été fait, validé, et ce qui ne l'a pas été.`,
  ].join('\n');
  if (asJson) {
    console.log(JSON.stringify({ agent: agent.name, tools: agent.tools, arenaTools: arenaToolsFor(agent.tools), prompt }, null, 2));
  } else {
    console.log(prompt);
  }
}

function cmdSkill(name, asJson) {
  const skills = listSkills();
  const skill = skills.find(s => s.name === name);
  if (!skill) {
    console.error(`Skill inconnu : ${name}. Voir : node .arena/scripts/ecc-arena.js list-skills`);
    process.exit(1);
  }
  const p = path.join(SKILLS_DIR, name, 'SKILL.md');
  const body = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '(SKILL.md introuvable)';
  const out = [
    `# Skill ECC chargé dans Arena : ${name}`,
    ``,
    `> Source : .claude/skills/${name}/SKILL.md — lecture directe, aucune exécution native requise.`,
    ``,
    body,
  ].join('\n');
  if (asJson) console.log(JSON.stringify({ skill: name, content: body }, null, 2));
  else console.log(out);
}

function cmdCommand(name, asJson) {
  const cmds = listCommands();
  const cmd = cmds.find(c => c.name === name);
  if (!cmd) {
    console.error(`Commande inconnue : ${name}. Voir : node .arena/scripts/ecc-arena.js list-commands`);
    process.exit(1);
  }
  const body = fs.readFileSync(path.join(COMMANDS_DIR, cmd.file), 'utf8');
  const out = [
    `# Commande ECC dans Arena : /${name}`,
    ``,
    `> Arena n'a pas de système slash natif. Suivre la procédure ci-dessous`,
    `> (skill + agent + workflow associés). Source : .claude/commands/${cmd.file}`,
    ``,
    body,
    ``,
    `## Traduction Arena`,
    `- Charger les skills référencés par la commande (voir skills/INDEX.md).`,
    `- Invoquer les agents référencés via : node .arena/scripts/ecc-arena.js agent <nom> "<tâche>"`,
    `- Suivre le workflow correspondant dans .arena/workflows/ si applicable.`,
  ].join('\n');
  if (asJson) console.log(JSON.stringify({ command: name, content: body }, null, 2));
  else console.log(out);
}

function cmdDoctor(asJson) {
  const checks = [];
  const check = (label, ok, detail) => checks.push({ label, ok, detail });
  check('Agents (.claude/agents)', fs.existsSync(AGENTS_DIR) && listAgents().length > 0, `${listAgents().length} agents`);
  check('Skills (.claude/skills)', fs.existsSync(SKILLS_DIR) && listSkills().length > 0, `${listSkills().length} skills`);
  check('Commands (.claude/commands)', fs.existsSync(COMMANDS_DIR) && listCommands().length > 0, `${listCommands().length} commandes`);
  check('Rules (.claude/rules/ecc)', fs.existsSync(path.join(CLAUDE_DIR, 'rules', 'ecc')), 'rules/ecc présent');
  check('Hooks settings (.claude/settings.json)', fs.existsSync(path.join(CLAUDE_DIR, 'settings.json')), 'settings.json présent');
  check('Hook scripts (.claude/scripts/hooks)', fs.existsSync(path.join(CLAUDE_DIR, 'scripts', 'hooks')), 'scripts/hooks présent');
  check('Install-state claude-project', fs.existsSync(path.join(CLAUDE_DIR, 'ecc', 'install-state.json')), 'install-state.json présent');
  check('Install-state antigravity (.agents)', fs.existsSync(path.join(ROOT, '.agents', 'ecc-install-state.json')), 'présent');
  check('Install-state copilot (.github)', fs.existsSync(path.join(ROOT, '.github', 'ecc-install-state.json')), 'présent');
  check('Install-state cursor (.cursor)', fs.existsSync(path.join(ROOT, '.cursor', 'ecc-install-state.json')), 'présent');
  check('Fichier existant préservé (.github/workflows/tmp-fleet-fetch.yml)', fs.existsSync(path.join(ROOT, '.github', 'workflows', 'tmp-fleet-fetch.yml')), 'présent');
  check('Adaptateur Arena (.arena/ARENA.md)', fs.existsSync(path.join(ROOT, '.arena', 'ARENA.md')), 'présent');
  const failed = checks.filter(c => !c.ok);
  const result = { ok: failed.length === 0, checks, failed: failed.length };
  if (asJson) console.log(JSON.stringify(result, null, 2));
  else {
    for (const c of checks) console.log(`${c.ok ? '✅' : '❌'} ${c.label} — ${c.detail}`);
    console.log(`\n${result.ok ? '✅ Installation saine' : `❌ ${failed.length} échec(s)`}`);
  }
  process.exit(result.ok ? 0 : 1);
}

function usage() {
  console.log(`ecc-arena — CLI ECC pour Arena AI

Usage:
  node .arena/scripts/ecc-arena.js list-agents [--json]
  node .arena/scripts/ecc-arena.js list-skills [--json]
  node .arena/scripts/ecc-arena.js list-commands [--json]
  node .arena/scripts/ecc-arena.js agent <nom> "<tâche>" [--json]
  node .arena/scripts/ecc-arena.js skill <nom> [--json]
  node .arena/scripts/ecc-arena.js command <nom> [--json]
  node .arena/scripts/ecc-arena.js doctor [--json]
  node .arena/scripts/ecc-arena.js memory <args...>   (passe-plat ECC memory.js)

Voir .arena/ARENA.md pour la documentation complète.`);
}

const args = process.argv.slice(2);
const asJson = args.includes('--json');
const clean = args.filter(a => a !== '--json');
const [cmd, ...rest] = clean;

switch (cmd) {
  case 'list-agents':
    if (asJson) console.log(JSON.stringify(listAgents(), null, 2));
    else listAgents().forEach(a => console.log(`${a.name} — ${a.description.slice(0, 120)}`));
    break;
  case 'list-skills':
    if (asJson) console.log(JSON.stringify(listSkills(), null, 2));
    else listSkills().forEach(s => console.log(`${s.name} — ${s.description.slice(0, 120)}`));
    break;
  case 'list-commands':
    if (asJson) console.log(JSON.stringify(listCommands(), null, 2));
    else listCommands().forEach(c => console.log(`/${c.name} — ${c.description.slice(0, 120)}`));
    break;
  case 'agent':
    cmdAgent(rest[0], rest.slice(1).join(' '), asJson);
    break;
  case 'skill':
    cmdSkill(rest[0], asJson);
    break;
  case 'command':
    cmdCommand(rest[0], asJson);
    break;
  case 'doctor':
    cmdDoctor(asJson);
    break;
  case 'memory': {
    const eccMemory = path.join(ROOT, '.arena', 'scripts', 'memory-cli.js');
    const script = fs.existsSync(eccMemory) ? eccMemory : path.join(CLAUDE_DIR, 'scripts', 'memory.js');
    if (!fs.existsSync(script)) {
      console.error('memory.js introuvable (ni /tmp/ECC ni .claude/scripts). Réinstaller ECC.');
      process.exit(1);
    }
    const r = spawnSync(process.execPath, [script, ...rest], { stdio: 'inherit', cwd: ROOT });
    process.exit(r.status ?? 1);
    break;
  }
  default:
    usage();
    process.exit(cmd ? 1 : 0);
}
