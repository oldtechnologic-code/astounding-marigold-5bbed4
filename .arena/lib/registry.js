'use strict';
/**
 * Registre unifié ECC pour Arena : agents, skills, commandes, règles, workflows,
 * et le GRAPHE DE DÉPENDANCES réel entre eux.
 *
 * Sources de vérité (lues, jamais copiées à la main) :
 *  - .claude/agents/*.md              (frontmatter tools/model + corps)
 *  - .claude/skills/<nom>/SKILL.md
 *  - .claude/commands/*.md
 *  - .claude/rules/ecc/**\/*.md
 *  - /tmp/ECC/docs/COMMAND-REGISTRY.json (registre officiel ECC : primaryAgents/skills/type)
 *    → copié dans .arena/data/command-registry.json pour survivre à la perte de /tmp
 *
 * Le graphe est reconstruit par `ecc-arena2 graph build` et persisté dans
 * .arena/data/dependency-graph.json (compteurs + arêtes + agents orphelins).
 */
const fs = require('fs');
const path = require('path');
const {
  PROJECT_ROOT, parseFrontmatter, tokenize, uniq, readJson, writeJson, rel,
} = require('./core');

const CLAUDE = path.join(PROJECT_ROOT, '.claude');
const DATA = path.join(PROJECT_ROOT, '.arena', 'data');
const GRAPH_FILE = path.join(DATA, 'dependency-graph.json');
const REGISTRY_SNAPSHOT = path.join(DATA, 'command-registry.json');

function ensureData() {
  fs.mkdirSync(DATA, { recursive: true });
}

function readFrontmatterFile(file) {
  const text = fs.readFileSync(file, 'utf8');
  const { data, body } = parseFrontmatter(text);
  return { data, body, text };
}

let _cache = null;

function loadRegistry({ fresh = false } = {}) {
  if (_cache && !fresh) return _cache;

  // --- Agents ---
  const agentsDir = path.join(CLAUDE, 'agents');
  const agents = fs.readdirSync(agentsDir).filter(f => f.endsWith('.md')).sort().map(file => {
    const full = path.join(agentsDir, file);
    const { data, body, text } = readFrontmatterFile(full);
    const name = data.name || file.replace(/\.md$/, '');
    const tools = typeof data.tools === 'string'
      ? data.tools.split(',').map(t => t.trim()).filter(Boolean)
      : (data.tools || []);
    return {
      name,
      description: data.description || '',
      tools,
      model: data.model || '',
      file: full,
      relPath: rel(full),
      bytes: Buffer.byteLength(text),
      bodyTokens: tokenize(`${name} ${data.description || ''}`),
    };
  });

  // --- Skills ---
  const skillsDir = path.join(CLAUDE, 'skills');
  const skills = fs.readdirSync(skillsDir, { withFileTypes: true })
    .filter(d => d.isDirectory())
    .map(d => d.name)
    .sort()
    .map(name => {
      const file = path.join(skillsDir, name, 'SKILL.md');
      const exists = fs.existsSync(file);
      const { data, body, text } = exists ? readFrontmatterFile(file) : { data: {}, body: '', text: '' };
      const heading = (/^#\s+(.+)$/m.exec(body) || [, ''])[1];
      return {
        name,
        description: (typeof data.description === 'string' ? data.description : '') || heading,
        hasSkillMd: exists,
        file,
        relPath: rel(file),
        bytes: Buffer.byteLength(text),
        bodyTokens: tokenize(`${name} ${typeof data.description === 'string' ? data.description : ''} ${heading}`),
      };
    });

  // --- Commands ---
  const commandsDir = path.join(CLAUDE, 'commands');
  const commands = fs.readdirSync(commandsDir).filter(f => f.endsWith('.md')).sort().map(file => {
    const full = path.join(commandsDir, file);
    const { data, body, text } = readFrontmatterFile(full);
    const name = file.replace(/\.md$/, '');
    const h1 = (/^#\s+(.+)$/m.exec(body) || [, ''])[1];
    return {
      name,
      description: (typeof data.description === 'string' ? data.description : '') || h1,
      argumentHint: typeof data['argument-hint'] === 'string' ? data['argument-hint'] : '',
      file: full,
      relPath: rel(full),
      bytes: Buffer.byteLength(text),
      bodyTokens: tokenize(`${name} ${body.slice(0, 4000)}`),
    };
  });

  // --- Rules ---
  const rulesDir = path.join(CLAUDE, 'rules', 'ecc');
  const rules = [];
  if (fs.existsSync(rulesDir)) {
    const walk = dir => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, e.name);
        if (e.isDirectory()) walk(full);
        else if (e.name.endsWith('.md')) {
          rules.push({ name: path.relative(rulesDir, full).replace(/\.md$/, ''), file: full, relPath: rel(full) });
        }
      }
    };
    walk(rulesDir);
    rules.sort((a, b) => a.name.localeCompare(b.name));
  }

  // --- Registre officiel ECC (snapshot local) ---
  let official = readJson(REGISTRY_SNAPSHOT, null);
  if (!official || !Array.isArray(official.commands)) {
    const source = '/tmp/ECC/docs/COMMAND-REGISTRY.json';
    const fallback = readJson(source, null);
    if (fallback && Array.isArray(fallback.commands)) {
      ensureData();
      writeJson(REGISTRY_SNAPSHOT, fallback);
      official = fallback;
    }
  }
  const officialByCommand = new Map();
  if (official && Array.isArray(official.commands)) {
    for (const c of official.commands) officialByCommand.set(c.command, c);
  }

  _cache = {
    loadedAt: new Date().toISOString(),
    agents,
    skills,
    commands,
    rules,
    officialByCommand,
    officialAvailable: Boolean(official),
    byName: {
      agent: new Map(agents.map(a => [a.name, a])),
      skill: new Map(skills.map(s => [s.name, s])),
      command: new Map(commands.map(c => [c.name, c])),
    },
  };
  return _cache;
}

/**
 * Graphe de dépendances réel.
 * Arêtes vérifiées :
 *  - command -> agent   (registre officiel ECC ; sinon détection textuelle)
 *  - command -> skill   (registre officiel ECC ; sinon détection textuelle)
 *  - agent   -> skill   (détection textuelle sur le corps de l'agent)
 *  - skill   -> command (skills cités dans les commandes)
 * Chaque arête porte sa source : 'official' | 'text-scan'.
 */
function buildGraph() {
  const reg = loadRegistry({ fresh: true });
  const agentNames = reg.agents.map(a => a.name);
  const skillNames = reg.skills.map(s => s.name);
  const edges = [];
  const unresolvedCommandRefs = [];

  const agentRe = new Map(agentNames.map(n => [n, new RegExp(`(?<![a-z0-9-])${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![a-z0-9-])`)]));
  const skillRe = new Map(skillNames.map(n => [n, new RegExp(`(?<![a-z0-9-])${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![a-z0-9-])`)]));

  // command -> agent / skill
  for (const cmd of reg.commands) {
    const official = reg.officialByCommand.get(cmd.name);
    const text = fs.readFileSync(cmd.file, 'utf8').toLowerCase();

    let agentsForCmd = [];
    let source = 'text-scan';
    if (official && Array.isArray(official.allAgents) && official.allAgents.length > 0) {
      agentsForCmd = official.allAgents.filter(a => reg.byName.agent.has(a));
      source = 'official';
      const unknown = official.allAgents.filter(a => !reg.byName.agent.has(a));
      for (const u of unknown) unresolvedCommandRefs.push({ command: cmd.name, missingAgent: u });
    } else {
      agentsForCmd = agentNames.filter(a => agentRe.get(a).test(text));
    }
    for (const a of uniq(agentsForCmd)) edges.push({ from: `command:${cmd.name}`, to: `agent:${a}`, kind: 'invokes', source });

    let skillsForCmd = [];
    let skillSource = 'text-scan';
    if (official && Array.isArray(official.skills) && official.skills.length > 0) {
      skillsForCmd = official.skills.filter(s => reg.byName.skill.has(s));
      skillSource = 'official';
    } else {
      skillsForCmd = skillNames.filter(s => skillRe.get(s).test(text));
    }
    for (const s of uniq(skillsForCmd)) edges.push({ from: `command:${cmd.name}`, to: `skill:${s}`, kind: 'uses-skill', source: skillSource });

    cmd.official = official ? {
      type: official.type,
      primaryAgents: official.primaryAgents || [],
      allAgents: official.allAgents || [],
      skills: official.skills || [],
    } : null;
  }

  // agent -> skill (le corps de l'agent cite des skills)
  for (const agent of reg.agents) {
    const text = fs.readFileSync(agent.file, 'utf8').toLowerCase();
    for (const s of skillNames) {
      if (skillRe.get(s).test(text)) edges.push({ from: `agent:${agent.name}`, to: `skill:${s}`, kind: 'references-skill', source: 'text-scan' });
    }
  }

  // compteurs
  const inDegree = new Map();
  const outDegree = new Map();
  const bump = (map, k) => map.set(k, (map.get(k) || 0) + 1);
  for (const e of edges) {
    bump(outDegree, e.from);
    bump(inDegree, e.to);
  }

  const agentsUsedByCommands = new Set(edges.filter(e => e.kind === 'invokes').map(e => e.to.slice('agent:'.length)));
  const skillsUsedByCommands = new Set(edges.filter(e => e.kind === 'uses-skill').map(e => e.to.slice('skill:'.length)));
  const skillsReferencedByAgents = new Set(edges.filter(e => e.kind === 'references-skill').map(e => e.to.slice('skill:'.length)));
  const commandsWithAgent = new Set(edges.filter(e => e.kind === 'invokes').map(e => e.from.slice('command:'.length)));

  const graph = {
    builtAt: new Date().toISOString(),
    nodes: {
      agents: reg.agents.length,
      skills: reg.skills.length,
      commands: reg.commands.length,
      rules: reg.rules.length,
    },
    edges: edges.length,
    byKind: {
      invokes: edges.filter(e => e.kind === 'invokes').length,
      'uses-skill': edges.filter(e => e.kind === 'uses-skill').length,
      'references-skill': edges.filter(e => e.kind === 'references-skill').length,
    },
    bySource: {
      official: edges.filter(e => e.source === 'official').length,
      'text-scan': edges.filter(e => e.source === 'text-scan').length,
    },
    coverage: {
      agentsReachableFromCommands: agentsUsedByCommands.size,
      agentsNeverReferencedByCommand: reg.agents.map(a => a.name).filter(n => !agentsUsedByCommands.has(n)),
      skillsReachableFromCommands: skillsUsedByCommands.size,
      skillsReferencedByAgents: skillsReferencedByAgents.size,
      commandsWithAtLeastOneAgent: commandsWithAgent.size,
      commandsWithoutAgent: reg.commands.map(c => c.name).filter(n => !commandsWithAgent.has(n)),
    },
    topAgentsByInDegree: [...inDegree.entries()]
      .filter(([k]) => k.startsWith('agent:'))
      .sort((a, b) => b[1] - a[1]).slice(0, 15)
      .map(([k, v]) => ({ agent: k.slice(6), incoming: v })),
    topSkillsByInDegree: [...inDegree.entries()]
      .filter(([k]) => k.startsWith('skill:'))
      .sort((a, b) => b[1] - a[1]).slice(0, 15)
      .map(([k, v]) => ({ skill: k.slice(6), incoming: v })),
    unresolvedCommandRefs,
    officialRegistryAvailable: reg.officialAvailable,
  };

  ensureData();
  writeJson(GRAPH_FILE, graph);
  writeJson(path.join(DATA, 'edges.json'), { builtAt: graph.builtAt, edges });

  // persiste aussi les index machine pour l'orchestrateur
  writeJson(path.join(DATA, 'agents.json'), reg.agents.map(a => ({
    name: a.name, description: a.description, tools: a.tools, model: a.model, relPath: a.relPath,
  })));
  writeJson(path.join(DATA, 'skills.json'), reg.skills.map(s => ({
    name: s.name, description: s.description, relPath: s.relPath,
  })));
  writeJson(path.join(DATA, 'commands.json'), reg.commands.map(c => ({
    name: c.name, description: c.description, official: c.official, relPath: c.relPath,
  })));

  return graph;
}

function loadGraph() {
  return readJson(GRAPH_FILE, null);
}

module.exports = {
  DATA,
  GRAPH_FILE,
  loadRegistry,
  buildGraph,
  loadGraph,
  ensureData,
};
