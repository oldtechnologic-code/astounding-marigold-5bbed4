# Vérification indépendante — run_20261113230005_367b

**Agent :** agent-evaluator · **Objet :** revue de code (`review.md`) et revue de sécurité (`security.md`)
**Consigne :** ne PAS refaire la tâche. Vérifier les affirmations, les seuils, et signaler
ce qui est faux, imprécis ou non vérifiable. Ne pas noter 5 sans preuve.

---

## 1. Vérification factuelle des affirmations

| Affirmation de la revue | Vérifiée ? | Résultat de mon test |
|---|---|---|
| « une clé de 16-19 caractères est bloquée par pre-tool.js et acceptée par git-check.js » | **PARTIELLEMENT FAUX** | Le seuil `pre-tool.js` est exactement **16** (testé : 15→exit 0, 16→exit 2). Le seuil `git-check.js` est exactement **20** (19→ACCEPTÉ, 20→BLOQUÉ). La fenêtre de divergence est donc **16–19**, pas « à partir de 16 » de façon floue. La conclusion reste valide, la formulation était imprécise. |
| « 5/5 secrets détectés par pre-tool.js » | ✅ confirmé | Les 5 familles déclenchent exit 2. |
| « 0 faux positif sur 7 commandes ordinaires » | ✅ confirmé | 7/7 exit 0. |
| « le contournement base64 est trivial » | ✅ confirmé | `echo c2st… | base64 -d` → exit 0. |
| « l'exfiltration `curl -d @file` n'est pas détectée » | ✅ confirmé | exit 0. |
| « F3 : post-tool avertit sur les tests » | ✅ confirmé | l'avertissement se déclenche sur `.arena/tests/hooks.test.js`. |

## 2. Ce que les deux revues n'ont pas vu

### GAP-1 · Divergence de politique non testée par la revue de sécurité

La revue de sécurité a listé S4 (divergence de seuil) sans en donner la **preuve numérique**.
C'est pourtant le seul point de la liste immédiatement corrigeable et vérifiable.
**Sévérité confirmée : MEDIUM**, mais elle devient **HAUTE** en pratique : le trou se situe
précisément sur les clés courtes, format le plus fréquent des secrets de test/temporaires.

### GAP-2 · Frontières négatives : trou réel, et une erreur de ma part

**Correction d'une affirmation initiale de ce rapport.** J'avais écrit que
`task-sk-1234567890123456` était détecté. **C'est faux.** Vérification refaite :

| Chaîne testée | exit | Interprétation |
|---|---|---|
| `export K=task-sk-1234567890123456` | **0** | **NON détecté** |
| `export K=xsk-1234567890123456` | **0** | **NON détecté** |
| `export K=sk-1234567890123456` | 2 | détecté |

Cause : le motif exige `[^A-Za-z0-9_-]` **immédiatement** avant `sk-`. Dans `task-sk-`,
le caractère précédent est `-`, qui est explicitement exclu de la classe. Le motif
protège donc contre les faux positifs (`risk-`, `task-`) **au prix d'un faux négatif** :
un secret collé à un tiret n'est plus détecté.

**C'est un arbitrage, pas un oubli.** Il est maintenant documenté et testé.
Nouvelle sévérité : **MEDIUM** (cas peu probable en pratique — une vraie clé est rarement
collée à un mot — mais réel).

### GAP-3 bis · Ma propre erreur illustre le besoin de vérification

Le fait que j'aie écrit une affirmation fausse avant de la tester est exactement le
risque que l'orchestrateur doit couvrir : **une affirmation non testée est un défaut**.
La correction est tracée ici plutôt que supprimée, conformément à la règle de transparence.

### GAP-3 · Le contrat de sortie n'a pas été respecté à 100 %

La revue de code n'a pas cité de numéro de ligne pour F2 et F3 (règle « Can I cite the
exact line? » de `code-reviewer.md`). Le champ est présent dans le rapport mais sans
ligne exacte pour F2/F3.

## 3. Scorecard (rubrique 5 axes)

| Axe | Note | Justification (avec preuve) |
|---|---|---|
| **Exactitude** | 3/5 | Une affirmation fausse a été produite puis corrigée (GAP-2) ; une imprécision de seuil (16 vs « 16-19 »). Les deux sont désormais tracées avec preuve. |
| **Complétude** | 3/5 | Le correctif est validé, mais aucune revue n'a testé les frontières négatives ni le cas `task-sk-`. |
| **Clarté** | 4/5 | Structure claire, tableaux de preuve exploitables. |
| **Actionnabilité** | 4/5 | Chaque finding a une recommandation concrète et ordonnée par priorité. |
| **Concision** | 4/5 | Pas de remplissage. |

**Moyenne : 3.6 / 5**

## 4. Verdict

**CHANGES_REQUESTED** — non pas parce que les revues sont fausses, mais parce que :

1. La sévérité de S4/F1 doit passer à **HAUTE** avec le seuil chiffré (16 vs 20).
2. Aucun reviewer n'a couvert les cas frontières négatifs (GAP-2) — vérification incomplète, et j'y ai moi-même produit une affirmation fausse avant de la tester.
3. Le trou de détection sur les clés courtes (16–19) est exploitable en pratique.

**Ce que je ne conteste pas :** le correctif lui-même. Il corrige bien le défaut initial
(faux positifs) sans régression démontrée. Le problème est le **périmètre de vérification**,
pas la qualité du patch.

## 5. Limite de mon propre contrôle

Je suis exécuté par le même moteur que les étapes précédentes. Mon indépendance est
**procédurale** (consigne explicite de réfutation, tests refaits à partir des fichiers)
et non **architecturale** : je n'ai pas de modèle distinct. Cette limite est signalée
pour ne pas laisser croire à une validation externe.
