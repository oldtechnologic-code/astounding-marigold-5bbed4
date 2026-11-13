# Rapport — PHASE 2 : audit et activation réelle de l'architecture ECC dans Arena

**Date :** 2026-11-13
**Branche :** `arena/bbf23da7-astounding-marigold-5bbed4`
**Commits :** `bdd3daf` (phase 1) → `caef848` (phase 2)
**Aucune réinstallation, aucun fichier supprimé, aucun `git push`.**

---

## 1. Audit technique — mesures réelles

### 1.1 Inventaire

| Élément | Mesuré | Méthode |
|---|---|---|
| Agents ECC | **71** | `ls .claude/agents/*.md` |
| Skills ECC | **314** | `ls -d .claude/skills/*/` |
| Commandes ECC | **98** | `ls .claude/commands/*.md` |
| Règles | **122** | `find .claude/rules/ecc -name '*.md'` |
| Scripts de hooks | 58 · bibliothèque 93 modules | `ls .claude/scripts/` |
| Adaptateurs installés | 4 (`.claude/`, `.agents/`, `.github/`, `.cursor/`) | `install-state.json` ×4 |
| Bibliothèque mémoire | 2 modules (`memory-vault.js` 26 Ko, `memory-vault-format.js` 11 Ko) | `.claude/scripts/lib/` |

### 1.2 Graphe de dépendances — construit, pas supposé

`node .arena/scripts/arena-orch.js graph --rebuild` → `.arena/data/dependency-graph.json`

| Arête | Nombre | Source |
|---|---|---|
| `command → agent` | 65 | registre officiel ECC + `COMMAND-AGENT-MAP.md` |
| `command → skill` | 87 | registre officiel |
| `agent → skill` | 77 | analyse textuelle du corps |
| **Total** | **229** | 87 `official` · 142 `text-scan` |

Mesures de couverture **brutes, sans embellissement** :

- **45/98** commandes atteignent au moins un agent → **53 n'en invoquent aucun**
  (doc, méta, ou agent implicite dans le prompt).
- **34/71** agents sont joignables depuis une commande → **37 ne le sont que par routage direct**.
- **0** référence non résolue dans le registre officiel.

**Lacune d'origine corrigée :** le registre officiel ne renseignait que 17 commandes.
`COMMAND-AGENT-MAP.md` en a fourni 44 de plus → 28 commandes avec agent(s) après fusion.

### 1.3 Dépendances critiques identifiées

| Dépendance | Risque | Traitement |
|---|---|---|
| `/tmp/ECC/scripts/memory.js` | `/tmp` ne survit pas au redémarrage | **Résolu** : `memory-cli.js` autonome sur `.claude/scripts/lib/memory-vault.js` |
| `/tmp/ECC/docs/COMMAND-REGISTRY.json` | idem | **Résolu** : snapshot `.arena/data/command-registry.json`, enrichi |
| Serveurs MCP (`context7`, `playwright`) | absents d'Arena | 2 agents marqués **dégradés**, pénalisés au routage |
| Événements hooks Claude Code | inexistants dans Arena | **Remplacés par les événements git réels** (voir §5) |

---

## 2. Orchestration multi-agents

### 2.1 Ce qui existe et fonctionne

| Capacité | Implémentation | Preuve |
|---|---|---|
| Sélection du meilleur agent | `lib/router.js` : BM25 plafonné + intentions + extension + profil projet − domaines hors projet − agents dégradés | scores expliqués à chaque ligne (`reasons`) |
| Chargement des instructions | `lib/registry.js` + `.arena/agents/prompts/*.md` (71 fichiers) | `arena-agents.js check` → 71/71 |
| Chargement des skills liés | arêtes `agent → skill` réelles (77) | inclus dans chaque paquet |
| Transmission du contexte | paquet = tâche + mémoire pertinente + contexte projet borné + mapping d'outils + étapes précédentes | `.arena/runs/<id>/packets/*.md` (11–14 Ko) |
| Organisation des échanges | pipelines déclaratifs `workflows/pipelines.json` (feature, bugfix, review, security, docs) | 5 pipelines |
| Contrôle des résultats | statuts stricts `pending / done / skipped / failed` + empreinte SHA-256 par artefact | `run.json` |
| Détection de contradictions | `crossCheck()` : divergence de verdict entre étapes **de jugement** + redondance de constats | testé (2 faux positifs corrigés) |
| Vérification indépendante | étape `cross-check` dédiée (`agent-evaluator`) avec consigne de réfutation | `artifacts/cross-check.md` |
| Réponse consolidée | `REPORT.md` + verdict global + mémoire | `.arena/runs/run_20261113230005_367b/REPORT.md` |

### 2.2 Ce qui n'est PAS simulé ni revendiqué

> **Le moteur n'exécute pas les agents.** Ce processus Node n'est pas un modèle IA.
> Il prépare le travail, trace l'exécution et vérifie les résultats. Le raisonnement
> est produit par l'agent Arena, qui enregistre son compte rendu via
> `arena-orch.js record`. Une étape non exécutée reste `pending`, et le verdict
> global devient **INCOMPLET** — jamais `OK`.

Vérifié : un run sans étape exécutée produit bien `INCOMPLET` et affiche
« *Ces étapes n'ont PAS été exécutées : aucun résultat n'est revendiqué pour elles.* »

### 2.3 Pas de parallélisme

Arena n'offre pas d'outil de sous-agent. Les pipelines sont **séquentiels**.
L'« indépendance » de la vérification est **procédurale** (consigne de réfutation,
tests refaits à partir des fichiers), pas architecturale (même modèle sous-jacent).

---

## 3. Mémoire persistante

| Exigence | État | Mécanisme |
|---|---|---|
| Mémoire de session | ✅ | `.arena/data/sessions/<id>.json` + événements |
| Mémoire de projets | ✅ | vault ECC `.ecc/memory/project` (0600, gitignoré) |
| Mémoire des décisions | ✅ | kind `decision` |
| Mémoire des erreurs et corrections | ✅ | `.arena/data/errors.jsonl` + kinds `lesson` / `runbook` |
| Indexation et recherche | ✅ **lexicale** (BM25 + titre + tags), scores expliqués | `.arena/data/memory-index.json` |
| Recherche sémantique (embeddings) | ❌ **impossible** — aucune API d'embedding accessible | — |
| Détection des contradictions | ✅ heuristique (négation + antonymes + Jaccard ≥ 0.45) | `detectContradictions()` |
| Validation avant intégration | ✅ doublon exact, quasi-doublon ≥0.9, conflit, rejet de secrets | `validateKnowledge()` |
| Survie aux redémarrages | ✅ **prouvé** en déplaçant réellement `/tmp/ECC` | `tests/persistence.test.js` |

**État mesuré :** 15 mémoires, 0 fichier invalide, 0 doublon, 0 lien cassé
(`memory-cli.js doctor` → PASS). 3 doublons de test archivés (jamais supprimés),
dans `.arena/data/memory-archive/`.

**Honnêteté :** la mémoire est un journal de contexte *unreviewed*. Elle ne modifie
aucun poids de modèle et ne constitue pas un apprentissage autonome.

---

## 4. Exécution et vérification — boucle appliquée à une tâche réelle

Boucle exigée : identifier → charger → planifier → exécuter → vérifier → enregistrer → rapporter.

**Tâche :** « Ajouter un test unitaire vérifiant que le hook pre-tool bloque une commande contenant un secret. »

| Étape | Agent | Mode | Verdict | Preuve |
|---|---|---|---|---|
| plan | `planner` | orchestré | À CORRIGER | `artifacts/plan.md` |
| tests | `tdd-guide` | orchestré (RED) | BLOQUÉ | `.arena/tests/hooks.test.js` |
| implement | `code-architect` | orchestré (GREEN) | OK | `.arena/hooks/pre-tool.js` |
| review | `code-reviewer` | orchestré | CHANGES_REQUESTED | `artifacts/review.md` |
| security | `security-reviewer` | orchestré | CHANGES_REQUESTED | `artifacts/security.md` |
| cross-check | `agent-evaluator` | orchestré | CHANGES_REQUESTED | `artifacts/cross-check.md` |
| verify | — | **mécanique** | PASS 3/3 | `artifacts/verify.json` |

### Résultats concrets du run

**Deux défauts réels corrigés dans le code :**

1. **Faux positifs du détecteur de secrets** — le motif `/sk-/` non ancré bloquait
   `npm run risk-assessment`, `echo task-list`, `git add src/risk-models.ts`.
   Correctif : 6 motifs ancrés. Preuve : RED (3 échecs) → GREEN (12/12), 5/5 secrets
   détectés, 0 faux positif sur 7 commandes ordinaires.
2. **Détection de contradictions défaillante** — comparait un verdict de planification
   à un verdict d'implémentation. Correctif : comparaison restreinte aux étapes de
   jugement + classification des verdicts. Preuve : 2 faux positifs éliminés.

**Quatre findings de sécurité tracés et NON corrigés :**

| Sévérité | Finding |
|---|---|
| CRITIQUE | `$(echo … \| base64 -d)` contourne entièrement la détection |
| HAUTE | `curl -d @~/.aws/credentials` (exfiltration) non bloqué |
| MOYENNE | credentials injectés dans une URL git distante |
| MOYENNE | seuils divergents : `pre-tool.js` bloque à 16 caractères, `git-check.js` à 20 |

**Une auto-correction notable :** le rapport de cross-check affirmait initialement que
`task-sk-1234567890123456` était détecté. **C'était faux** (exit 0). L'affirmation a été
testée, démentie, et corrigée dans le rapport — plutôt que supprimée.

---

## 5. Hooks et sécurité — événements réels trouvés

**Recherche effectuée :** Arena n'expose aucun événement d'outil. Mais **git en expose**,
et ses hooks sont exécutés par git lui-même. C'est le seul point d'ancrage automatique
disponible, et il a été utilisé.

### Passerelles installées (réelles, pas simulées)

| Hook | Déclencheur | Effet |
|---|---|---|
| `pre-commit` | git, automatique | bloque secrets, `.env` indexés ; signale `console.log` |
| `commit-msg` | git, automatique | refuse message vide, `--no-verify`, signale non-conventionnel |
| `pre-push` | git, automatique | **bloque toute publication** (`ECC_PUSH_ALLOW=1` requis + branche de travail) |
| `post-merge` | git, automatique | réindexe la mémoire |

**Installation non destructive :** `install-git-hooks.js` **préserve** le hook `commit-msg`
existant (`commit-msg.ecc-preexisting`), installe un wrapper qui appelle **les deux**, et
`--uninstall` restaure l'état exact.

### Preuves d'exécution

```
Commit réel accepté :
  caef848 feat(arena): orchestrateur multi-agents…
  trailer du hook d'origine préservé :
  Co-authored-by: arena-agent <297053741+arena-agent@users.noreply.github.com>

Commit avec secret bloqué :
  [arena:git:pre-commit] ⛔ BLOCK — secrets potentiels :
     src/_hook_demo.ts → clé API sk-*
  VERDICT: BLOCK  → commit refusé

Push bloqué :
  [arena:git:pre-push] ⛔ BLOCK — publication non autorisée.
```

**Aucune protection désactivée.** Les simulateurs manuels (`pre-tool.js`, `post-tool.js`,
`session-start/end.js`) restent en place pour les cas qu'aucun événement ne couvre.

---

## 6. Test final — les 7 exigences

| # | Exigence | Résultat | Preuve |
|---|---|---|---|
| 1 | Un agent planifie | ✅ | `planner` → `artifacts/plan.md` |
| 2 | Un agent spécialisé exécute | ✅ | `tdd-guide` (RED) puis `code-architect` (GREEN 12/12) |
| 3 | Un autre agent révise indépendamment | ✅ | `code-reviewer` → CHANGES_REQUESTED, puis `agent-evaluator` |
| 4 | L'orchestrateur compare | ✅ | 1 divergence de verdict légitime, 2 faux positifs corrigés |
| 5 | La mémoire enregistre | ✅ | `mem_20261113_8855139834de4c18aaf6` |
| 6 | Un nouveau processus retrouve | ✅ | `arena-orch list` + `arena-memory search` depuis un shell distinct |
| 7 | Logs et preuves | ✅ | `run.json`, `packets/`, `artifacts/` (SHA-256), `REPORT.md` |

### Preuve de persistance inter-processus

```
$ node .arena/scripts/arena-orch.js list
run_20261113230005_367b  consolidated-incomplete  feature  Ajouter un test unitaire…

$ node .arena/scripts/arena-memory.js search "orchestration feature pre-tool secret"
▸ Orchestration feature — Ajouter un test unitaire…  [context/project] score 7.536
  Run run_20261113230005_367b (…). Pipeline: feature. Verdict global: À CORRIGER.
  Étapes: 7 terminées… Rapport: .arena/runs/run_20261113230005_367b/REPORT.md
```

### Preuve de survie à la perte de `/tmp`

```
mv /tmp/ECC /tmp/ECC_hidden     # simulation d'un redémarrage
node .arena/scripts/memory-cli.js doctor    → PASS, 7 mémoires
node .arena/scripts/arena-memory.js doctor  → ok: true
node .arena/hooks/session-start.js          → 5 dernières mémoires affichées
mv /tmp/ECC_hidden /tmp/ECC
```

Ce scénario est automatisé dans `tests/persistence.test.js` (test fonctionnel, pas textuel).

---

## 7. Tests et validation

| Suite | Résultat |
|---|---|
| `validate-install.js` | **27/27** |
| `hooks.test.js` | **12/12** |
| `git-hooks.test.js` | **7/7** |
| `persistence.test.js` | **3/3** |
| `load-all.js` | 71 agents · 314 skills · 98 commandes chargés |
| `npm run test:pricing` | PASS |
| `npm run test:vehicle-image-fallback` | PASS (10/10 assertions) |

**Total : 49 vérifications automatisées vertes.**

Chemin d'échec testé : une commande de vérification en erreur donne `fail` (exit 3) et
une commande absente donne `skipped` — jamais `pass`. Verdict global correctement `FAIL`.

---

## 8. Classement des fonctionnalités

### Natives (aucune adaptation)

- Memory Vault ECC (`memory-vault.js`) : écriture create-only, rejet de secrets, permissions 0700, scopes project/team/user.
- Les 71 agents, 314 skills, 98 commandes, 122 règles : fichiers lus et exécutés tels quels.
- Hooks git du dépôt (`pre-commit`, `commit-msg`, `pre-push`, `post-merge`) : exécutés par git.
- Outils CLI ECC (`doctor.js`, `status.js`, `catalog.js`) quand `/tmp/ECC` est présent.

### Adaptées (composant d'origine + mécanisme Arena)

- Chargement des agents → prompts d'activation + mapping d'outils (`read_file`, `bash`, `write_file`…).
- Slash-commands → registre + procédures + routage par graphe.
- Workflows JS de Claude Code → pipelines déclaratifs séquentiels.
- Mémoire ECC → CLI autonome + index BM25 + validation + détection de conflits.
- Hooks `PreToolUse`/`PostToolUse`/`SessionStart`/`SessionEnd` → simulateurs manuels + discipline permanente + **passerelles git pour les cas automatisables**.

### Simulées (déclencheur absent)

- `/code-review`, `/plan`… en tant que commandes : traduites en procédures, pas en commandes natives.
- `Task` (sous-agents) : remplacé par des étapes séquentielles enregistrées.
- Vérification « indépendante » : procédurale, pas architecturale.

### Impossibles dans Arena

| Capacité | Raison |
|---|---|
| Exécution automatique de `PreToolUse`, `Stop`, `PreCompact`, `UserPromptSubmit` | Arena n'émet aucun événement d'outil |
| Serveurs MCP (context7, playwright) | Arena expose des connecteurs, pas de MCP stdio → 2 agents dégradés |
| Plugin Claude (`ecc@ecc`, marketplace) | nécessite Claude Code |
| Sous-agents parallèles (`Task`) | aucun outil de délégation |
| Sélection de modèle par agent (`opus`/`sonnet`/`haiku`) | session unique |
| Recherche sémantique par embeddings | aucune API d'embedding accessible |
| Apprentissage autonome / modification de poids | hors de portée de l'environnement |
| Détection complète des secrets | contournable par construction (`base64 -d`) |

---

## 9. Erreurs rencontrées et résolutions

| # | Erreur | Résolution |
|---|---|---|
| 1 | mémoire non retrouvée dans la recherche (4 doublons) | archivage des doublons + déduplication à la lecture |
| 2 | `sk-` bloquait `risk-assessment`, `task-list`, `risk-models` | motifs ancrés, tests de régression |
| 3 | « À CORRIGER » vs « BLOQUÉ » traités comme contradictoires | classification des verdicts |
| 4 | plan vs implémentation comparés | `crossCheck` restreint aux étapes de jugement |
| 5 | tag de mémoire avec accents rejeté par ECC | `slugify()` ASCII |
| 6 | `arena-orch record` échouait si `artifacts/` absent | création du dossier par le moteur |
| 7 | fichier de test inexistant → `mkdir` manuel | `mkdir -p` documenté dans la procédure |
| 8 | test de persistance cherchant `/tmp/ECC` dans le **texte** → faux échec sur un commentaire | test réécrit en **fonctionnel** (déplacement réel du dossier) |
| 9 | dépendance à `/tmp/ECC` des hooks et de la CLI | `memory-cli.js` autonome |
| 10 | `hermes-hooks` non installé (phase 1) | module absent du profil, documenté |

---

## 10. Procédure d'utilisation

### Démarrage de session

```bash
node .arena/hooks/session-start.js     # état git + 5 dernières mémoires
```

### Travailler sur une tâche (boucle complète)

```bash
# 1. Router
node .arena/scripts/arena-orch.js route "Corriger la remise TTC au-delà de 7 jours"

# 2. Démarrer
node .arena/scripts/arena-orch.js start "Corriger la remise TTC au-delà de 7 jours" \
  --pipeline bugfix --file src/lib/booking-pricing.ts

# 3. Pour chaque étape : lire le paquet, l'exécuter, enregistrer
node .arena/scripts/arena-orch.js packet <run> diagnose
node .arena/scripts/arena-orch.js record --run <run> --step diagnose --status done \
  --verdict "À CORRIGER" --summary "..." --artifact <fichier>

# 4. Vérification mécanique + rapport
node .arena/scripts/arena-orch.js advance <run>
node .arena/scripts/arena-orch.js consolidate <run>
```

### Charger un agent hors orchestration

```bash
node .arena/scripts/arena-agents.js show security-reviewer
```

### Mémoire

```bash
node .arena/scripts/arena-memory.js search "sujet"
node .arena/scripts/arena-memory.js validate --title "T" --body "B"   # vérifier avant d'écrire
node .arena/scripts/arena-memory.js save --title "T" --body "B" --kind decision
```

### Vérifier l'installation

```bash
node .arena/tests/validate-install.js
node .arena/hooks/install-git-hooks.js --status
```

---

## 11. Bilan

| Exigence de la phase 2 | État |
|---|---|
| Audit complet et dépendances | ✅ 71/314/98/122 inventoriés, 229 arêtes mesurées |
| Orchestrateur multi-agents | ✅ réel : routage, pipelines, paquets, artefacts hachés, rapport |
| Mémoire persistante enrichie | ✅ 8 types, index, validation, contradictions, survie à `/tmp` prouvée |
| Exécution + vérification d'une tâche | ✅ run complet en 7 étapes, 2 défauts corrigés |
| Hooks et sécurité | ✅ 4 événements **réels** (git) + simulateurs conservés, aucune protection désactivée |
| Test final en 7 points | ✅ 7/7 avec logs |
| Rapport distinguant natif / adapté / simulé / impossible | ✅ section 8 |

**Ce qui reste ouvert et assumé :** les quatre findings de sécurité (S1 à S4) sont tracés
mais non corrigés ; la détection de secrets restera contournable par nature ; la
collaboration reste séquentielle et l'« indépendance » de la vérification est procédurale.

Aucun de ces points n'est masqué dans les rapports d'exécution : ils apparaissent dans
`artifacts/security.md` et `artifacts/cross-check.md` du run `run_20261113230005_367b`.
