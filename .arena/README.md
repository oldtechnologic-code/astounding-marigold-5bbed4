# .arena — Adaptateur ECC pour Arena AI

Point d'entrée : **[ARENA.md](./ARENA.md)** (documentation complète).

```bash
node .arena/scripts/ecc-arena.js doctor          # santé de l'installation
node .arena/scripts/ecc-arena.js list-agents     # 71 agents
node .arena/scripts/ecc-arena.js list-skills     # 314 skills
node .arena/tests/validate-install.js            # validation automatisée (18 contrôles)
node .arena/tests/load-all.js                    # chargement réel 71+314+98 composants
node --test .arena/tests/hooks.test.js           # tests unitaires des hooks
```

| Dossier | Contenu |
|---|---|
| `agents/` | Index des 71 agents + mapping d'outils ECC→Arena |
| `skills/` | Index des 314 skills + sélection CORE pour ce projet |
| `commands/` | Registre des 98 commandes (traduction sans slash natif) |
| `hooks/` | Traduction des hooks (simulés, manuels) + simulateurs |
| `memory/` | Memory vault ECC (exécutable, testé) |
| `workflows/` | Orchestration multi-agents séquentielle |
| `scripts/` | CLI unifiée `ecc-arena.js` |
| `tests/` | Validation automatisée de l'installation |
