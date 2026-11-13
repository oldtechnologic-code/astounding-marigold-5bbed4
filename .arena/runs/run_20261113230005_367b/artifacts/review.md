# Revue indépendante — correctif `pre-tool.js` (run_20261113230005_367b)

**Agent :** code-reviewer · **Objet :** `.arena/hooks/pre-tool.js` (étape implement) + `.arena/tests/hooks.test.js`
**Méthode :** lecture du fichier complet, exécution de cas réels, comparaison avec les autres détecteurs du dépôt.

## Findings

### MEDIUM — F1 · Deux détecteurs de secrets divergents

| Fichier | Motif `sk-` | Effet |
|---|---|---|
| `.arena/hooks/pre-tool.js:59` | `(^|[^A-Za-z0-9_-])sk-[A-Za-z0-9_-]{16,}` | bloque dès 16 caractères |
| `.arena/hooks/git-check.js:41` | `\bsk-[A-Za-z0-9]{20,}` | bloque seulement à partir de 20 |

**Preuve exécutée** (clé de 21 caractères, `sk-abcdefghijklmnopqr`) :
- `pre-tool.js` → **exit 2** (bloqué)
- `git-check.js --event pre-commit` → **« aucun secret détecté » (VERDICT: OK)**

→ Une clé de 16 à 19 caractères passe le garde git et est bloquée par le simulateur :
**incohérence de politique de sécurité**. Défaut de maintenabilité (duplication) avec
impact réel (trou de couverture côté commit).

**Recommandation :** centraliser les motifs dans un module partagé
(`.arena/lib/secret-patterns.js`) importé par les deux, avec un seuil unique documenté.

### LOW — F2 · `git-check.js` n'accepte pas `-` et `_` dans le corps de clé

`sk-proj-…` (format réel des clés projet) contient des `-` et des `_`. Le motif
`[A-Za-z0-9]{20,}` s'arrête au premier `-` : si le segment après `sk-proj-` fait moins
de 20 caractères, la détection échoue. `pre-tool.js` gère déjà ce cas.

### LOW — F3 · `post-tool.js` avertit `console.log` sur les fichiers de test

`.arena/tests/hooks.test.js` déclenche l'avertissement alors que les `console.log`
y sont produits par le script testé, pas écrits par l'auteur. Bruit, non bloquant.
**Recommandation :** exclure `.arena/` du scan comme le fait déjà `git-check.js`.

### OK — points vérifiés sans défaut

- Le correctif ne crée **aucun faux négatif** : 5 familles de secrets testées (sk-, ghp_, AKIA, PEM, Slack, URL PostgreSQL) → 5/5 bloquées.
- Le correctif supprime les **faux positifs** : `risk-assessment`, `task-list`, `risk-models.ts`, `ls *.tsk` → 4/4 autorisées.
- Les motifs sont ancrés par frontière et n'utilisent plus de sous-chaîne nue.
- La suite de tests couvre désormais 12 cas (7 initiaux + 5 de régression), 12/12 verts.
- Aucun `console.log` de production ajouté ; pas de `--no-verify`, pas de commande destructive.

## Verdict

**CHANGES_REQUESTED** — F1 doit être corrigé (divergence de politique de sécurité).
F2 et F3 sont des améliorations à planifier.
