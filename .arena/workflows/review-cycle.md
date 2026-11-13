# Cycle de revue adversariale — adaptation Arena

> Référence ECC : workflow natif `workflows/orch-review.workflow.js` (Claude Code Workflow tool)
> + commande `/orch-review`. Arena n'a pas d'outil Workflow : ce cycle est exécuté
> séquentiellement, avec les mêmes garanties (fail-closed, dedup, vérification adversariale).

## Séquence

### 1. REVIEW — un reviewer par dimension, en parallèle logique

Exécuter séquentiellement (même session) :
- `code-reviewer` (correctness & qualité) — toujours
- Reviewer de langage (`typescript-reviewer` / `react-reviewer`) — selon les fichiers touchés
- `security-reviewer` — uniquement si le diff touche API, auth, données client, SQL

Chaque reviewer produit des findings avec : sévérité (CRITICAL/HIGH/MEDIUM/LOW),
fichier:ligne, extrait de preuve, explication.

### 2. DEDUP — fusionner les doublons

Les reviewers indépendants signalent souvent la même ligne. Fusionner par extrait
de preuve normalisé (le code fautif, pas le titre). Garder la sévérité la plus stricte
et tracer quelles dimensions ont signalé chaque finding.

### 3. VERIFY — réfutation adversariale

Chaque finding unique CRITICAL/HIGH est soumis à un vérificateur indépendant
qui tente de le **réfuter** (défaut : réfuté en cas d'incertitude).
MEDIUM/LOW passent en advisory sans vérification.

## Verdict (fail-closed)

- `CHANGES_REQUESTED` si : un bloqueur confirmé, OU une dimension a échoué,
  OU un finding CRITICAL/HIGH n'a pas pu être vérifié (jamais approuvé par défaut).
- `APPROVE` uniquement si : aucune dimension en échec ET aucun bloqueur confirmé.
- Présenter `blocking` (à corriger avant Gate 2) et `advisory` (informatif) séparément.
- L'humain approuve le commit final. Le cycle ne committe jamais seul.

## Commande Arena

```bash
node .arena/scripts/ecc-arena.js command orch-review
# Puis suivre : git diff → reviewers → dedup → verify → verdict
```
