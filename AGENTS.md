# AGENTS.md — Ahmed Red Cars (site public) + ECC pour Arena AI

## ECC (Everything Claude Code v2.2.3) — installé et adapté pour Arena

Ce projet utilise **Everything Claude Code** (https://github.com/affaan-m/ECC, MIT)
installé via son installeur officiel (`claude-project`, `antigravity`, `copilot`,
`cursor` — profil `full`) et adapté pour **Arena AI** dans `.arena/`.

**Point d'entrée Arena : [.arena/ARENA.md](.arena/ARENA.md)**

```bash
node .arena/scripts/ecc-arena.js doctor          # santé
node .arena/scripts/ecc-arena.js list-agents     # 71 agents ECC
node .arena/scripts/ecc-arena.js list-skills     # 314 skills ECC
node .arena/scripts/ecc-arena.js agent planner "tâche"   # charger un agent
node .arena/scripts/ecc-arena.js skill tdd-workflow      # charger un skill
node .arena/tests/validate-install.js            # validation
```

- Agents : `.claude/agents/` (71) — index : `.arena/agents/INDEX.md`
- Skills : `.claude/skills/` (314) — index : `.arena/skills/INDEX.md`, sélection projet : `.arena/skills/CORE.md`
- Commandes : `.claude/commands/` (98) — registre : `.arena/commands/REGISTRY.md`
- Règles : `.claude/rules/ecc/` (common + typescript/react/web pour ce projet)
- Hooks : traduits en discipline permanente + simulateurs manuels (`.arena/hooks/`) — **pas d'auto-exécution dans Arena**
- Mémoire : vault ECC exécutable (`.ecc/memory/`) — voir `.arena/memory/README.md`
- Workflows : `.arena/workflows/` (orchestration séquentielle, gates, TDD, revue adversariale)

> Honnêteté : Arena n'a pas de plugin Claude, de slash-commands, d'événements hooks,
> de `subagent_type` ni d'outil Workflow. Les agents/skills/commands/rules/mémoire
> sont **opérationnels via adaptation manuelle** ; hooks/workflows sont **simulés/adaptés**.
> Détail : `.arena/ARENA.md` §2. Rapport complet : `ECC-INSTALL-REPORT.md`.

## Projet — site public Ahmed Red Cars

Next.js 15 (App Router), React 19, Tailwind CSS v4, `pg` vers Supabase PostgreSQL.
Thème « Ivoire & Encre ». Mobile-first, SEO local Maroc. Voir `README.md`, `DEPLOY.md`,
`INTEGRATION.md`.

### Discipline ECC applicable à chaque tâche

1. Charger le skill pertinent (`.arena/skills/CORE.md`) avant d'agir.
2. Tâche complexe → agent `planner` d'abord, plan validé (Gate 1).
3. Feature/bugfix → TDD (`tdd-workflow`, tests avant code, 80%+ couverture).
4. Après modification → `code-reviewer`, puis `security-reviewer` si sensible (Gate 2).
5. Avant de terminer → `verification-loop` + tests (`npm run test:pricing`,
   `test:vehicle-image-fallback`, `npm run build`) (Gate 3).
6. Sauvegarder décisions/leçons dans le memory vault (`memory.js save`).
7. Ne jamais modifier la base de gestion Supabase (lecture seule + écritures
   additives documentées uniquement). Ne jamais afficher de secret.
