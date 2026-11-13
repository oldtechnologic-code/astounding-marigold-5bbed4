# Commandes ECC dans Arena

## Principe

Les 98 commandes ECC (`.claude/commands/*.md`) sont des prompts avec substitution
d'arguments (`$ARGUMENTS`). Arena n'a pas de système slash : chaque commande est
traduite en procédure (skill + agent + workflow).

## Utilisation

```bash
node .arena/scripts/ecc-arena.js command code-review
node .arena/scripts/ecc-arena.js command quality-gate
node .arena/scripts/ecc-arena.js list-commands
```

## Registre

`REGISTRY.md` — les 98 commandes avec descriptions.
Exemples de traduction :

| Commande | Traduction Arena |
|---|---|
| `/react-test` (ou `/python-test`, …) | skill `tdd-workflow` + `react-testing` + agent `tdd-guide` + `workflows/tdd-cycle.md` |
| `/quality-gate` | tests + build + lint, gate de fin de tâche |
| `/plan` | agent `planner` + skill `plan-canvas` |
| `/code-review` | agent `code-reviewer` + skill `verification-loop` |
| `/build-fix` | agent `build-error-resolver` |
| `/orch-review` | `workflows/review-cycle.md` (review → dedup → verify) |
| `/learn` | skill `continuous-learning` + memory vault `save` |
