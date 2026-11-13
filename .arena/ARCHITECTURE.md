# Architecture ECC / Arena — phase 2

> Ce document décrit **ce qui tourne réellement**, **ce qui est adapté** et **ce qui est
> impossible** dans Arena. Aucune fonctionnalité n'est présentée comme native sans preuve.

## 0. Vocabulaire (à lire avant tout)

| Terme | Sens exact ici |
|---|---|
| **Natif** | Exécuté par la plateforme ou par le composant d'origine, sans adaptation. |
| **Adapté** | Le composant d'origine fonctionne, alimenté par un mécanisme Arena (ex. agents lus depuis `.claude/agents/`). |
| **Orchestré** | Le moteur prépare le travail, mais **l'exécution du raisonnement est faite par l'agent Arena** (le moteur n'est pas un modèle IA). |
| **Simulé** | Le déclencheur n'existe pas dans Arena ; un script rejoue l'intention manuellement. |
| **Impossible** | L'environnement ne fournit pas la capacité (MCP, sous-agents parallèles, plugin). |

## 1. Couches

```
┌───────────────────────────────────────────────────────────────────┐
│  AGENT ARENA  (raisonnement, outils read_file/bash/write_file…)   │
╞═══════════════════════════════════════════════════════════════════╡
│  .arena/scripts/  arena-orch · arena-agents · arena-memory        │  ← pilotage
│                   ecc-arena · memory-cli · memory-maintain        │
├───────────────────────────────────────────────────────────────────┤
│  .arena/lib/      core · registry · router · orchestrator         │  ← moteur
│                   memory                                          │
├───────────────────────────────────────────────────────────────────┤
│  .arena/data/     dependency-graph · edges · agent-matrix         │  ← état dérivé
│                   memory-index · command-registry · project-      │
│                   profile · git-hooks · sessions · errors.jsonl   │
│  .arena/runs/     <run>/run.json · packets/ · artifacts/ · REPORT │  ← exécution
├───────────────────────────────────────────────────────────────────┤
│  ECC installé     .claude/agents (71) · skills (314) ·            │  ← source de vérité
│                   commands (98) · rules (122) · scripts/lib       │
├───────────────────────────────────────────────────────────────────┤
│  État persistant  .ecc/memory/{project,team}/  (vault ECC)        │  ← survit au restart
│                   .git/hooks/*  (passerelles git)                 │
└───────────────────────────────────────────────────────────────────┘
```

## 2. Graphe de dépendances réel

Construit par `.arena/lib/registry.js` → `.arena/data/dependency-graph.json`.
Deux sources, signalées arête par arête (`source: official | text-scan`) :

| Type d'arête | Nombre | Source |
|---|---|---|
| `command → agent` (invokes) | 65 | registre officiel ECC (`COMMAND-REGISTRY.json`) + `COMMAND-AGENT-MAP.md` |
| `command → skill` (uses-skill) | 87 | registre officiel |
| `agent → skill` (references-skill) | 77 | analyse textuelle du corps des agents |

Mesures de couverture (recalculables : `node .arena/scripts/arena-orch.js graph --rebuild`) :

- 45/98 commandes atteignent au moins un agent ; **53 commandes n'invoquent aucun agent**
  (documentation, méta, ou agent implicite). Ce n'est pas une anomalie : c'est mesuré.
- 34/71 agents sont joignables depuis une commande ; **37 agents ne sont atteignables
  que par routage direct** (reviewers de langage, agents spécialisés hors commande).
- 0 référence non résolue dans le registre officiel.

## 3. Orchestrateur

### Ce que le moteur fait lui-même (mécanique, vérifiable)

1. **Routage** des agents/skills avec score expliqué (BM25 plafonné + signaux explicites
   + profil projet − domaines hors projet − agents à outils indisponibles).
2. **Sélection du pipeline** (feature / bugfix / review / security / docs).
3. **Génération des paquets d'exécution** : agent + skills liés + contexte mémoire +
   contexte projet borné + mapping d'outils + contrat de sortie.
4. **Enregistrement des résultats** avec empreinte SHA-256 de chaque artefact.
5. **Vérification mécanique** : exécution réelle de `npm run test:pricing`,
   `test:vehicle-image-fallback`, `node --test .arena/tests/hooks.test.js`, plus scans
   secrets / console.log / skills sans SKILL.md. Une commande indisponible est `skipped`,
   jamais `pass`.
6. **Détection de contradictions** entre étapes de **jugement** (review, security,
   cross-check) : divergence de verdict et redondance de constats.
7. **Consolidation** : rapport `REPORT.md` + mémoire persistante.

### Ce que le moteur ne fait pas (et ne prétend pas faire)

- Il **ne raisonne pas** : il n'exécute pas les agents. Un paquet non traité reste
  `pending`, et le rapport final dit « INCOMPLET ».
- Il **n'y a pas de sous-agents parallèles** : la séquence est ordonnée, pas concurrente.
- L'« indépendance » de la vérification est **procédurale** (consigne de réfutation,
  tests refaits) et non **architecturale** (même modèle sous-jacent).

### Preuve d'exécution (run `run_20261113230005_367b`)

| Étape | Agent | Verdict | Preuve |
|---|---|---|---|
| plan | planner | À CORRIGER | `artifacts/plan.md` |
| tests | tdd-guide | BLOQUÉ (RED) | `.arena/tests/hooks.test.js` |
| implement | code-architect | OK (GREEN 12/12) | `.arena/hooks/pre-tool.js` |
| review | code-reviewer | CHANGES_REQUESTED | `artifacts/review.md` |
| security | security-reviewer | CHANGES_REQUESTED | `artifacts/security.md` |
| cross-check | agent-evaluator | CHANGES_REQUESTED | `artifacts/cross-check.md` |
| verify | mécanique | PASS 3/3 | `artifacts/verify.json` |

Ce run a produit **deux corrections réelles** (faux positifs du détecteur de secrets,
détection de contradictions) et **quatre findings de sécurité non corrigés mais tracés**.

## 4. Mémoire

| Fonction | Mécanisme | Statut |
|---|---|---|
| Mémoire de session | `.arena/data/sessions/<id>.json` + événements | Réel |
| Mémoire projet / équipe / utilisateur | vault ECC `.ecc/memory/{project,team}` + `~/.ecc/memory` | Réel (ECC) |
| Mémoire des décisions / leçons / runbooks | kinds ECC (`decision`, `lesson`, `runbook`, `fact`…) | Réel |
| Mémoire des erreurs et corrections | `.arena/data/errors.jsonl` | Réel |
| Indexation + recherche | index inversé BM25 + recouvrement titre/tags, scores expliqués | Réel |
| Recherche sémantique (embeddings) | **absente** — aucune API d'embedding accessible | **Impossible** |
| Détection de contradictions | heuristique lexicale (négation + antonymes + Jaccard) | Adapté (assumé) |
| Validation avant intégration | doublon exact, quasi-doublon ≥0.9, conflit, rejet de secrets | Réel |
| Survie aux redémarrages | fichiers du dépôt ; `/tmp` **n'est plus requis** | Réel, testé |

**Correction de phase 2 :** les hooks et la CLI dépendaient de `/tmp/ECC/scripts/memory.js`.
`/tmp` disparaît au redémarrage. `.arena/scripts/memory-cli.js` reproduit l'interface en
s'Appuyant sur `.claude/scripts/lib/memory-vault.js` (dans le dépôt). Testé en déplaçant
réellement `/tmp/ECC` (`persistence.test.js`).

## 5. Hooks — événements réels vs simulés

Arena n'émet **aucun** événement d'outil. Mais **git émet de vrais événements**, et ses
hooks sont exécutés par git lui-même. C'est le seul point d'ancrage automatique disponible.

| Événement | Origine | Statut | Effet |
|---|---|---|---|
| `pre-commit` | **git (réel)** | **Natif au dépôt** | bloque secrets, `.env` indexés, `console.log` signalé |
| `commit-msg` | **git (réel)** | **Natif au dépôt** | refuse message vide / `--no-verify` |
| `pre-push` | **git (réel)** | **Natif au dépôt** | **bloque toute publication** sauf `ECC_PUSH_ALLOW=1` sur la branche de travail |
| `post-merge` | **git (réel)** | **Natif au dépôt** | réindexe la mémoire |
| `PreToolUse` / `PostToolUse` | Claude Code | **Simulé** | `.arena/hooks/pre-tool.js` / `post-tool.js` (manuels) |
| `SessionStart` / `SessionEnd` | Claude Code | **Simulé** | `session-start.js` / `session-end.js` |
| `Stop`, `PreCompact`, `UserPromptSubmit` | Claude Code | **Impossible** | aucun point d'ancrage, aucune alternative fiable |

Installation **non destructive** : `.arena/hooks/install-git-hooks.js` sauvegarde les hooks
existants en `<hook>.ecc-preexisting` et installe un wrapper qui appelle **les deux**.
`--uninstall` restaure l'état exact (testé : 7/7).

## 6. Limites structurelles (à ne pas masquer)

1. **Contournement de la détection de secrets (S1)** : `$(echo … | base64 -d)` reconstruit
   un secret à l'exécution. Aucune regex de surface ne peut couvrir cela. **Non traitable**
   — signalé en `⚠️ INFO (non bloquant)`, jamais présenté comme couvert. Mesuré : 1/8.
2. **Exfiltration (S2)** : `curl -d @~/.aws/credentials` n'est pas bloqué. **Non traitable**
   par ce garde-fou. Mesuré : 0/6. Signalé en INFO.
3. ~~**Divergence de seuil**~~ — **CORRIGÉ en phase 3 (S4)** : les deux hooks importent
   désormais le même module (`.arena/lib/secret-patterns.js`), seuil unique à 16 caractères
   après `sk-`. Mesure identique vérifiée sur 15/16/19/20.
4. ~~**Identifiants dans une URL**~~ — **CORRIGÉ en phase 3 (S3)** : motif
   `scheme://user:pass@` ajouté. Mesuré : 4/4.
5. **Faux négatif assumé** : `task-sk-<16+>` n'est pas détecté (le `-` précédent est exclu
   pour éviter les faux positifs). Arbitrage documenté, inchangé.
6. **`pre-tool.js --tool Write` ne lit pas le contenu du fichier** : il ne contrôle que le
   nom. Un secret écrit dans un fichier au nom anodin passe ce hook ; `git-check` le bloque
   à l'indexation. Verrouillé par un test (`security.test.js`).
7. **Pas de parallélisme** : gains de temps nuls par rapport à un agent seul, mais
   traçabilité et discipline supérieures.
8. **Pas d'apprentissage** : aucune modification de poids, aucun fine-tuning. La mémoire
   est un journal de contexte relu, pas un entraînement.

## 6 bis. LYRA — couche cognitive (phase 3)

LYRA est une couche de **fichiers et de vérifications**, pas un modèle. Elle
ajoute à ECC : journal chaîné, mémoire à 5 catégories avec provenance et
confiance, conseil contradictoire à garde-fous bloquants, cycle
évaluation → promotion humaine → rollback.

| Élément | Emplacement |
|---|---|
| Journal hash-chaîné | `.arena/lyra/data/ledger.jsonl` |
| Fiches de confiance | `.arena/lyra/memory/<id>.json` (liées par `id` au vault ECC) |
| Missions | `.arena/lyra/data/missions.json` |
| Décisions | `.arena/lyra/data/decisions.json` |
| Conseils | `.arena/lyra/data/councils/<id>.json` |
| Procédures | `.arena/lyra/procedures/<nom>/vN.md` |
| CLI | `.arena/scripts/lyra.js` |
| Documentation complète | `.arena/lyra/README.md` |

**Le schéma du vault ECC n'est pas modifié** : il n'accepte que `trust:
unreviewed`, donc la confiance est stockée en sidecar.

**Ce que LYRA ne fait pas** : aucun apprentissage de poids, aucune conscience,
aucune inférence par un second modèle. Le conseil à 5 rôles est joué par **un
seul** modèle : `independence: "procedural"` est inscrit dans chaque conseil et
répété dans chaque verdict. Une proposition peut être **RÉFUTÉE** sur la base
d'un fait vérifié par exécution — c'est arrivé sur une vraie question du dépôt.

**Isolation** : `LYRA_DATA_DIR` déplace tout l'état (tests). Aucune protection
n'est désactivée par cette variable.

## 7. Fichiers de référence

| Fichier | Rôle |
|---|---|
| `.arena/ARENA.md` | Documentation de la couche d'adaptation (phase 1) |
| `.arena/ARCHITECTURE.md` | Ce document (phase 2) |
| `.arena/agents/MATRIX.md` | Statut d'opérationnalité des 71 agents |
| `.arena/agents/prompts/<nom>.md` | Prompt d'activation autonome par agent |
| `.arena/workflows/pipelines.json` | Définition des pipelines + commandes de vérification |
| `.arena/data/dependency-graph.json` | Graphe de dépendances mesuré |
| `.arena/runs/<id>/REPORT.md` | Rapport d'exécution d'un run |
| `.arena/hooks/README.md` | Traduction des événements hooks |
| `.arena/tests/` | Tests : hooks, git-hooks, persistance, chargement, installation |
| `.arena/lyra/` | Couche cognitive (phase 3) — voir `.arena/lyra/README.md` |
| `.arena/lib/secret-patterns.js` | Référentiel unique des motifs de secrets (S3/S4) |
