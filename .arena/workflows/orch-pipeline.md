# Pipeline d'orchestration multi-agents — adaptation Arena

> ECC orchestre ses agents via l'outil `Task`/`Agent` de Claude Code (parallélisme réel).
> Arena n'a pas cet outil : le pipeline est exécuté **séquentiellement dans la même session**,
> chaque phase produisant un artefact explicite pour la suivante. Le parallélisme est
> remplacé par des vérifications indépendantes enchaînées (review → verify).

## Pipeline complet (feature / bugfix / refactor)

```
Phase 0  MÉMOIRE      memory.js search → contexte prioritaire
Phase 1  PLAN         agent planner → plan.md (étapes, risques, ordre)
Phase 2  TDD          agent tdd-guide + skill tdd-workflow → tests RED
Phase 3  IMPLÉMENTATION  agent principal → code GREEN (plus petit diff possible)
Phase 4  REFACTOR     refactor-cleaner → nettoyage sans changement de comportement
Phase 5  REVIEW       code-reviewer + reviewer de langage (typescript/react) → findings
Phase 6  SÉCURITÉ     security-reviewer (si API/données sensibles) → findings
Phase 7  VÉRIFICATION verification-loop skill + tests projet + build → preuves
Phase 8  MÉMOIRE      memory.js save → décisions, leçons, runbooks
```

## Gates (arrêts obligatoires)

- **Gate 1 (après Phase 1)** : le plan est présenté à l'utilisateur avant implémentation
  pour les tâches complexes. Ne pas implémenter sans plan validé.
- **Gate 2 (après Phase 6)** : les findings `CRITICAL`/`HIGH` bloquent la finalisation.
  Ils doivent être corrigés ou explicitement acceptés par l'utilisateur.
- **Gate 3 (après Phase 7)** : aucune déclaration « terminé » sans preuves
  (tests passés, build OK, diff relu). Déclarer ce qui n'a **pas** été validé.

## Collaboration entre agents (séquentielle)

Chaque agent est chargé via :
```bash
node .arena/scripts/ecc-arena.js agent <nom> "<tâche avec contexte de la phase précédente>"
```
L'agent Arena suit le prompt produit, en utilisant le mapping d'outils
(`agents/tool-map.json`). Le contexte passé d'une phase à l'autre est **explicite** :
plan, diff (`git diff`), rapport de review, sortie de tests.

## Détection d'erreurs et de conflits

- `build-error-resolver` : erreurs de build/type — diff minimal, pas d'édition architecturale.
- `silent-failure-hunter` : échecs silencieux (catch vides, promesses non gérées).
- `agent-introspection-debugging` : si l'agent boucle ou dérive — capture, diagnostic,
  récupération contenue, rapport.
- `code-explorer` : comprendre le codebase avant de modifier (dépendances, call sites).
- Conflits : `git status` + `git diff` avant chaque phase d'écriture ; jamais de
  `git push` sans autorisation ; jamais de modification de la base de gestion Supabase.

## Workflows associés

- `tdd-cycle.md` — cycle RED → GREEN → REFACTOR détaillé
- `review-cycle.md` — revue adversariale (review → dedup → verify)
- Skill `orch-pipeline` (`.claude/skills/orch-pipeline/SKILL.md`) — référence ECC complète
