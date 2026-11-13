# Skills ECC prioritaires — Ahmed Red Cars (Next.js 15 / React 19 / TypeScript / Supabase)

> Charger uniquement les skills nécessaires à la tâche (contexte limité).
> Source : `.claude/skills/<nom>/SKILL.md`.

## Toujours actifs (discipline)

| Skill | Quand |
|---|---|
| `tdd-workflow` | Toute feature, bugfix, refactor — tests d'abord, 80%+ couverture |
| `verification-loop` | Avant de déclarer une tâche terminée |
| `security-review` | Toute modification touchant API publique, auth, données client |
| `coding-standards` | Style de code du projet |
| `strategic-compact` | Contexte qui se remplit — compaction stratégique |

## Stack applicative

| Skill | Usage |
|---|---|
| `typescript-patterns` | Types stricts, generics, unions discriminées |
| `react-patterns` | React 19, Server/Client Components, hooks |
| `react-testing` | Tests composants React |
| `frontend-patterns` | Patterns frontend généraux |
| `frontend-design-direction` | Direction design « Ivoire & Encre » |
| `backend-patterns` | API routes Next.js, logique serveur |
| `api-design` | Contrats API (`/api/public/reservations`) |
| `postgres-patterns` | Requêtes `pg`, pooler Supabase (6543/5432) |
| `prisma-patterns` | Schéma Prisma (lecture seule ici — ne pas modifier la base de gestion) |
| `database-migrations` | Migrations additives uniquement (ex. table `Notification`) |
| `e2e-testing` | Playwright — parcours réservation multi-étapes |
| `nextjs-turbopack` | Build Next.js 15 / Turbopack |
| `accessibility` | WCAG 2.2, mobile-first 360/390/412px, RTL arabe |
| `design-system` | Tokens Tailwind v4 (`globals.css`), composants `src/components/ui` |

## Méthodologie

| Skill | Usage |
|---|---|
| `plan-canvas` | Planification visuelle des features |
| `context-and-decisions` | Tracer les décisions d'architecture |
| `change-impact` | Analyser l'impact d'un changement |
| `code-tour` | Onboarding / exploration du codebase |
| `agent-introspection-debugging` | Diagnostiquer un échec d'agent (boucle, dérive) |
| `unified-memory` | Utilisation du memory vault ECC |

## Règles applicables (`.claude/rules/ecc/`)

- `common/` — toujours : `agents`, `code-review`, `coding-style`, `development-workflow`, `git-workflow`, `hooks`, `patterns`, `performance`, `security`, `testing`
- `typescript/` — style, patterns, sécurité, testing TS
- `react/` — patterns React, hooks, testing
- `web/` — design-quality, performance, accessibilité web
