# Audit final des couleurs du dashboard

## Périmètre

Audit appliqué au dashboard dans `src/**` (hors HTML e-mail, rendu canvas et
sélecteurs internes de bibliothèques). Le système ne dépend pas d’une palette
par écran : les valeurs sont définies dans `src/app/globals.css`, puis les
vues utilisent des tokens Tailwind ou les classes sémantiques centralisées.

## Source unique de vérité

| Rôle | Token | Valeur claire |
|---|---|---:|
| Background global | `--background` / `--paper` | `#F5F4F2` |
| Carte | `--card` / `--paper-raised` | `#FFFFFF` |
| Surface secondaire | `--surface-secondary` / `--paper-deep` | `#F8F8F7` |
| Bordure | `--border` | `#E5E3E0` |
| Texte principal | `--foreground` / `--ink` | `#171717` |
| Texte secondaire | `--muted-foreground` | `#6B6B6B` |
| Marque | `--brand` / `--primary` | `#B5122B` |

Les thèmes clair et sombre déclarent les mêmes rôles. Aucun composant de vue ne
redéfinit ces valeurs.

## Contrôles métier centralisés

- `src/lib/constants.ts` est l’unique mapping des statuts véhicule,
  réservation, paiement, maintenance et KYC vers `tone-*`.
- `src/lib/format.ts` distingue systématiquement **retard** (`danger`),
  **urgent** (`warning`), **à venir** (`info`) et **planifié** (`neutral`).
- `StatusBadge`, `StatusChip`, `IconTile` et `IndicatorIcon` rendent les mêmes
  rôles visuels sur toutes les pages.
- Les actions destructives utilisent `destructive` / `destructive-outline`;
  elles ne réutilisent pas le rouge de marque.
- Les graphiques utilisent `--chart-1` à `--chart-6`, une palette data sans
  rouge de marque ni rouge danger. Les tendances s’appuient sur
  `--chart-positive` et `--chart-negative`.

## Vérifications par fonctionnalité

| Fonctionnalité | Règle vérifiée |
|---|---|
| Flotte | disponible vert, loué/réservé bleu, maintenance ambre, hors service rouge |
| Réservations | confirmée/terminée vert, attente ambre, en cours/nouvelle bleu, annulée gris |
| Paiements / factures | payé vert, partiel ambre, impayé rouge, annulation gris |
| Maintenance | en retard rouge, urgent ambre, à venir bleu, planifiée grise, terminée verte |
| Liste noire / dommages | danger rouge, y compris les actions de blocage et suppression |
| Revenus / statistiques | hausse verte, baisse et impayé rouges ; séries de graphiques indépendantes de la marque |
| Navigation / CTA | rouge de marque réservé à l’identité, l’élément actif et l’action principale |

## Exceptions intentionnelles

Les seuls hexadécimaux hors tokens de dashboard restent justifiés et isolés :

- `src/lib/email.ts` : HTML d’e-mail, où les variables CSS ne sont pas prises
  en charge par les clients de messagerie.
- `src/lib/vehicle-photo.ts` et `src/lib/avatar-photo.ts` : fond blanc fixe
  pour le rendu canvas des images. Le `SignaturePad` de l'application utilise
  désormais les tokens du thème, y compris pour son canvas exporté.
- `src/components/ui/chart.tsx` : `#ccc` et `#fff` sont des sélecteurs visant
  les attributs par défaut de Recharts, pas des couleurs d’interface.
- `src/app/demo/mock-data.ts` : valeurs de données historiques de démonstration;
  les graphiques affichés sont rendus avec les tokens centralisés.
- `--whatsapp` / `--whatsapp-deep` : couleurs officielles de la marque tierce.

## Commandes d’audit

```bash
# Rechercher une couleur locale dans les vues du dashboard
rg -n --glob '*.{tsx,ts,css}' --glob '!src/app/api/**' \
  '(#[0-9a-fA-F]{3,8}\b|rgba?\(|\b(?:bg|text|border)-(?:red|orange|amber|green|blue)-[0-9]+\b)' src

# Vérifier les mappings de statut et échéance
rg -n 'VEHICLE_STATUS|RESERVATION_STATUS|MAINTENANCE_STATUS|urgencyClass' src/lib src/components
```

Voir `DESIGN-SYSTEM.md` pour les règles d’usage complètes.
