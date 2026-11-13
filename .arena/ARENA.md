# ARENA — Everything Claude Code (ECC) Adapter

> **Version ECC : 2.2.3** · **Adaptateur Arena : 1.0.0** · **Date : 2026-11-13**
> **Dépôt source :** https://github.com/affaan-m/ECC (MIT)
> **Projet :** Ahmed Red Cars — site public Next.js 15 / React 19 / TypeScript

Ce dossier est la **couche d'adaptation Arena AI** pour Everything Claude Code.
ECC est installé nativement via son installeur officiel dans `.claude/`, `.agents/`,
`.github/` et `.cursor/`. Arena n'ayant pas de système natif Claude Code
(pas de plugin, pas de slash-commands, pas d'événements hooks, pas de `subagent_type`),
ce dossier traduit chaque composant ECC dans un format **réellement exploitable**
par l'agent Arena — sans prétendre qu'une fonctionnalité native existe si elle n'a pas été testée.

---

> **Phase 2 (architecture) :** l'orchestrateur multi-agents, le routeur, le graphe de
> dépendances et la mémoire persistante autonome sont documentés dans
> **[ARCHITECTURE.md](./ARCHITECTURE.md)**. Le tableau ci-dessous décrit l'installation ;
> ARCHITECTURE.md décrit ce qui s'exécute réellement.

## 1. Ce qui est installé (natif, officiel)

| Cible | Dossier | Agents | Skills | Commands | Rules | Hooks |
|---|---|---|---|---|---|---|
| `claude-project` (full) | `.claude/` | 71 | 314 | 98 | 122 fichiers | `settings.json` (8 événements) + `scripts/hooks/` |
| `antigravity` (full) | `.agents/` | 71 | ~304 | — | oui | — |
| `copilot` (full) | `.github/` | 71 | 303 | — | `instructions/ecc/` | non (par design Copilot) |
| `cursor` (full) | `.cursor/` | — | 313 | — | `.mdc` | `hooks.json` + `hooks/` |

**Fichiers existants préservés :** `.github/workflows/tmp-fleet-fetch.yml` intact.
Aucun fichier supprimé, aucune configuration remplacée sans sauvegarde
(sauvegarde : `/tmp/ecc-backup/github-backup`).

---

## 2. Compatibilité Arena AI — honnête et testée

| Composant ECC | Statut Arena | Mécanisme réel | Testé ? |
|---|---|---|---|
| **Agents (71)** | ✅ **Opérationnel (adapté)** | `scripts/ecc-arena.js agent <nom>` charge le `.md` et produit un prompt Arena complet + mapping d'outils | Oui — voir §6 |
| **Skills (314)** | ✅ **Opérationnel** | `scripts/ecc-arena.js skill <nom>` + lecture directe de `.claude/skills/<nom>/SKILL.md` | Oui |
| **Commands (98)** | ✅ **Opérationnel (registre)** | `scripts/ecc-arena.js command <nom>` + `commands/REGISTRY.md` (traduction `/cmd` → skill + agent + workflow) | Oui |
| **Rules (122)** | ✅ **Opérationnel** | Lecture directe ; règles `common` + `typescript`/`react` prioritaires pour ce projet | Oui |
| **Memory Vault** | ✅ **Opérationnel (exécutable)** | `scripts/memory.js` (Node + FS) — `init`/`save`/`search`/`read`/`doctor` réels | Oui — vault initialisé et testé |
| **Scripts Node** | ✅ **Opérationnel** | Exécutables via `bash` (`ecc.js`, `doctor.js`, `catalog.js`, `consult.js`, …) | Oui |
| **Hooks** | ⚠️ **Simulés (pas natifs)** | Pas d'événements `PreToolUse`/`PostToolUse` dans Arena. Intent traduit en instructions permanentes + scripts simulateurs invocables manuellement | Scripts testés individuellement ; **pas d'auto-exécution** |
| **Workflows JS** | ⚠️ **Adaptés (markdown)** | Pas d'outil `Workflow` natif. Orchestration multi-agents décrite en `workflows/*.md` et exécutée pas à pas par l'agent | Oui (procédure testée) |
| **MCP servers** | ❌ **Non compatible** | Arena utilise des connecteurs (`call_connector_tool`), pas des serveurs MCP stdio. Voir `hooks/README.md` § MCP | Non applicable |
| **Plugin Claude** | ❌ **Non compatible** | `ecc@ecc` requiert Claude Code. Non installé (volontairement). | — |
| **Continuous learning auto** | ⚠️ **Partiel** | `observe-runner.js` existe mais sans hooks auto, l'observation est manuelle | Partiel |

**Règle d'honnêteté :** un composant marqué ⚠️/❌ ne fonctionne **pas** automatiquement.
Il fonctionne uniquement via la procédure d'adaptation décrite dans ce dossier.

---

## 3. Utilisation — les 4 gestes essentiels

### 3.1 Charger un agent

```bash
# Afficher le prompt Arena complet pour un agent + une tâche
node .arena/scripts/ecc-arena.js agent planner "Ajouter la réservation WhatsApp"
node .arena/scripts/ecc-arena.js agent code-reviewer "Revoir les changements non commités"
node .arena/scripts/ecc-arena.js list-agents
```

L'agent Arena lit ensuite le fichier `.claude/agents/<nom>.md` et suit ses instructions
en utilisant le mapping d'outils (voir `agents/tool-map.json`) :
`Read→read_file`, `Grep/Glob→bash (rg/find)`, `Bash→bash`, `Write→write_file`, `Edit→edit_file`.

### 3.2 Charger un skill

```bash
node .arena/scripts/ecc-arena.js skill tdd-workflow
node .arena/scripts/ecc-arena.js skill security-review
node .arena/scripts/ecc-arena.js list-skills | head -n 50
```

Ou directement : `read_file .claude/skills/<nom>/SKILL.md`.

### 3.3 Exécuter une commande

Pas de système `/` natif dans Arena. Consulter le registre puis suivre la procédure :

```bash
node .arena/scripts/ecc-arena.js command code-review
node .arena/scripts/ecc-arena.js command quality-gate
node .arena/scripts/ecc-arena.js list-commands
```

Exemples : `/code-review` → agent `code-reviewer` + skill `verification-loop` ;
`/quality-gate` → gate qualité (tests + build + lint) ;
`/react-test` → skill `tdd-workflow` + `react-testing` + agent `tdd-guide` + `workflows/tdd-cycle.md`.

### 3.4 Mémoire persistante

```bash
# Initialiser (une fois)
node .arena/scripts/memory-cli.js init --scope project

# Sauvegarder une décision / leçon / contexte
echo "Le pooler Supabase utilise le port 6543" | node .arena/scripts/memory-cli.js save \
  --title "Supabase pooler port" --kind fact --tag supabase --stdin

# Rechercher
node .arena/scripts/memory-cli.js search "supabase" --json

# Diagnostic
node .arena/scripts/memory-cli.js doctor --json
```

Vault projet : `.ecc/memory/project/` (dans le repo, gitignoré par ECC).
Vault utilisateur : `~/.ecc/memory/`.

---

## 4. Architecture multi-agents (collaboration, contexte, vérification)

Arena n'a pas de `Task`/`Agent` tool. La collaboration se fait **séquentiellement
dans la même session** selon les pipelines de `workflows/` :

```
planner → tdd-guide → implementer → code-reviewer → security-reviewer → verifier
```

- **Partage de contexte contrôlé :** chaque étape produit un artefact explicite
  (plan, diff, rapport de review) passé à l'étape suivante. Rien n'est implicite.
- **Vérification :** `verification-loop` skill + `code-reviewer` agent + tests du projet
  (`npm run test:pricing`, `test:vehicle-image-fallback`, `next build`).
- **Détection d'erreurs/conflits :** `build-error-resolver`, `silent-failure-hunter`,
  `agent-introspection-debugging` skills.
- **Mémoire :** vault ECC (fichiers) — conservation inter-sessions réelle, pas de
  modification de poids du modèle, pas d'apprentissage autonome prétendu.

Voir `workflows/orch-pipeline.md` pour le pipeline complet et `workflows/review-cycle.md`
pour le cycle de revue adversariale (review → dedup → verify).

---

## 5. Hooks — intent traduit (pas d'auto-exécution)

ECC définit 8 événements Claude Code (`PreToolUse`, `PostToolUse`, `SessionStart`,
`SessionEnd`, `PreCompact`, `Stop`, `UserPromptSubmit`, `PostToolUseFailure`).
Arena n'émet aucun de ces événements. Deux mécanismes de substitution :

1. **Instructions permanentes** (ce fichier, §7) : l'agent Arena applique la discipline
   des hooks à chaque action (vérifier skill, protéger config, pas de `console.log`, etc.).
2. **Simulateurs manuels** : `node .arena/hooks/pre-tool.js --tool Bash --cmd "..."`,
   `node .arena/hooks/post-tool.js ...`, `session-start.js`, `session-end.js`.
   Ils appellent les vrais scripts ECC de `.claude/scripts/hooks/` et affichent
   le verdict. **Ils ne s'exécutent pas automatiquement.**

Détail complet : `hooks/README.md`.

---

## 6. Tests et validation

```bash
# Validation complète de l'installation (27 contrôles, phases 1 + 2)
node .arena/tests/validate-install.js

# Tests unitaires des simulateurs de hooks (node:test, 7 tests)
node --test .arena/tests/hooks.test.js

# Chargement réel de 100 % des agents / skills / commandes
node .arena/tests/load-all.js

# Santé ECC (drift, fichiers manquants)
node /tmp/ECC/scripts/doctor.js --target claude-project --json

# Catalogue et recommandation de composants
node /tmp/ECC/scripts/catalog.js --help
node /tmp/ECC/scripts/consult.js "security reviews" --target claude
```

**Résultats mesurés (2026-11-13) :** 27/27 contrôles réussis ; 71/71 agents, 314/314 skills,
98/98 commandes chargés réellement via la CLI ; 7/7 tests de hooks ; vault mémoire
opérationnel (7 mémoires, 0 fichier invalide, 0 lien cassé) ;
`doctor.js --target claude-project` → Status OK, issues: none.

Résultats détaillés : `ECC-INSTALL-REPORT.md` (racine du repo).

---

## 7. Discipline permanente (intent des hooks, appliqué par l'agent Arena)

**Avant d'agir :**
1. Identifier le skill ECC pertinent (`skills/INDEX.md`) et le charger.
2. Si la tâche est complexe → passer par `planner` (`ecc-arena.js agent planner "..."`).
3. Vérifier les règles applicables (`rules/ecc/common/` + stack du projet).
4. Protéger les fichiers sensibles (`.env`, clés, `*.pem`) — jamais les lire/écrire sans nécessité.
5. Consulter la mémoire (`memory.js search`) avant de décider.

**Pendant l'action :**
6. TDD pour toute feature/bugfix (`tdd-workflow` skill).
7. Pas de `console.log` en production ; pas de bypass `--no-verify` ; pas de `rm -rf` sans confirmation.
8. Sauvegarder avant toute modification destructive.

**Après l'action :**
9. `code-reviewer` sur le diff, puis `security-reviewer` si code sensible.
10. Exécuter les tests du projet et le build.
11. Sauvegarder les décisions/leçons dans la mémoire vault.
12. Déclarer honnêtement ce qui a été validé et ce qui ne l'a pas été.

---

## 8. Fichiers de référence

| Fichier | Contenu |
|---|---|
| `agents/INDEX.md` | Les 71 agents (rôle, outils, modèle) |
| `agents/tool-map.json` | Mapping outils ECC → Arena |
| `skills/INDEX.md` | Les 314 skills |
| `skills/CORE.md` | Skills prioritaires pour ce projet Next.js/TS |
| `commands/REGISTRY.md` | Les 98 commandes → skill/agent/workflow |
| `hooks/README.md` | Traduction des 8 événements hooks |
| `hooks/arena-hooks.json` | Définitions hooks Arena (simulées) |
| `workflows/orch-pipeline.md` | Pipeline multi-agents complet |
| `workflows/tdd-cycle.md` | Cycle TDD RED→GREEN→REFACTOR |
| `workflows/review-cycle.md` | Revue adversariale |
| `scripts/ecc-arena.js` | CLI unifiée Arena |
| `tests/validate-install.js` | Validation automatisée |

---

*Adaptation réalisée selon `docs/MANUAL-ADAPTATION-GUIDE.md` d'ECC (harness non natif).
Aucune fonctionnalité n'est présentée comme native si elle ne l'est pas.*
