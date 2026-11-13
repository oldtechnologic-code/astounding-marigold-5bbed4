#!/usr/bin/env node
'use strict';
/**
 * arena-agents — activation des 71 agents ECC dans Arena.
 *
 * Génère pour CHAQUE agent un prompt d'activation autonome
 * (.arena/agents/prompts/<nom>.md) contenant :
 *   - identité + description
 *   - mapping d'outils Arena RÉEL (et signalement des outils indisponibles)
 *   - contexte projet borné
 *   - extraits des skills que l'agent référence réellement (arêtes du graphe)
 *   - contrat de sortie (compte rendu + verdict + limites)
 *
 * Commandes :
 *   build                 génère/rafraîchit les 71 prompts
 *   list [--json]         liste les agents avec statut d'opérationnalité
 *   show <agent>          affiche le prompt d'activation
 *   matrix                tableau d'opérationnalité (outils, MCP, skills)
 *   check                 vérifie que chaque prompt existe et est non vide
 */
const fs = require('fs');
const path = require('path');
const { PROJECT_ROOT, readJson, writeText, rel, parseFrontmatter } = require('../lib/core');
const registry = require('../lib/registry');

const OUT_DIR = path.join(PROJECT_ROOT, '.arena', 'agents', 'prompts');
const PROFILE = readJson(path.join(PROJECT_ROOT, '.arena', 'data', 'project-profile.json'), {});

const TOOL_MAP = readJson(path.join(PROJECT_ROOT, '.arena', 'agents', 'tool-map.json'), { mapping: {} });

const ARENA_TOOLS = {
  Read: 'read_file', Grep: 'bash (rg)', Glob: 'bash (find / ls)', Bash: 'bash',
  Write: 'write_file', Edit: 'edit_file', NotebookEdit: 'bash (python3)', TodoWrite: 'plan explicite',
  WebFetch: 'fetch_page', WebSearch: 'web_search', Task: 'AUCUN (exécution séquentielle)',
  MultiEdit: 'edit_file (appels successifs)',
};

function classify(agent) {
  const unmapped = agent.tools.filter(t => !ARENA_TOOLS[t]);
  const degraded = Boolean(PROFILE.unavailableAgents && PROFILE.unavailableAgents.agents && PROFILE.unavailableAgents.agents[agent.name]);
  let status = 'operational';
  if (unmapped.length || degraded) status = 'degraded';
  return { unmapped, degraded, status, reason: degraded ? PROFILE.unavailableAgents.agents[agent.name] : (unmapped.length ? `outils non mappés: ${unmapped.join(', ')}` : null) };
}

function projectContextBrief() {
  const files = ['AGENTS.md', 'package.json'];
  const parts = [];
  for (const f of files) {
    const full = path.join(PROJECT_ROOT, f);
    if (!fs.existsSync(full)) continue;
    parts.push(`### ${f}\n\`\`\`\n${fs.readFileSync(full, 'utf8').slice(0, 900)}\n\`\`\``);
  }
  return parts.join('\n\n');
}

function skillsFor(agentName, reg, graph) {
  const edges = readJson(path.join(PROJECT_ROOT, '.arena', 'data', 'edges.json'), { edges: [] }).edges || [];
  return edges.filter(e => e.from === `agent:${agentName}` && e.kind === 'references-skill').map(e => e.to.replace('skill:', ''));
}

function buildPrompt(agent) {
  const cls = classify(agent);
  const raw = fs.readFileSync(agent.file, 'utf8');
  const { body } = parseFrontmatter(raw);

  const skills = skillsFor(agent.name);
  const skillSections = skills.slice(0, 4).map(s => {
    const p = path.join(PROJECT_ROOT, '.claude', 'skills', s, 'SKILL.md');
    if (!fs.existsSync(p)) return `- \`${s}\` (SKILL.md absent)`;
    const text = fs.readFileSync(p, 'utf8');
    const firstHeading = (/^#\s+(.+)$/m.exec(text) || [, ''])[1];
    const desc = (/^description:\s*(.+)$/m.exec(text) || [, ''])[1];
    return `#### ${s}\n${desc || firstHeading}\n\n<details><summary>extrait SKILL.md</summary>\n\n\`\`\`\n${text.slice(0, 900)}\n\`\`\`\n\n</details>`;
  }).join('\n\n');

  const toolLines = agent.tools.map(t => `- \`${t}\` → ${ARENA_TOOLS[t] || '**indisponible**'}`).join('\n');

  return `# Agent ECC → Arena : ${agent.name}

> Prompt d'activation généré le ${new Date().toISOString().slice(0, 10)} depuis
> \`.claude/agents/${agent.name}.md\` (source de vérité). Ne pas éditer à la main :
> régénérer avec \`node .arena/scripts/arena-agents.js build\`.

**Statut d'opérationnalité dans Arena : ${cls.status.toUpperCase()}**
${cls.reason ? `\n⚠️ ${cls.reason}\n` : ''}
---

## 1. Identité et rôle

- **Nom :** \`${agent.name}\`
- **Modèle déclaré dans ECC :** \`${agent.model || 'non spécifié'}\` (informatif : Arena utilise la session active)
- **Description :** ${agent.description}

## 2. Outils

${toolLines || '(aucun outil déclaré)'}

Règles d'usage Arena :
- Un outil indisponible n'est **jamais simulé** : si le rôle l'exige, déclare la limite.
- Ne jamais afficher de secret ; ne jamais contourner un garde-fou avec \`--no-verify\`.
- Toute commande destructive exige une sauvegarde préalable et une justification.

## 3. Contexte projet (borné)

${projectContextBrief()}

## 4. Skills associés (arêtes réelles du graphe de dépendances)

${skillSections || '(aucun skill référencé par cet agent)'}

## 5. Instructions de l'agent (corps ECC, source : \`.claude/agents/${agent.name}.md\`)

${body.slice(0, 6000)}

## 6. Contrat de sortie Arena

Termine TOUJOURS par :

\`\`\`
## Compte rendu
- Ce que j'ai fait (avec preuves : commandes exécutées, fichiers lus/modifiés)
- Ce que j'ai vérifié (résultats réels, pas d'estimation)
- Ce que je n'ai PAS pu faire (limite technique, droit, réseau) 
- Verdict : OK | À CORRIGER | BLOQUÉ
\`\`\`

Enregistrement dans un run orchestré :
\`node .arena/scripts/arena-orch.js record --run <id> --step <étape> --status done --verdict "<verdict>" --summary "<résumé>" --artifact <fichier>\`
`;
}

function build() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const reg = registry.loadRegistry();
  let count = 0;
  const matrix = [];
  for (const agent of reg.agents) {
    const prompt = buildPrompt(agent);
    writeText(path.join(OUT_DIR, `${agent.name}.md`), prompt);
    count += 1;
    const cls = classify(agent);
    matrix.push({
      name: agent.name, tools: agent.tools, model: agent.model,
      status: cls.status, reason: cls.reason,
      skills: skillsFor(agent.name).length,
      promptBytes: Buffer.byteLength(prompt),
      prompt: rel(path.join(OUT_DIR, `${agent.name}.md`)),
    });
  }
  const summary = {
    generatedAt: new Date().toISOString(),
    total: count,
    operational: matrix.filter(m => m.status === 'operational').length,
    degraded: matrix.filter(m => m.status === 'degraded').length,
    agents: matrix,
  };
  writeText(path.join(PROJECT_ROOT, '.arena', 'data', 'agent-matrix.json'), JSON.stringify(summary, null, 2));
  const md = [
    '# Matrice d’opérationnalité des agents — Arena',
    '',
    `Généré : ${summary.generatedAt}`,
    '',
    `- Agents : **${summary.total}**`,
    `- Opérationnels (tous outils disponibles dans Arena) : **${summary.operational}**`,
    `- Dégradés (outil MCP indisponible ou outil non mappé) : **${summary.degraded}**`,
    '',
    '| Agent | Outils ECC | Statut | Raison | Skills liés | Prompt |',
    '|---|---|---|---|---|---|',
    ...matrix.map(m => `| \`${m.name}\` | ${m.tools.join(', ') || '—'} | ${m.status} | ${m.reason || '—'} | ${m.skills} | \`${m.prompt}\` |`),
  ].join('\n');
  writeText(path.join(PROJECT_ROOT, '.arena', 'agents', 'MATRIX.md'), md);
  console.log(`${count} prompts générés dans ${rel(OUT_DIR)}`);
  console.log(`Opérationnels: ${summary.operational} · Dégradés: ${summary.degraded}`);
  console.log(`Matrice: .arena/agents/MATRIX.md`);
}

const argv = process.argv.slice(2);
const cmd = argv[0];

if (cmd === 'build') { build(); process.exit(0); }

if (cmd === 'list') {
  const reg = registry.loadRegistry();
  const json = argv.includes('--json');
  const rows = reg.agents.map(a => {
    const cls = classify(a);
    return { name: a.name, status: cls.status, reason: cls.reason, tools: a.tools, model: a.model };
  });
  if (json) console.log(JSON.stringify(rows, null, 2));
  else for (const r of rows) console.log(`${r.status === 'operational' ? '✅' : '⚠️ '} ${r.name.padEnd(26)} ${r.status.padEnd(12)} ${r.reason || ''}`);
  process.exit(0);
}

if (cmd === 'show') {
  const name = argv[1];
  const p = path.join(OUT_DIR, `${name}.md`);
  if (!fs.existsSync(p)) { console.error(`prompt absent: ${name}. Lancer : arena-agents.js build`); process.exit(1); }
  process.stdout.write(fs.readFileSync(p, 'utf8'));
  process.exit(0);
}

if (cmd === 'matrix') {
  const m = readJson(path.join(PROJECT_ROOT, '.arena', 'data', 'agent-matrix.json'), null);
  if (!m) { console.error('matrice absente : lancer build'); process.exit(1); }
  console.log(`${m.total} agents — ${m.operational} opérationnels, ${m.degraded} dégradés`);
  for (const a of m.agents.filter(x => x.status !== 'operational')) console.log(`⚠️  ${a.name} : ${a.reason}`);
  process.exit(0);
}

if (cmd === 'check') {
  const reg = registry.loadRegistry();
  const missing = [];
  const short = [];
  for (const a of reg.agents) {
    const p = path.join(OUT_DIR, `${a.name}.md`);
    if (!fs.existsSync(p)) missing.push(a.name);
    else if (fs.statSync(p).size < 500) short.push(a.name);
  }
  const ok = missing.length === 0 && short.length === 0;
  console.log(`${reg.agents.length} agents — prompts manquants: ${missing.length}, trop courts: ${short.length}`);
  if (missing.length) console.log(`  manquants: ${missing.join(', ')}`);
  if (short.length) console.log(`  trop courts: ${short.join(', ')}`);
  console.log(ok ? '✅ tous les prompts sont présents' : '❌ prompts incomplets');
  process.exit(ok ? 0 : 1);
}

console.log(`arena-agents — activation des agents ECC

  node .arena/scripts/arena-agents.js build       génère les 71 prompts + matrice
  node .arena/scripts/arena-agents.js list        statut d'opérationnalité
  node .arena/scripts/arena-agents.js show <nom>  prompt d'activation
  node .arena/scripts/arena-agents.js matrix      résumé de la matrice
  node .arena/scripts/arena-agents.js check       vérification de complétude`);
process.exit(cmd ? 1 : 0);
