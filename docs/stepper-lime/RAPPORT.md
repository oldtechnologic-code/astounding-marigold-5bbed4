# Indicateur d'étapes de la réservation → cercles noirs `#0a0a0a` & icônes lime `#D4FF00`

Périmètre : **uniquement les couleurs** des trois pastilles « Lieux / Dates / Vos infos »
(`src/components/ui/stepper.tsx`, posé dans le bandeau sticky de `booking-form.tsx`). Le
`ProcessStepper` de la page d'accueil (`process-stepper.css`) et le `PromoStepper` de la
bannière promo ne sont pas concernés et n'ont pas été touchés.

## Résultat

- **Jeton unique** : `--accent-lime: #D4FF00` dans `:root` (`globals.css`), avec son alias de
  thème `--color-accent-lime` dans `@theme`. Le lime est réservé au numéro de l'étape active,
  à son anneau (`--accent-lime-ring: rgba(212, 255, 0, 0.3)`) et à la coche des étapes
  terminées.
- **Étape active** : cercle plein noir (`--step-fill: var(--color-ink)` = `#0a0a0a`), numéro
  en `--accent-lime` en gras (700), sans contour externe (`border-color: transparent`), anneau
  léger `box-shadow: 0 0 0 4px rgba(212, 255, 0, 0.3)`, échelle de repos **1,08**
  (`--step-scale-active`).
- **Étape terminée** : cercle plein noir (`--step-fill`), coche en `--accent-lime` (l'icône
  `Check` hérite de `color`), sans contour externe.
- **Étape à venir** : cercle transparent, bordure 1 px grise `rgba(0,0,0,0.2)`
  (`--step-idle-edge`), numéro gris `--text-muted-on-light` (`#646462`).
- **Traits** : 1 px. Segment parcouru = noir (`--step-done-line: var(--color-ink)`), le trait
  vert olive `--accent-lime-line` ayant été supprimé. Segment à venir = `--color-border-strong`
  (`#cbd5e1`). Segments extérieurs invisibles.
- **Libellés** : étape active en noir (`--step-active-label: var(--color-ink)`) et gras (700) ;
  autres libellés en gris (`--step-idle-text`).
- **Inversion sur fond sombre** : sous `:where(.dark, [data-theme="dark"], .band-dark, .band-pro, .panel-night)`,
  les variables des cercles à venir (`--step-idle-edge`, `--step-idle-text`), des traits
  (`--step-done-line`, `--step-idle-line`) et du libellé actif (`--step-active-label`)
  s'inversent automatiquement pour conserver le contraste.
- **Transitions & mouvement réduit** : 250 ms (`--ease-soft`) sur la couleur, la bordure,
  l'anneau et l'échelle ; coupées sous `prefers-reduced-motion: reduce`.

## Avant → après (inversion cercles lime → cercles noirs)

| Élément | Avant (cercles lime) | Après (cercles noirs + icônes lime) |
|---|---|---|
| Pastille active | fond `--accent-lime` `#D4FF00`, numéro `#0a0a0a` gras, contour 1 px `rgba(0,0,0,0.85)`, anneau `rgba(212,255,0,0.25)`, échelle `1.08` | fond noir `--step-fill` (`#0a0a0a`), numéro `--accent-lime` (`#D4FF00`) **gras**, sans contour (`transparent`), anneau `0 0 0 4px rgba(212,255,0,0.3)`, échelle **`1.08`** |
| Pastille terminée | fond `--accent-lime`, contour 1 px `rgba(0,0,0,0.85)`, coche `#0a0a0a` | fond noir `--step-fill` (`#0a0a0a`), sans contour (`transparent`), coche `--accent-lime` (`#D4FF00`) |
| Pastille à venir | fond transparent, bordure 1 px `rgba(0,0,0,0.2)`, numéro gris `#646462` | fond transparent, bordure 1 px `rgba(0,0,0,0.2)`, numéro gris `#646462` (inversés sur fond sombre) |
| Trait parcouru | vert olive `--accent-lime-line` (`#738905`) | noir `--step-done-line` (`#0a0a0a`, inversé en clair sur fond sombre) |
| Trait à venir | gris clair `--color-border-strong` (`#cbd5e1`) | gris clair `--color-border-strong` (`#cbd5e1`, inversé en filet clair sur fond sombre) |
| Libellé actif | noir `#0A0A0A`, gras (700) | noir `#0A0A0A`, gras (700) (inversé en clair sur fond sombre) |
| Autres libellés | gris `#646462` | gris `#646462` (`#969696` sur fond sombre) |
| Contour noir externe | `--accent-lime-edge: rgba(0, 0, 0, 0.85)` | **supprimé** |
