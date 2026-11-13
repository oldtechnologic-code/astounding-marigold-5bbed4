# Workflows ECC dans Arena

## Principe

ECC orchestre ses agents via l'outil `Task` (parallélisme) et le `Workflow` tool
de Claude Code (scripts JS déterministes). Arena n'a ni l'un ni l'autre :
les workflows sont décrits en Markdown et exécutés séquentiellement par l'agent.

## Workflows disponibles

| Fichier | Contenu |
|---|---|
| `orch-pipeline.md` | Pipeline complet planner → TDD → implémentation → review → sécurité → vérification → mémoire (avec gates) |
| `tdd-cycle.md` | Cycle RED → GREEN → REFACTOR avec checkpoints Git |
| `review-cycle.md` | Revue adversariale review → dedup → verify (fail-closed) |

## Références ECC natives (non exécutables dans Arena)

- `workflows/orch-review.workflow.js` (source ECC) — script Workflow tool Claude Code
- Skill `orch-pipeline` — référence complète du pipeline
- Commandes `/orch-*`, `/multi-*` — surfaces Claude Code uniquement
