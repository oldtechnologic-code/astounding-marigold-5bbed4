# Hooks ECC — traduction Arena

## Le problème

ECC définit ses hooks pour le modèle d'événements de **Claude Code** :
`PreToolUse`, `PostToolUse`, `SessionStart`, `SessionEnd`, `PreCompact`, `Stop`,
`UserPromptSubmit`, `PostToolUseFailure`. Ces événements sont émis par Claude Code
lorsqu'il appelle ses outils. **Arena n'émet aucun de ces événements** :
ses outils (`bash`, `read_file`, `write_file`, `edit_file`, `start_process`, …)
sont appelés directement par l'agent, sans dispatcher intermédiaire.

**Conséquence honnête : les hooks ECC ne s'exécutent pas automatiquement dans Arena.**
Les scripts existent et sont testables individuellement, mais rien ne les déclenche.

## Ce que fait cette adaptation

### 1. Intent traduit en instructions permanentes

Chaque hook ECC exprime une discipline. Elle est reprise dans `.arena/ARENA.md` §7
et appliquée par l'agent Arena à chaque action. Exemples :

| Hook ECC (Claude) | Intent | Équivalent Arena (manuel) |
|---|---|---|
| `pre:bash` (gateguard) | Bloquer les commandes dangereuses | L'agent vérifie chaque commande `bash` avant exécution (pas de `rm -rf`, pas de `--no-verify`, pas de secrets en clair) |
| `pre:write` (doc warning) | Avertir sur les fichiers doc | L'agent justifie toute création de `.md` |
| `pre:edit-write` (suggest-compact) | Suggérer compaction si contexte plein | L'agent compacte stratégiquement (`strategic-compact` skill) |
| `post:edit` (console warn) | Détecter `console.log` | L'agent vérifie le diff avant de terminer |
| `post:bash` (build complete) | Analyser les builds | L'agent lit la sortie du build et agit |
| `session:start` | Charger contexte borné + état projet | L'agent lit `ARENA.md`, consulte la mémoire, vérifie `git status` |
| `session:end` | Persister résumé de session | L'agent sauvegarde les décisions dans le memory vault |
| `stop` (format/typecheck) | Gate qualité après edits | L'agent lance `tsc`, `lint`, tests avant de déclarer terminé |
| `pre:compact` | Sauver état avant compaction | L'agent sauvegarde dans le vault avant de compacter |

### 2. Simulateurs invocables manuellement

```bash
# Tests unitaires des simulateurs (7 tests)
node --test .arena/tests/hooks.test.js

# Avant une action bash
node .arena/hooks/pre-tool.js --tool Bash --cmd "npm run build"

# Après une action
node .arena/hooks/post-tool.js --tool Bash --cmd "npm run build" --exit 0

# Début / fin de session (Arena)
node .arena/hooks/session-start.js
node .arena/hooks/session-end.js
```

Ces scripts appellent les **vrais scripts ECC** de `.claude/scripts/hooks/`
et affichent le verdict (allow / warn / block). Ils sont **manuels** :
l'agent Arena (ou l'utilisateur) les invoque quand il le juge utile.
Ils ne remplacent pas un dispatcher automatique.

### 3. Définitions

`arena-hooks.json` décrit les hooks Arena (simulés) avec leur équivalent ECC,
leur déclencheur manuel et leur script. C'est un contrat de discipline, pas un
mécanisme d'exécution automatique.

## MCP — non compatible

ECC configure des serveurs MCP (`mcp-configs/mcp-servers.json`, défaut : `chrome-devtools`).
Arena expose des **connecteurs** (`call_connector_tool` : Notion, Slack, GitHub, …),
pas des serveurs MCP stdio. Aucun serveur MCP ECC n'est donc installé ni testé.
Si un besoin MCP émerge (ex. Chrome DevTools), il devra être branché via un
connecteur Arena équivalent, pas via la config ECC brute.

## Fichiers natifs (référence, non exécutés automatiquement)

- `.claude/settings.json` — graphe hooks Claude Code (8 événements, 27 entrées)
- `.claude/scripts/hooks/` — ~60 scripts Node (gateguard, quality-gate, session-*, …)
- `.cursor/hooks.json` + `.cursor/hooks/` — équivalent Cursor (non exécuté dans Arena)
- `hooks/memory-persistence/hooks.json` — contrat lifecycle mémoire
