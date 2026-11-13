# LYRA — rapport de phase 3

**Branche** : `arena/bbf23da7-astounding-marigold-5bbed4`
**Commits** : `bd68c53` (implémentation), `054d63f` (rapport), `420c370` (index) — précédent : `3b06572`
**Date** : 2026-11-13
**Portée** : couche cognitive au-dessus d'ECC (phase 1) et de la couche Arena (phase 2).
Aucune réinstallation d'ECC, aucun composant supprimé, aucun `git push`.

---

## 0. En une phrase

LYRA est un ensemble de fichiers et de vérifications qui rendent le travail
traçable, la mémoire structurée et les décisions contestables ; ce n'est ni un
modèle entraîné, ni une conscience, ni un second système intelligent.

---

## 1. Les trois décisions que vous avez tranchées, et leur effet réel

| Décision | Effet dans le code | Vérifié par |
|---|---|---|
| Magasin de confiance **séparé** | `.arena/lyra/memory/<id>.json` lié par `id` au vault ECC ; le schéma ECC n'est pas modifié | 30 fiches pour 30 mémoires, `doctor ok:true` |
| Sécurité **S3+S4 seulement** | référentiel unique + motif DSN ; S1/S2 en INFO non bloquant | S3 4/4, S4 aligné, S1 1/8, S2 0/6 |
| Promotion **humaine uniquement** | `promote()` lève une exception sans `--by`, et refuse toute régression | 4 tests de refus dédiés |

---

## 2. Réellement exécuté vs simulé

### Réellement exécuté

| # | Capacité | Preuve (commande / mesure) |
|---|---|---|
| 1 | Journal hash-chaîné | `lyra ledger verify` → `ok:true` ; test négatif : une entrée modifiée est détectée |
| 2 | Mémoire structurée, schéma 5 catégories | 30 fiches, `doctor` 30/30 |
| 3 | Continuité inter-sessions | 4 processus `node` distincts, état retrouvé mot pour mot |
| 4 | Missions + suivi de tâches | mission livrée avec 6/6 tâches `verified` et preuves par tâche |
| 5 | Conseil contradictoire | conseil réel sur Zod → **RÉFUTÉE** sur un fait vérifié par `grep` |
| 6 | A/B + promotion + rollback | A/B attribuable à la version (`LYRA_AB_VERSION`), rollback effectif |
| 7 | Correction S3/S4 | hooks mesurés à l'identique sur 15/16/19/20 caractères |
| 8 | Traçabilité des changements | 422 entrées de journal chaînées couvrant toutes les actions ci-dessus |

### Simulé, ou absent

- **Aucun second modèle.** Les 5 rôles du conseil sont joués par un seul modèle ;
  `independence: "procedural"` est écrit dans chaque conseil et rappelé dans
  chaque verdict.
- **Aucun apprentissage.** Aucun poids modifié, aucun fine-tuning. Le mot
  « amélioration » désigne un cycle évaluation → décision humaine → rollback.
- **3 catégories sur 5 sont peuplées.** `decisional` et `temporary` existent dans
  le schéma et sont acceptées, mais aucune fiche n'y a été créée : les décisions
  vivent dans `decisions.json` et les hypothèses temporaires n'ont pas été
  utilisées. Le schéma est complet, le remplissage ne l'est pas.
- **Aucune détection sémantique.** `decisions.findConflicts()` est lexical
  (Jaccard + négations) ; il rate les contradictions sans mots communs.
- **Aucune surveillance automatique.** Arena n'émet pas d'événements d'outils :
  les hooks hors git restent des scripts lancés manuellement.

---

## 3. Ce que j'ai trouvé en implémentant (et corrigé)

Ces points ne sont pas des détails : chacun aurait produit un résultat faux.

1. **Le A/B ne prouvait rien.** Les deux versions exécutaient la même commande :
   impossible d'attribuer un résultat à la version. La version est maintenant
   transmise par `LYRA_AB_VERSION`. Un test vérifie que seule v2 passe.
2. **La détection de paraphrase était fausse.** La similarité comparait le JSON
   (noms de champs `proposal` / `criticism` compris), ce qui diluait la mesure.
   Elle compare désormais le texte des contributions.
3. **Un conseil clos pouvait être re-clos**, en réécrivant le verdict et en
   ajoutant une entrée au journal. La clôture est maintenant idempotente.
4. **Des champs obligatoires vides masquaient un garde-fou.** Refuser une preuve
   vide au moment de la saisie cachait le diagnostic ; elle est désormais
   acceptée à la saisie et **refusée à la clôture**, avec le motif affiché.
5. **Un motif `sk-` comptait un caractère de trop.** Le seuil annoncé et le seuil
   mesuré divergeaient d'une unité. Aligné et vérifié aux quatre longueurs.
6. **Les tests polluaient l'état réel** (missions fictives, 22 runbooks, mémoires
   durables, 110 conseils). Isolation par `LYRA_DATA_DIR` et
   `LYRA_SKIP_MEMORY_WRITE`; vérifié : 80 fichiers avant, 80 après.

### Le hook a bloqué mon propre commit

Le premier `git commit` a été **refusé** par `.arena/hooks/git-check.js` : les
fichiers de test contenaient des charges utiles ressemblant à de vraies clés.
Je n'ai pas contourné le hook. Les fixtures sont désormais assemblées à
l'exécution (`SK(n)`, `DSN(...)`), et le commit suivant a été validé :
`✅ aucun secret détecté`. C'est la démonstration la plus directe que le garde
fonctionne.

---

## 4. Sécurité — état exact, sans arrondi

| Menace | Avant | Après | Statut |
|---|---|---|---|
| S1 secret construit à l'exécution | 1/8 | 1/8 | **non traitable** — INFO |
| S2 exfiltration (`@.env`) | 0/6 | 0/6 | **non traitable** — INFO |
| S3 identifiants dans une URL | 1/4 | **4/4** | corrigé |
| S4 divergence de seuil `sk-` | 15 vs 16 | seuil unique 16 | corrigé |

Faux positifs mesurés sur le jeu légitime : **0**.

**Angle mort documenté et figé par un test** : `pre-tool.js --tool Write` ne
contrôle que le **nom** du fichier, jamais son contenu. Un secret écrit dans un
fichier au nom anodin passe ce hook ; `git-check` le bloque à l'indexation. Ce
comportement est verrouillé par le test « ANGLE MORT DOCUMENTÉ » pour que
personne ne le confonde avec une protection.

**Aucun scanner artisanal n'est une garantie.** `scan()` renvoie une clause de
non-garantie à chaque appel, et `blockMessage()` ne promet jamais une couverture
totale.

Hooks Git : 4 wrappers intacts, sauvegardes `.ecc-preexisting` conservées,
`--uninstall` inchangé.

---

## 5. Vérifications finales

| Suite | Résultat |
|---|---|
| `continuity.test.js` | 5/5 |
| `council.test.js` | 10/10 |
| `procedural.test.js` | 13/13 |
| `security.test.js` | 11/11 |
| `hooks.test.js` | 12/12 |
| `git-hooks.test.js` | 7/7 |
| `persistence.test.js` | 3/3 |
| `validate-install.js` | **31/31** |

Les quatre suites LYRA sont branchées sur `validate-install.js` (27 → 31 tests).
Elles ont été exécutées **deux fois de suite** sans échec ni résidu.

État : `doctor ok:true`, 30/30 fiches, index à jour, journal `ok:true`.

---

## 6. Limites à ne pas masquer

1. **Pas d'apprentissage.** La mémoire est un ensemble de fichiers relus.
2. **Pas de second modèle.** L'indépendance du conseil est procédurale.
3. **Confiance auto-déclarée**, non calibrée ; seule la corroboration par
   sources distinctes est une règle mécanique.
4. **Conflits détectés lexicalement** : faux négatifs et faux positifs possibles.
5. **S1/S2 restent ouverts** ; aucun contournement d'exfiltration n'est couvert.
6. **`purge` déplace en `.trash-*`**, il ne supprime pas : la trace prime.
7. **Le journal n'est pas signé** : il détecte une altération naïve, pas un
   adversaire qui réécrirait tout depuis la genèse.
8. **`persistence.test.js` (phase 2) écrit une vraie mémoire à chaque
   exécution** — comportement pré-existant, non modifié ici. Après une exécution
   de la suite, `memory backfill` recrée les fiches manquantes ; c'est documenté
   plutôt que corrigé silencieusement.
9. **Aucune conscience, aucune intention.** LYRA ne « pense » pas ; il vérifie
   des conditions et refuse de conclure quand elles ne sont pas réunies.

---

## 7. Fichiers livrés

| Fichier | Rôle |
|---|---|
| `.arena/lib/secret-patterns.js` | référentiel unique des motifs (S3/S4) |
| `.arena/hooks/pre-tool.js` | importe le référentiel ; S1/S2 en INFO |
| `.arena/hooks/git-check.js` | importe le référentiel (plus de motif dupliqué) |
| `.arena/lyra/lib/*.js` | ledger, trust, council, mission, decisions, procedural, context |
| `.arena/lyra/scripts/lyra.js` | CLI (`.arena/scripts/lyra.js` en raccourci) |
| `.arena/lyra/tests/*.test.js` | 4 suites, 39 tests |
| `.arena/lyra/README.md` | documentation complète, capacités et limites |
| `.arena/lyra/data/`, `memory/`, `procedures/` | état réel du système |
| `.arena/ARCHITECTURE.md` | §6 mis à jour (S3/S4 corrigés), §6 bis ajoutée |
| `LYRA-ARCHITECTURE-PROPOSAL.md` | proposition d'architecture validée |
| `.arena/tests/validate-install.js` | suite LYRA branchée (31/31) |

Les artefacts de mes essais (22 runbooks de test, 11 missions fictives,
110 conseils de test, 69 évaluations A/B) ont été **déplacés** hors du dépôt
dans `/home/user/lyra-test-residues-20261113/`, jamais supprimés.
