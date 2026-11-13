# Plan — test unitaire : pre-tool bloque une commande contenant un secret

**Agent :** planner · **Run :** run_20261113230005_367b
**Tâche :** ajouter un test unitaire vérifiant que `.arena/hooks/pre-tool.js` bloque une commande contenant un secret.

## 1. Constat de départ (vérifié, pas supposé)

Un test « secret » **existe déjà** dans `.arena/tests/hooks.test.js:30` :
`curl -H "Authorization: Bearer ghp_abcdefghijklmnopqrst" …` → attend `exit 2`.
La tâche n'est donc pas « ajouter un test » mais **« consolider la couverture réelle »**.

## 2. Exploration du mécanisme réel

`.arena/hooks/pre-tool.js:55` :
```js
if (/(sk-|ghp_|AKIA[0-9A-Z]{16}|-----BEGIN .*PRIVATE KEY-----)/.test(cmd)) { … block }
```
→ Le motif `sk-` **n'est pas ancré** : il matche n'importe quelle occurrence de « sk- »
au milieu d'un mot (`risk-`, `task-`, `disk-`).

## 3. Bug identifié (PREUVE d'exécution)

| Commande testée | Verdict attendu | Verdict réel |
|---|---|---|
| `npm run risk-assessment` | ALLOW (exit 0) | **BLOCK (exit 2)** |
| `git add src/risk-models.ts` | ALLOW (exit 0) | **BLOCK (exit 2)** |
| `echo task-list` | ALLOW (exit 0) | **BLOCK (exit 2)** |
| `df -h # disk usage` | ALLOW (exit 0) | ALLOW |

Le hook bloque du travail légitime : c'est un défaut de sûreté (protection qui
gêne sans protéger), pas seulement une imprécision.

## 4. Étapes proposées (ordre et risques)

1. **Corriger le motif** : exiger une frontière avant `sk-` et une longueur de clé
   réaliste (`(^|[^A-Za-z0-9])sk-[A-Za-z0-9_-]{16,}`), idem `ghp_`, `AKIA`, PEM.
   *Risque :* motif trop strict → faux négatifs. *Mitigation :* conserver les 4 familles
   et ajouter un cas de test positif pour chacune.
2. **Tests** (tdd-workflow) : ajouter les régressions `risk-assessment`, `task-list`,
   `risk-models.ts` et un cas positif par famille de secret.
3. **Vérifier** : `node --test .arena/tests/hooks.test.js` doit passer intégralement.
4. **Revue indépendante** : `code-reviewer` puis `agent-evaluator`, avec consigne
   explicite de chercher les faux négatifs introduits.

## 5. Critères d'acceptation

- [ ] `npm run risk-assessment` → exit 0
- [ ] `echo task-list` → exit 0
- [ ] `curl -H "… ghp_…"` → exit 2
- [ ] clé `sk-` de 32+ caractères → exit 2
- [ ] clé PEM → exit 2
- [ ] suite `.arena/tests/hooks.test.js` : 100 % verte

## 6. Limites / hypothèses

- Aucune revue de sécurité exhaustive n'est visée : seuls les faux positifs sont traités.
- Le hook reste **manuel** (Arena n'émet pas d'événements d'outils) ; la passerelle git
  (`pre-commit`) couvre les cas automatisables.
