# LYRA — couche cognitive au-dessus d'ECC et de la couche Arena

> **Ce que LYRA est** : une couche de mémoire structurée, de traçabilité et de
> discipline de décision, implémentée en fichiers dans ce dépôt.
> **Ce que LYRA n'est pas** : un modèle entraîné, un agent autonome, une
> conscience, ni un système qui « apprend » en modifiant les poids d'un modèle.
> Aucun apprentissage de poids n'a lieu ici. Ce qui est appelé « amélioration »
> est un cycle **évaluation → décision humaine → rollback**, pas un
> entraînement.

Toutes les affirmations de ce document ont été vérifiées par exécution.
Les commandes sont reproductibles.

---

## 1. Ce qui est réellement exécuté

| Capacité | État | Preuve |
|---|---|---|
| Journal chaîné (hash) de tous les événements | **réel** | `lyra ledger verify` → `ok:true` |
| Missions avec machine à états `todo→doing→blocked→done→verified` | **réel** | transitions refusées si invalides (test) |
| Mémoire 5 catégories avec provenance/confiance/validation | **réel** | 23 fiches dans `.arena/lyra/memory/` |
| Contexte borné (défaut 8000 car.) à partir du vault + missions | **réel** | `lyra context "<requête>"` |
| Conseil contradictoire à 5 rôles + garde-fous de clôture | **réel** | 10 tests dédiés |
| A/B de procédures par exécution de vraies commandes | **réel** | la version est transmise aux commandes (`LYRA_AB_VERSION`) |
| Promotion humaine obligatoire, refus en cas de régression | **réel** | 4 tests de refus |
| Rollback tracé | **réel** | test de bout en bout |
| Détection de conflits entre décisions (heuristique) | **réel mais heuristique** | Jaccard + négations, voir §5 |
| Détection de secrets S3/S4 dans les hooks | **réel** | `security.test.js` |
| Isolation des tests hors de l'état réel | **réel** | `LYRA_DATA_DIR` |

**Simulé / non implémenté** : aucune inférence par un modèle local, aucune
pondération de confiance calibrée, aucune sélection d'agents par apprentissage,
aucune correction automatique d'instructions.

---

## 2. Les cinq catégories de mémoire

Chaque fiche est un fichier JSON dans `.arena/lyra/memory/<id>.json`, lié par
`id` à la mémoire du vault ECC. **Le schéma du vault ECC n'est jamais modifié** :
il refuse toute valeur de `trust` autre que `unreviewed`, donc les métadonnées
de confiance vivent dans ce magasin séparé.

| Catégorie | Contenu | Rempli par |
|---|---|---|
| `episodic` | ce qui s'est passé dans une session | backfill / sessions |
| `semantic` | faits sur le projet | backfill depuis le vault |
| `procedural` | runbooks, procédures | backfill + promotions |
| `decisional` | décisions et alternatives rejetées | `lyra decision open` |
| `temporary` | hypothèses à jeter | usage explicite |

Chaque fiche porte : `provenance`, `createdAt`, `confidence` (**auto-évaluation
non calibrée**, pas une probabilité), `validation` ∈ {`unverified`,
`corroborated`, `refuted`, `expired`}, `sources[]`, `evidence[]`.

Règles de confiance appliquées par le code, pas seulement documentées :

- `corroborate()` **refuse** une source déjà connue : ce n'est pas une
  corroboration indépendante.
- `corroborated` exige **au moins deux sources distinctes**.
- `refute()` et `expireDue()` existent et sont journalisés.

---

## 3. Le conseil contradictoire (et pourquoi ce n'est pas un panel)

Cinq rôles : `proposer`, `critic`, `factchecker`, `devil`, `synthesis`.

**Un seul modèle joue les cinq rôles.** Le champ `independence` vaut
`procedural`, et `modelNotice` est inscrit dès l'ouverture. Le verdict final
répète : « Verdict produit par UN modèle jouant 5 rôles. Ce n'est pas une
validation externe. »

Trois garde-fous **bloquants** décident du verdict :

| Condition | Verdict |
|---|---|
| un rôle manque | `INCOMPLET` |
| pas de preuve (`command` ou `file`) du factchecker | `NON CONCLUANTE` |
| aucune affirmation classée | `NON CONCLUANTE` |
| au moins une affirmation `FAUX` | `RÉFUTÉE` (même avec des preuves) |
| ≥1 `VRAI`, 0 `FAUX`, preuves présentes | `CORROBORÉE` |
| proposition ≈ critique (Jaccard > 0.85) | signal `paraphrase` |

Démonstration réelle effectuée : un conseil sur l'ajout de Zod dans
`/api/public/reservations` a été **RÉFUTÉ** parce que l'hypothèse « aucune
validation n'existe déjà » est fausse — `route.ts:3` importe déjà `zod`. La
vérification a été faite par `grep` et lecture de fichier, pas déclarée.

---

## 4. Amélioration continue — sans apprentissage

```
constat d'erreur → procédure proposée (v N+1) → A/B exécuté
   → si régression : promotion REFUSÉE
   → si neutre/amélioration : promotion HUMAINE (--by obligatoire)
   → trace mémoire kind=runbook
   → si dégradation ultérieure : rollback tracé
```

Points importants :

- **Aucune modification automatique des instructions centrales.** `promote()`
  exige `--by`. Sans auteur humain, exception.
- L'A/B exécute de **vraies commandes** avec `LYRA_AB_VERSION` dans
  l'environnement : le résultat est attribuable à la version. Sans cette
  variable, un A/B ne pourrait rien prouver (même script des deux côtés) —
  c'était un défaut réel, corrigé.
- Détection de répétition : `memory doctor` signale les doublons et
  quasi-doublons (Jaccard ≥ 0.9) ; `decisions.findConflicts()` signale les
  décisions incompatibles.

---

## 5. Sécurité — ce qui est traité, ce qui ne l'est pas

Source unique de motifs : `.arena/lib/secret-patterns.js`, importée par
`pre-tool.js` **et** `git-check.js`. Un seuil divergent entre les deux hooks
était un défaut réel ; il est corrigé par construction (mesure identique).

| Menace | Traitement | Efficacité mesurée |
|---|---|---|
| S1 secret construit à l'exécution | **non traitable** — INFO seulement | 1/8 |
| S2 exfiltration via `@.env` | **non traitable** — INFO seulement | 0/6 |
| S3 identifiants dans une URL | motif ajouté | **4/4** |
| S4 seuil de clé `sk-` | seuil unifié à 16 | identique dans les deux hooks |

**Aucune garantie.** Un secret construit à l'exécution n'est pas détectable par
ce garde-fou. `scan()` renvoie `disclaimer` sur **chaque** appel, et
`blockMessage()` ne promet jamais une protection totale. Faux positifs
mesurés : 0 sur le jeu de commandes légitimes testé.

**Angle mort mesuré et figé par un test** : `pre-tool.js --tool Write` ne
contrôle que le **nom** du fichier, pas son contenu. Un secret écrit dans un
fichier au nom anodin passe ce hook ; le garde réel est `git-check` au moment
de l'indexation. Ce comportement est verrouillé par
`tests/security.test.js` → « ANGLE MORT DOCUMENTÉ », pour que personne ne le
prenne pour une protection.

Les hooks Git (4 wrappers) sont inchangés et réversibles :
`node .arena/hooks/install-git-hooks.js --status` / `--uninstall`.

---

## 6. CLI

```bash
node .arena/scripts/lyra.js mission create "<but>" --criterion "<critère>"
node .arena/scripts/lyra.js mission resume [<id>] [--json]
node .arena/scripts/lyra.js context "<requête>" [--budget 8000]
node .arena/scripts/lyra.js memory save --title "…" --body "…" --kind fact --source "agent:…"
node .arena/scripts/lyra.js memory list|show|backfill|doctor
node .arena/scripts/lyra.js decision open --topic "…" --choice "…" \
     --rationale "…" --rejected "…" --source "agent:…" [--confidence 0.7]
node .arena/scripts/lyra.js decision list [--status active]
node .arena/scripts/lyra.js decision conflicts
node .arena/scripts/lyra.js decision revert <id> --reason "…"
node .arena/scripts/lyra.js council open "<question>"
node .arena/scripts/lyra.js council submit <id> <role> --file <json>
node .arena/scripts/lyra.js council close <id>
node .arena/scripts/lyra.js procedure create|propose|evaluate|promote|rollback|purge
node .arena/scripts/lyra.js ledger verify|list
node .arena/scripts/lyra.js doctor
```

`--criterion`, `--rejected` et `--evidence` sont répétables.

---

## 7. Variables d'environnement

| Variable | Effet |
|---|---|
| `LYRA_DATA_DIR` | déplace **tout** l'état (journal, missions, conseils, procédures) — utilisé par les tests |
| `LYRA_SKIP_MEMORY_WRITE=1` | la promotion ne touche pas au vault durable (tests) |
| `LYRA_SESSION` | étiquette de session dans le journal |
| `LYRA_AB_VERSION` / `LYRA_AB_PROCEDURE` / `LYRA_AB_IS_CANDIDATE` | lus par les commandes de l'A/B |

Ces variables ne désactivent **aucun contrôle** : elles changent l'emplacement
de l'état ou une écriture de confort, jamais une validation.

---

## 8. Tests

```bash
node --test .arena/lyra/tests/continuity.test.js   #  5 tests
node --test .arena/lyra/tests/council.test.js      # 10 tests
node --test .arena/lyra/tests/procedural.test.js   # 13 tests
node --test .arena/lyra/tests/security.test.js     # 11 tests
node .arena/tests/validate-install.js              # 31/31
```

Les quatre suites sont branchées sur `validate-install.js`. Elles tournent en
bac à sable (`LYRA_DATA_DIR`) : ni mission fictive, ni mémoire durable, ni
procédure résiduelle. Vérifié par exécution deux fois de suite.

Le test de continuité lance **4 processus `node` distincts** : aucune variable
ni objet n'est partagé, tout passe par des fichiers. Il inclut un test négatif
d'altération du journal (une entrée modifiée doit être détectée).

---

## 9. Limites assumées

1. **Pas d'apprentissage.** Aucun poids modifié, aucun fine-tuning, aucun
   modèle local. La « mémoire » est un ensemble de fichiers relus.
2. **Il n'y a pas de second modèle.** Le conseil est une procédure de
   discipline, pas une intelligence collective. L'indépendance est
   *procédurale*, jamais épistémique.
3. **La confiance est auto-déclarée.** `confidence` n'est pas calibrée ; seule
   la corroboration par sources distinctes est une règle mécanique.
4. **La détection de conflits est lexicale** (Jaccard + négations). Elle rate
   les contradictions sémantiques sans mots communs, et peut en inventer sur
   des formulations proches. Champ `judgment` obligatoire pour trancher.
5. **S1/S2 restent non traités.** Signalés en INFO non bloquant. Aucune
   prétention à couvrir l'exfiltration ou l'obfuscation.
6. **`purge` déplace en `.trash-*`, il ne supprime pas.** L'accumulation est
   volontaire : la trace passe avant la propreté.
7. **Le journal n'est pas signé cryptographiquement** : une chaîne de hachage
   détecte une altération accidentelle ou naïve, pas un adversaire qui réécrit
   tout le fichier depuis la genèse.
8. **Aucune conscience, aucune intention.** LYRA est un protocole de fichiers
   et de vérifications.
