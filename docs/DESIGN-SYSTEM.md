# Ahmed Red Cars — Design system

_Dernière mise à jour : 30/10/2026, branche `redesign/atelier`._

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

## 3. Ordre de la cascade (inchangé)

`tokens.css` → `globals.css` → couches historiques (`refonte`, `premium`, `premium-v2`,
`buttons`, `fleet`, …) → `campaign-experience.css` → `cinematic-hero.css` → `atelier.css`.
`atelier.css` reste la dernière couche : elle corrige, elle ne redéfinit pas de valeurs
de base.

## 4. Ce qui reste à faire (honnêtement)

Le CSS public compte ~28 600 lignes réparties en 36 feuilles. Cette étape ne les a
**pas fusionnées** : fusionner des feuilles qui se surchargent mutuellement change
l'ordre de la cascade, donc le rendu, et ne peut se faire sans revue visuelle page par
page. Plan recommandé, une PR par ligne :

1. Supprimer les définitions mortes de `globals.css` (`@theme` : Inter, Barlow
   Condensed, Tajawal — toutes surchargées par `campaign-experience.css`), après
   vérification que Tailwind ne génère plus d'utilitaire qui en dépend.
2. Ramener les trois encres (`--color-ink` 4 %, `--ds-color-ink-deep` #0b0c0e,
   `--ds-color-ink-night` #111516) à deux, avec validation visuelle des sections
   concernées.
3. Migrer feuille par feuille les valeurs littérales restantes vers `--ds-*`, en
   commençant par les couches les plus récentes (`luxury-redesign`, `cinematic-hero`,
   `campaign-experience`, qui contiennent encore des couleurs hexadécimales).
4. Fusionner ensuite les couches devenues redondantes (`premium` / `premium-v2` /
   `refonte` / `virtuo` / `white-surface-system` / `surfaces`) en vérifiant chaque
   page par comparaison de captures.

## 5. Règles

- Toute nouvelle règle consomme un `--ds-*` ; pas de nouvelle couleur, courbe ou
  rayon littéral.
- Pas de nouvelle feuille « couche » : corriger dans la feuille du composant ou dans
  `atelier.css`.
- Le rouge est réservé aux CTA, aux états sélectionnés et aux petits repères.
