# Ahmed Red Cars — Design system

_Dernière mise à jour : 30/10/2026, branche `redesign/css-consolidation`._

## 1. Source unique : `src/app/tokens.css`

Toutes les décisions visuelles portent un nom `--ds-*`, défini **une seule fois**
dans `src/app/tokens.css` (première feuille importée par `src/app/[lang]/layout.tsx`).

| Famille | Tokens | Notes |
|---|---|---|
| Marque | `--ds-color-brand`, `-hover`, `-active`, `--ds-color-on-brand`, `--ds-color-brand-text-on-light/-dark`, `--ds-color-brand-highlight-on-dark`, `--ds-color-brand-soft` | Référencent les primitives `--brand-*` de `globals.css` |
| Encres / surfaces | `--ds-color-ink`, `-ink-deep`, `-ink-night`, `-ink-raised`, `--ds-color-paper`, `-ivory`, `-ivory-accent`, `-surface`, `-muted`, `-line`, `-line-ink`, `-line-night` | Trois encres coexistent (voir §4) |
| Typographie | `--ds-font-latin-sans` (Manrope), `--ds-font-latin-display` (Fraunces), `--ds-font-arabic-sans` (Readex Pro), `--ds-font-arabic-display` (Amiri), rôles `--ds-font-body` / `--ds-font-display` (basculent en `[dir="rtl"]`), échelle `--ds-text-*`, `--ds-tracking-*`, `--ds-leading-*` | |
| Espacement | `--ds-space-1 … -24` (base 4 px), `--ds-gutter`, `--ds-section-y`, `--ds-container`, `--ds-container-wide` | |
| Rayons | `--ds-radius-xs/sm/md/field/lg/xl/card/pill` | |
| Ombres | `--ds-shadow-soft/card/lift/float/bar` | |
| Mouvement | `--ds-ease-out`, `--ds-ease-expo`, `--ds-ease-cinematic`, `--ds-ease-standard`, `--ds-dur-fast/base/slow` | Durées ramenées à 0,01 ms sous `prefers-reduced-motion` |
| Focus | `--ds-focus-ring`, `--ds-focus-offset` | |

## 2. Ce qui a été consolidé (sans changement visuel)

Les variables suivantes, dispersées dans plusieurs feuilles, sont devenues des
**alias** des tokens (même valeur calculée) :

- `campaign-experience.css` : `--font-sans/heading/display/hero`, `--arc-editorial(-ar)`
  (latin et arabe), `--arc-campaign-ink/paper/line/muted/red/ease/cinematic/gutter/section-space`
- `atelier.css` : tout le bloc `--atelier-*`
- `cinematic-hero.css` : `--arc-cinematic-highlight`
- `cinematic-motion.css` : `--arc-motion-ease`
- `booking-onboarding.css` : `--bk-ease`, `--bk-radius-card`, `--bk-radius-field`
- `refonte.css` : `--refonte-radius-control`
- `hero-motion.css` : `--hm-ease-out`
- `mobile-nav.css` : `--mnav-ease`

Remplacements mécaniques dans toutes les feuilles (hors `tokens.css`) :

- `cubic-bezier(0.22, 1, 0.36, 1)` → `var(--ds-ease-out)` (89 occurrences)
- `cubic-bezier(0.16, 1, 0.3, 1)` → `var(--ds-ease-expo)` (29)
- `border-radius: 999px` → `border-radius: var(--ds-radius-pill)` (83)
- `#111516` → `var(--ds-color-ink-night)` (2)

Contrôle : captures pleine page avant/après, comparées pixel par pixel
(13 pages × 390 et 1440 px, FR + AR) — voir le rapport de commit.

## 3. Ordre de la cascade

`tokens.css` → `globals.css` → `legacy-layers.css` (ex-`refonte` + `premium` +
`premium-v2`) → `buttons` → `fleet` → `fleet-focus` → `showroom` → `car-of-month` →
`booking-onboarding` → `mobile-nav` → `footer` → `surfaces.css` (ex-`virtuo` +
`action-buttons` + `white-surface-system` + `surfaces`) → `home-layout` →
`hero-slide-layout` → `luxury-redesign` → `cinematic-motion` → `campaign-experience` →
`cinematic-hero` → `atelier.css`.
`atelier.css` reste la dernière couche : elle corrige, elle ne redéfinit pas de valeurs
de base.

## 4. Consolidation — état au 30/10/2026

Fait (branche `redesign/css-consolidation`, aucun changement visuel mesuré) :

- **Règles mortes retirées** : 3 059 lignes. Seules les règles dont chaque sélecteur
  exige une classe absente de tout le code (classes dynamiques et classes de
  bibliothèques exclues) ont été supprimées.
- **Feuilles regroupées** sans changer l'ordre : 36 → 31 feuilles
  (`refonte`/`premium`/`premium-v2` → `legacy-layers.css` ;
  `virtuo`/`action-buttons`/`white-surface-system` → `surfaces.css` ;
  `pro-mobile.css`, vide, supprimé).
- Contrôle : 39 captures pleine page (13 pages FR/AR × 390/768/1440 px) comparées
  au pixel avant/après chaque étape.

Reste à faire, une PR par ligne, chacune avec revue visuelle :

1. Retirer de `globals.css` les familles `@theme` surchargées (Inter, Barlow
   Condensed, Tajawal) — exige de vérifier que Tailwind ne génère plus
   d'utilitaire `font-*` qui en dépend.
2. Ramener les encres quasi identiques (`#0b0c0d`, `#0b0c0e`, `#111213`, `#111516`,
   `#0d1113`) à deux tokens — changement visuel minime mais réel, à valider à l'œil.
3. Migrer les couleurs littérales restantes de `luxury-redesign`, `cinematic-hero`
   et `campaign-experience` vers `--ds-*`.
4. Dédoublonner, à l'intérieur de `legacy-layers.css`, les règles qui se surchargent
   entre elles (ex-`refonte` puis `premium-v2` sur les mêmes sélecteurs).

## 5. Règles

- Toute nouvelle règle consomme un `--ds-*` ; pas de nouvelle couleur, courbe ou
  rayon littéral.
- Pas de nouvelle feuille « couche » : corriger dans la feuille du composant ou dans
  `atelier.css`.
- Le rouge est réservé aux CTA, aux états sélectionnés et aux petits repères.
