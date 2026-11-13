# Mémoire ECC — Arena

## Principe

Le **Memory Vault ECC** est un système de mémoire fichier (Node.js + filesystem).
Il est **pleinement exécutable dans Arena** (pas de dépendance Claude Code).
Il conserve le contexte entre les sessions, sans modifier les poids du modèle
et sans prétendre à un apprentissage autonome.

## Emplacements

| Scope | Emplacement | Contenu |
|---|---|---|
| `project` | `.ecc/memory/project/` (repo) | Décisions, faits, leçons du projet |
| `team` | `.ecc/memory/team/` (repo) | Contexte d'équipe partagé |
| `user` | `~/.ecc/memory/` (home) | Préférences utilisateur (recall explicite uniquement) |

Les dossiers `.ecc/memory/*` sont créés par `memory.js init` avec permissions `0700`.
ECC les gitignore automatiquement (`ensureProjectScopeIgnored`).

## Commandes

```bash
# Initialiser (une fois par scope)
node .arena/scripts/memory-cli.js init --scope project
node .arena/scripts/memory-cli.js init --scope team

# Sauvegarder (create-only, rejette les secrets connus)
echo "corps de la mémoire" | node .arena/scripts/memory-cli.js save \
  --title "Titre" --kind decision --tag projet --stdin

# Kinds : context, decision, fact, handoff, lesson, note, preference, runbook

# Rechercher (project+team par défaut ; user sur demande explicite)
node .arena/scripts/memory-cli.js search "mot-clé" --json
node .arena/scripts/memory-cli.js search --scope user "préférence" --json

# Lire une mémoire par ID
node .arena/scripts/memory-cli.js read mem_YYYYMMDD_xxx --json

# Handoff entre harnesses (ex. Claude → Arena)
node .arena/scripts/memory-cli.js handoff --from claude --target arena \
  --title "Handoff" --stdin < corps.txt

# Diagnostic
node .arena/scripts/memory-cli.js doctor --json
```

## Discipline Arena

- **Début de session :** `search` sur les sujets de la tâche avant de décider.
- **Fin de session :** `save` des décisions, leçons et runbooks découverts.
- **Sécurité :** les écritures rejettent les formes de secrets connues
  (clés API, tokens). Ne jamais y stocker de secret.
- **Honnêteté :** les mémoires créées par outils sont du contexte non révisé,
  jamais une politique exécutable. Elles n'entraînent pas de poids du modèle.

## Serveur MCP mémoire (optionnel, non installé)

`ecc-memory-mcp` (stdio) existe dans ECC mais requiert un client MCP.
Arena n'est pas un client MCP : non installé. L'accès se fait via le CLI ci-dessus.
