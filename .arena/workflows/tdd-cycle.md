# Cycle TDD — adaptation Arena

> Référence ECC : skill `tdd-workflow` (`.claude/skills/tdd-workflow/SKILL.md`) + agent `tdd-guide`.
> Principe : tests AVANT code, 80%+ de couverture (unit + intégration + E2E).

## Cycle RED → GREEN → REFACTOR

### RED — Écrire le test qui échoue
1. Charger `tdd-workflow` skill + agent `tdd-guide`.
2. Écrire le test décrivant le comportement attendu (feature, bug, refactor).
3. Exécuter le test → **constater l'échec** (preuve RED). Ne pas continuer sans preuve.
4. Si le repo est sous Git : checkpoint commit « test RED » sur la branche courante.

### GREEN — Plus petit changement pour passer
5. Implémenter le minimum pour faire passer le test.
6. Exécuter le test → **constater le succès** (preuve GREEN).
7. Checkpoint commit « implémentation GREEN ».

### REFACTOR — Nettoyer sans changer le comportement
8. `refactor-cleaner` : supprimer code mort, simplifier, sans changer le comportement.
9. Re-exécuter tous les tests → aucune régression.
10. Checkpoint commit « refactor ».

## Tests de ce projet

```bash
npm run test:pricing                          # logique tarifaire réservation
npm run test:vehicle-image-fallback           # fallback images véhicules
npm run build                                 # build Next.js (détecte erreurs TS/SSR)
```

- Unit : fonctions pures (pricing, validation Zod, calculs tarifaires).
- Intégration : API routes (`/api/public/reservations`), accès `pg` (mode DEMO si base injoignable).
- E2E (Playwright) : parcours réservation multi-étapes, filtres flotte, fiche véhicule.

## Règles

- Ne jamais écrire le code avant le test pour une feature/bugfix.
- Couvrir edge cases, erreurs, bornes.
- Un checkpoint commit par étape, message décrivant l'étape + preuve.
- Ne pas squash les checkpoints avant la fin du cycle.
