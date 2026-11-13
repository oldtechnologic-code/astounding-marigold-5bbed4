# Skills ECC dans Arena

## Principe

Les 314 skills ECC sont des dossiers `.claude/skills/<nom>/SKILL.md`.
Arena les charge par lecture directe — aucune exécution native requise.
C'est le composant ECC le plus compatible avec Arena.

## Utilisation

```bash
node .arena/scripts/ecc-arena.js skill tdd-workflow
node .arena/scripts/ecc-arena.js skill security-review
node .arena/scripts/ecc-arena.js list-skills
```

Ou lecture directe : `read_file .claude/skills/<nom>/SKILL.md`.

## Sélection

- `CORE.md` — skills prioritaires pour ce projet (Next.js/TS/Supabase).
- `INDEX.md` — les 314 skills avec descriptions.
- Charger uniquement les skills nécessaires à la tâche (contexte limité).
