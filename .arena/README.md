# .arena — Adaptateur ECC pour Arena AI

**Point d'entrée : [ARENA.md](./ARENA.md) (installation) et [ARCHITECTURE.md](./ARCHITECTURE.md) (moteur, phase 2).**

## Vérifier l'état

```bash
node .arena/tests/validate-install.js        # 27 contrôles d'installation
node .arena/scripts/arena-orch.js graph      # graphe de dépendances réel
node .arena/scripts/arena-agents.js matrix   # 69 opérationnels / 2 dégradés
node .arena/scripts/arena-memory.js doctor   # vault + index
node .arena/hooks/install-git-hooks.js --status   # passerelles git
```

## Travailler avec les agents

```bash
# 1. Router une tâche (agents + skills classés, score expliqué)
node .arena/scripts/arena-orch.js route "Corriger le calcul de remise 7 jours"

# 2. Démarrer un run orchestré
node .arena/scripts/arena-orch.js start "<tâche>" --pipeline feature --file src/x.ts

# 3. Lire le paquet d'exécution d'une étape, l'exécuter, enregistrer le résultat
node .arena/scripts/arena-orch.js packet <run> plan
node .arena/scripts/arena-orch.js record --run <run> --step plan --status done \
  --verdict OK --summary "..." --artifact <fichier>

# 4. Vérification mécanique (tests réels) puis rapport
node .arena/scripts/arena-orch.js advance <run>
node .arena/scripts/arena-orch.js consolidate <run>

# Charger directement un agent (hors run)
node .arena/scripts/arena-agents.js show code-reviewer
node .arena/scripts/ecc-arena.js agent planner "<tâche>"
```

## Mémoire

```bash
node .arena/scripts/arena-memory.js search "build sans base"
node .arena/scripts/arena-memory.js validate --title "T" --body "B"    # sans écrire
node .arena/scripts/arena-memory.js save --title "T" --body "B" --kind decision
node .arena/scripts/memory-cli.js doctor                               # autonome, sans /tmp
node .arena/scripts/arena-memory-maintain.js                           # doublons (dry-run)
```

## Hooks

```bash
node .arena/hooks/pre-tool.js --tool Bash --cmd "rm -rf x"   # simulateur manuel
node .arena/hooks/install-git-hooks.js                       # passerelles git réelles
node .arena/hooks/git-check.js --event pre-commit            # audit à la demande
```

| Dossier | Contenu |
|---|---|
| `lib/` | Moteur : `core`, `registry`, `router`, `orchestrator`, `memory` |
| `scripts/` | CLI : `arena-orch`, `arena-agents`, `arena-memory`, `memory-cli`, `ecc-arena` |
| `agents/` | Index, matrice d'opérationnalité, 71 prompts d'activation |
| `skills/` | Index des 314 skills + sélection projet |
| `commands/` | Registre des 98 commandes |
| `hooks/` | Simulateurs + passerelles git + installeur réversible |
| `memory/` | Documentation du vault ECC |
| `workflows/` | Pipelines déclaratifs + cycles TDD/revue |
| `data/` | État dérivé : graphe, index, matrice, profil projet, sessions |
| `runs/` | Exécutions : paquets, artefacts hachés, rapports |
| `tests/` | Validation installation, hooks, git-hooks, persistance |
