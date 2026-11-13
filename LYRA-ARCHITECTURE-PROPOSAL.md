# LYRA — architecture proposée (phase 3, AUDIT PRÉALABLE)

> **Statut : proposition, non implémentée.** Aucun fichier n'a été créé ou modifié pour LYRA.
> Ce document doit être validé avant toute écriture de code.
> Date : 2026-11-13 · Branche : `arena/bbf23da7-astounding-marigold-5bbed4`

---

## 0. Résumé pour décision

LYRA est une **couche de coordination** au-dessus de l'orchestrateur ECC existant.
Elle n'exécute pas d'agents et n'apprend rien : elle **structure, trace et vérifie**
ce que l'agent Arena fait déjà.

**Trois découvertes de l'audit imposent des choix de conception** (§2) :

1. Le vault ECC n'accepte qu'un seul statut de confiance (`unreviewed`) → LYRA a besoin de son **propre magasin** pour la confiance et la validation.
2. `git-check.js` ne scanne que **les fichiers indexés**, jamais **les commandes** → il est structurellement aveugle à l'obfuscation (S1).
3. Le détecteur actuel **manque 15 cas sur 24** dont **7/8 cas S1** → il ne peut pas être présenté comme une garantie.

---

## 1. Audit de l'existant (mesuré le 2026-11-13)

### 1.1 Composants réutilisables (ne pas dupliquer)

| Composant | Lignes | Ce que LYRA réutilise |
|---|---|---|
| `.arena/lib/registry.js` | 297 | Inventaire agents/skills/commands + graphe 229 arêtes |
| `.arena/lib/router.js` | 287 | Scoring expliqué (BM25 plafonné + intentions + profil projet) |
| `.arena/lib/orchestrator.js` | 611 | Pipelines, paquets, artefacts SHA-256, vérification mécanique |
| `.arena/lib/memory.js` | 410 | Validation, déduplication, index BM25, conflits |
| `.arena/lib/core.js` | 116 | Tokenisation, Jaccard, I/O atomique, hachage |
| `.arena/data/project-profile.json` | 164 | 25 agents préférés, 27 skills, domaines exclus |
| `.arena/workflows/pipelines.json` | 315 | 5 pipelines + commandes de vérification réelles |
| `.arena/hooks/install-git-hooks.js` | 133 | Installateur réversible (à **préserver tel quel**) |

**Conclusion :** LYRA est une couche **mince** (~1 200 lignes estimées). Réécrire le routage
ou l'orchestration serait une faute.

### 1.2 État de la mémoire

17 mémoires, kinds utilisés : `fact`(11), `context`(3), `lesson`(1), `runbook`(1), `handoff`(1).
**Toutes `trust: unreviewed`.** Aucun champ de provenance structuré au-delà de
`sourceHarness`. Aucune date de vérification. Aucun lien de justification de décision.

---

## 2. Les trois contraintes découvertes

### 2.1 Contrainte A — le vault ne sait pas dire « vérifié »

`MEMORY_TRUST_STATES = ['unreviewed']` (`.claude/scripts/lib/memory-vault.js`).
C'est un choix de conception d'ECC : *une mémoire écrite par un outil n'est jamais une
politique exécutable*. Tenter `trust: 'verified'` → rejet silencieux, la valeur reste `unreviewed`.

**Conséquence pour LYRA :** les 5 catégories demandées (épisodique, sémantique, procédurale,
décisionnelle, temporaire) **ne peuvent pas** être encodées dans le champ `kind` (8 valeurs
fixes) ni dans `trust`.

**Deux options :**

| | A. Étendre le vault (modifier ECC) | B. Magasin LYRA séparé (surcouche) |
|---|---|---|
| Respecte l'intégrité ECC | ❌ modifie un composant installé | ✅ intact |
| Survit aux mises à jour ECC | ❌ écrasé | ✅ |
| Confiance/validation/provenance | ✅ natif | ✅ via fichier annexe lié par `id` |
| Complexité | faible | moyenne (jointure par id) |
| **Recommandé** | | **✅ B** |

**Option B retenue :** `.arena/lyra/memory/<id>.json` (métadonnées enrichies) lié par `id`
à la mémoire ECC dans `.ecc/memory/`. Le vault reste la source du texte ; LYRA porte
la couche de confiance. Risque de désynchronisation → **mitigé** par un `doctor` qui vérifie
que chaque fiche LYRA a bien une mémoire ECC correspondante, et inversement.

### 2.2 Contrainte B — git-check est aveugle aux commandes

`git-check.js` appelle `stagedFiles()` puis scanne **le contenu des fichiers indexés**.
Un secret construit à l'exécution (`$(base64 -d …)`) n'existe dans aucun fichier indexé :
il est **invisible par construction**. Ce n'est pas un bug à corriger, c'est une limite de
positionnement.

**Conséquence :** traiter S1 exige un contrôle **au moment de la commande**, donc dans
`pre-tool.js` (le simulateur manuel) — et ce contrôle restera **manuel**.

### 2.3 Contrainte C — le détecteur actuel est très faible

Matrice d'obfuscation exécutée (24 cas, `/tmp/s_audit.js`) :

| Catégorie | Bloqués par `pre-tool.js` | Bloqués par `git-check.js` |
|---|---|---|
| S1 obfuscation (8 cas) | **1/8** | 0/8 |
| S2 exfiltration (6 cas) | **0/6** | 0/6 |
| S3 credentials URL (4 cas) | 2/4 | 2/4 |
| S4 seuils (3 cas) | 3/3 | 1/3 |
| Légitimes (3 cas) | 0 faux positif | 0 faux positif |

**15 cas manqués sur 24.** Aucun faux positif.

**Ce que cela signifie honnêtement :** le scanner actuel protège contre l'erreur
d'inattention (coller une clé dans un fichier), **pas** contre un acteur qui obfusque.
Il ne doit jamais être décrit comme une barrière de sécurité.

---

## 3. Architecture LYRA proposée

### 3.1 Vue d'ensemble

```
┌─────────────────────────────────────────────────────────────────────┐
│ LYRA  (.arena/lyra/)                                    NOUVEAU     │
│                                                                     │
│  mission.js      objectifs en cours, critères, échéances, état       │
│  context.js      contexte global borné (projet + mission + mémoire)  │
│  continuity.js   reprise inter-session : dernier état, tâches        │
│  council.js      raisonnement contradictoire (5 rôles)               │
│  decisions.js    décisions + justifications + alternatives écartées  │
│  procedural.js   bibliothèque de procédures versionnées + A/B        │
│  trust.js        confiance, provenance, validation, contradictions   │
│  ledger.js       journal d'audit chaîné (hash-link) de tout change   │
└─────────────────────────────────────────────────────────────────────┘
             │ consomme (lecture seule)
             ▼
┌─────────────────────────────────────────────────────────────────────┐
│ ECC + Arena (existant, NON MODIFIÉ sauf 2 fichiers de sécurité)      │
│  routers · orchestrator · memory vault · git hooks réversibles      │
└─────────────────────────────────────────────────────────────────────┘
```

### 3.2 Objectif 1 — Couche centrale

| Capacité demandée | Implémentation | Réel / simulé |
|---|---|---|
| Contexte global | `context.js` assemble projet + mission + N mémoires + derniers runs, **avec budget de tokens** et liste explicite de ce qui est exclu | réel |
| Objectifs en cours | `mission.js` : `{id, but, critères d'acceptation, statut, runs liés}` | réel |
| Continuité inter-sessions | `continuity.js` : lit le dernier état, reconstruit « où on en est » | réel (fichiers) |
| Sélection des agents | **réutilise `router.js`** + contraintes de mission (agents interdits, budget) | réel |
| Cohérence des décisions | `decisions.js` : détecte une décision qui contredit une décision antérieure active | réel (heuristique lexicale) |
| Suivi des tâches | machine à états stricte (`todo → doing → blocked → done → verified`) | réel |
| Traçabilité des changements | `ledger.js` : chaque entrée contient le hash de la précédente (chaîne vérifiable) | réel |

**Limite :** « contexte global » n'est pas une fenêtre infinie. LYRA impose un budget
(ex. 8 000 caractères) et **écrit noir sur blanc ce qu'il a coupé**. Sans cela, le contexte
global devient un mensonge commode.

### 3.3 Objectif 2 — Mémoire structurée

Cinq catégories, mappées sur les `kind` ECC (qui restent inchangés) + métadonnées LYRA :

| Catégorie LYRA | `kind` ECC utilisé | Exemple |
|---|---|---|
| Épisodique | `context` | « le build a échoué à 14h32, cause X » |
| Sémantique | `fact` | « le pooler Supabase utilise 6543 » |
| Procédurale | `runbook` | « pour builder sans DB : ALLOW_BUILD_WITHOUT_DB=true » |
| Décisionnelle | `decision` | « on garde pg plutôt que Prisma pour la lecture » |
| Temporaire | `note` + `expiresAt` | « branche de travail actuelle, à oublier dans 7 j » |

**Métadonnées LYRA obligatoires sur chaque fiche :**

```json
{
  "id": "mem_20261113_xxx",
  "schema": "lyra.memory.v1",
  "category": "semantic",
  "provenance": { "source": "agent:security-reviewer", "run": "run_...", "evidence": ["artifacts/x.md"] },
  "createdAt": "2026-11-13T…",
  "verifiedAt": null,
  "confidence": 0.0,
  "validation": "unverified",
  "supersedes": [],
  "contradicts": [],
  "expiresAt": null
}
```

`confidence` : **auto-évaluation explicite**, jamais présentée comme une probabilité
calibrée. `validation` : `unverified | corroborated | refuted | superseded`.
Une information n'atteint `corroborated` que si **deux sources indépendantes** (deux runs
ou deux agents distincts) la confirment, et la fiche cite les deux.

### 3.4 Objectif 3 — Raisonnement contradictoire

**Le point le plus important, et le plus facile à falsifier.**

Dans Arena, tous les rôles sont joués par **le même modèle**. Présenter 5 prompts comme
5 intelligences indépendantes serait un mensonge. LYRA l'assume et le rend visible :

```
Rôles (même modèle, perspectives imposées) :
  1. PROPOSANT    — propose une solution + hypothèses explicites
  2. CRITIQUE     — consigne : chercher la faille, interdit de proposer une alternative
  3. FACTUEL      — vérifie chaque affirmation par exécution/lecture, marque VRAI/FAUX/NON VÉRIFIABLE
  4. AVOCAT DU DIABLE — défend la solution rejetée
  5. SYNTHÈSE     — confronte, ne peut conclure que sur les points FACTUEL vérifiés
```

**Garde-fous anti-mystification :**

- Chaque rôle est étiqueté `same-model-role`, jamais `independent-agent`.
- Le rapport affiche : `Modèle sous-jacent : unique. Indépendance : procédurale.`
- `council.js` **exige** que le rôle FACTUEL ait exécuté au moins une commande ou lu un
  fichier (preuve jointe). Sinon la synthèse est `NON CONCLUANTE`.
- Si deux rôles produisent des textes de similarité Jaccard > 0,85, LYRA le signale :
  « la critique n'est pas indépendante, elle paraphrase la proposition ».
  (Ce mécanisme existe déjà dans `crossCheck()` — réutilisé.)

### 3.5 Objectif 4 — Amélioration continue (procédurale)

Bibliothèque de procédures versionnées : `.arena/lyra/procedures/<nom>/v1.md`, `v2.md`…

Cycle imposé :

```
1. erreur observée      → entrée dans errors.jsonl (existant)
2. répétition détectée  → même signature ≥ 3 fois
3. correction proposée  → nouvelle version de procédure (jamais en place)
4. évaluation A/B       → exécution de la suite de tests contre v(n) et v(n+1)
5. décision             → promotion SI v(n+1) ≥ v(n) sur tous les critères
                          ET aucun test régressé
6. sinon                → v(n+1) marquée `rejected`, v(n) conservée
```

**Promotion = action humaine** (`lyra procedure promote --by <nom>`), jamais automatique.
C'est la garantie exigée : « aucune modification automatique des instructions centrales ».
`lyra procedure rollback` restaure v(n) en une commande et trace l'événement.

### 3.6 Objectif 5 — Sécurité

**Traitement proposé de S1–S4 :**

| # | Approche | Honnêteté |
|---|---|---|
| **S1** obfuscation | **Analyse statique de la commande** : détecter les *primitives de reconstruction* (`base64 -d`, `xxd -r`, `printf \x`, `rev`, `eval`, `$(…)` imbriqué, `python -c base64`) **avant** de se demander s'il y a un secret. Plus une **règle de refus** : pas de décodage+exécution dans une même commande. | Réduit la surface, **ne garantit rien**. Un attaquant déterminé contournera. Le rapport l'écrira. |
| **S2** exfiltration | Bloquer `curl/wget/scp/nc` avec `@fichier` sensible, `\|` vers hôte externe, et liste de chemins sensibles (`.env`, `.aws/`, `.ssh/`, `.npmrc`). | Détection de forme, contournable par indirection. |
| **S3** URL credentials | Étendre le motif à `(https?|ftp|postgres|mysql|redis)://[^:@/\s]+:[^@/\s]+@` | Fiable sur la forme. |
| **S4** seuils | **Module unique** `.arena/lib/secret-patterns.js` importé par `pre-tool.js` ET `git-check.js` — fin de la divergence. | Correction réelle et testable. |

**Modifications de fichiers existants (2 seulement, à valider) :**

1. `.arena/hooks/pre-tool.js` — remplacer les motifs inline par l'import du module partagé + ajouter la détection de primitives d'obfuscation.
2. `.arena/hooks/git-check.js` — idem pour la source unique des motifs.

**Aucune modification** de `.arena/hooks/install-git-hooks.js`, du wrapper, ni du manifeste.
La réversibilité (`--uninstall`) reste intacte et sera re-testée.

**Position de principe inscrite dans le code :** le scanner est un **garde-fou de
distraction**, pas un contrôle de sécurité. Il sera nommé ainsi dans sa sortie.

### 3.7 Objectif 6 — Validation

Test de continuité **multi-sessions et multi-processus** :

```
Session A (processus 1)  : mission créée, contexte construit, agents routés,
                           analyse produite, décision enregistrée
Session B (processus 2)  : retrouve la mission et la décision sans variable partagée
Session C (processus 3)  : procédure v1 évaluée → v2 proposée → tests A/B → rollback
Session D (processus 4)  : vérifie que le rollback est bien effectif et tracé
```

Chaque session est un `node` distinct lancé par le test. **Aucune mémoire de processus.**

Critères de réussite mesurables :
- la décision de A est retrouvée par B avec son `id` et sa justification ;
- la procédure de C est réversible et l'état d'avant est restauré bit à bit (hash) ;
- le `ledger` est chaîné et vérifiable (`lyra ledger verify` → OK) ;
- si une étape échoue, le test échoue (pas de verdict complaisant).

---

## 4. Ce que LYRA ne sera pas

| Tentation | Réalité |
|---|---|
| « Conscience » ou « agent autonome » | Non. C'est un ensemble de fichiers + scripts déterministes. |
| « Apprentissage » | Non. Aucune modification de poids. Seules des **procédures textuelles** changent, sur validation humaine. |
| « Agents indépendants » | Non. Même modèle, rôles imposés. Étiqueté partout. |
| « Recherche sémantique » | Non. Recherche lexicale (BM25). Les embeddings ne sont pas accessibles. |
| « Sécurité garantie » | Non. Réduction de surface, mesurée par une matrice de tests qui publie ses échecs. |
| « Contexte global infini » | Non. Budget explicite + aveu de ce qui est coupé. |

---

## 5. Modifications nécessaires (récapitulatif)

### Nouveaux fichiers (aucun existant supprimé)

```
.arena/lyra/
  README.md                 documentation + limites
  lib/lyra.js               noyau (mission, contexte, continuité)
  lib/trust.js              confiance, provenance, validation, contradictions
  lib/council.js            raisonnement contradictoire (5 rôles)
  lib/decisions.js          décisions + cohérence
  lib/procedural.js         procédures versionnées + A/B + rollback
  lib/ledger.js             journal chaîné
  scripts/lyra.js           CLI unique
  memory/                   fiches de métadonnées (liées aux ids ECC)
  procedures/<nom>/vN.md    bibliothèque procédurale
  data/missions.json        objectifs
  data/decisions.json       décisions
  data/ledger.jsonl         journal
  tests/continuity.test.js  test multi-sessions
  tests/council.test.js     test du raisonnement contradictoire
  tests/procedural.test.js  test A/B + rollback
  tests/security.test.js    matrice S1-S4 (échecs assumés publiés)
```

### Fichiers existants modifiés (2, sous réserve de validation)

| Fichier | Modification | Réversible ? |
|---|---|---|
| `.arena/hooks/pre-tool.js` | import du module de motifs + détection d'obfuscation | oui (git) |
| `.arena/hooks/git-check.js` | import du même module (fin de divergence S4) | oui (git) |

### Fichier nouveau partagé

| Fichier | Raison |
|---|---|
| `.arena/lib/secret-patterns.js` | source unique des motifs (corrige S4 par construction) |

### Ce qui n'est PAS touché

- `.claude/`, `.agents/`, `.github/`, `.cursor/` (installation ECC)
- `.ecc/memory/` (vault) — écrit uniquement via l'API ECC
- `.git/hooks/` — **aucune réinstallation**, l'installateur réversible reste intact
- `.arena/lib/router.js`, `orchestrator.js`, `registry.js` — réutilisés, non modifiés
- Tous les fichiers de projet (`src/`, `package.json`, etc.)

---

## 6. Estimation et risques

| Élément | Estimation |
|---|---|
| Nouvelles lignes de code | ~1 500 (lib + CLI + tests) |
| Tests ajoutés | ~4 suites, ~30 cas |
| Risque principal | complexité de la jointure LYRA ↔ vault ECC (désynchronisation) |
| Mitigation | `lyra doctor` vérifie la bijection ; toute fiche orpheline est signalée |
| Risque secondaire | le raisonnement contradictoire peut devenir théâtral |
| Mitigation | garde-fous §3.4 (preuve exigée, détection de paraphrase) |

---

## 7. Questions à trancher avant implémentation

1. **Magasin LYRA séparé** (§2.1 option B) ou extension du format ECC ? → je recommande B.
2. **Budget de contexte** : 8 000 caractères par défaut convient-il ?
3. **Promotion de procédure** : validation humaine uniquement (recommandé), ou seuil
   automatique quand tous les tests passent ?
4. **Périmètre sécurité** : j'applique S1–S4 **tels que décrits** (avec échecs publiés),
   ou je limite à S3+S4 (les seuls corrigeables de façon fiable) en documentant S1/S2
   comme non traitables ?
5. **Exécution du test de continuité** : 4 sessions réelles (plus lent) ou 4 processus
   simulés en séquence (rapide mais moins probant) ? → je recommande 4 processus réels.

---

*Proposition soumise à validation. Aucune implémentation n'a été commencée.*
