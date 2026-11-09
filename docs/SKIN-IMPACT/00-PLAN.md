# Refonte « peau » — Ahmed Red Cars × histrips.com

> Objectif : **même apparence** que la référence (mise en page, échelles, composants,
> interactions), **même code métier**, **même marque** (rouge, encre, logo, nom).
> Aucune ligne de logique (hooks, handlers, API, validations, state, types, i18n, SEO)
> n'est touchée.

---

## 1. Ce qui a été audité

| Livrable | Fichier |
| --- | --- |
| Phase 1 — audit de mon site | [`01-AUDIT-SITE.md`](./01-AUDIT-SITE.md) |
| Phase 2 — audit de la référence (design tokens) | [`02-AUDIT-REFERENCE.md`](./02-AUDIT-REFERENCE.md) |
| Phase 3 — mapping section → section | [`03-MAPPING.md`](./03-MAPPING.md) |
| Phase 5 — vérification | [`04-VERIFICATION.md`](./04-VERIFICATION.md) |

---

## 2. Stratégie technique : une surcouche de présentation

Le site porte déjà **une** couche de jetons (`src/app/globals.css`, canaux HSL +
intentions) et **sept** feuilles d'habillage historiques chargées en cascade
(`refonte`, `premium`, `premium-v2`, `virtuo`, `surfaces`, `home-layout`…).
Réécrire ces 20 000 lignes serait un chantier à haut risque de régression.

La refonte est donc livrée comme une **peau** : trois feuilles nouvelles, chargées
**en dernier** dans `src/app/[lang]/layout.tsx`, qui

1. **remappent les jetons** (échelle typographique, rayons, ombres, rythme vertical,
   gouttières, hauteur d'en-tête) — un seul endroit, aucune valeur littérale de couleur ;
2. **recomposent les composants partagés** (boutons, pastilles, cartes, champs,
   en-tête, pied de page, en-têtes de section) ;
3. **recomposent les blocs** (hero, flotte, aéroport, chauffeur, process, atouts, avis,
   FAQ, contact, pages secondaires, tunnel de réservation).

```
src/app/impact-skin/
  tokens.css        ← jetons : type, espacement, rayons, ombres, conteneur, mouvement
  components.css    ← header, footer, boutons, cartes, badges, formulaires, en-têtes
  sections.css      ← blocs de l'accueil + pages secondaires + tunnel
```

Aucun markup n'est supprimé. Les rares retouches JSX sont **cosmétiques**
(un `<span>` d'icône, un attribut `data-block`, une classe) et sont listées dans
le message de commit correspondant.

### Correspondance des couleurs

La palette de la référence **n'est pas reprise**. Chaque rôle de couleur de la
référence est transposé dans la palette existante :

| Rôle dans la référence | Équivalent Ahmed Red Cars |
| --- | --- |
| `--button-background-primary` (encre) | `--brand-fill` (rouge de marque, valeur inchangée) |
| `--button-background-secondary` (encre) | `--neutral-4` (encre) |
| fond `--background-primary` (blanc) | `--neutral-100` / `--surface-warm` |
| surface carte (blanc) | `--neutral-100` |
| filet `rgb(var(--text-color)/.12)` | `hsl(var(--neutral-4) / .1)` |
| texte secondaire | `--text-muted-on-light` / `--text-muted-on-dark` |
| accent / badge / soulignement | `--brand-fill` + `--brand-text-on-dark` |

Le **rouge de marque n'est pas modifié** : `--brand-fill-ch` reste
`357.29 69.96% 49.61%`.

---

## 3. Ordre des étapes (un commit par étape)

| # | Commit | Contenu |
| --- | --- | --- |
| 1 | `docs(skin)` | ces documents (audit, tokens de référence, mapping, plan) |
| 2 | `feat(skin): fonts` | polices auto-hébergées (`@fontsource`) : Inter + Manrope + Tajawal, suppression de la dépendance réseau `next/font` |
| 3 | `feat(skin): tokens` | `impact-skin/tokens.css` : échelle typo, rythme, rayons, ombres, conteneur |
| 4 | `feat(skin): primitives` | boutons, pastilles, cartes, champs, en-têtes de section |
| 5 | `feat(skin): header + footer` | en-tête (sticky, hauteur, nav, CTA) et pied de page |
| 6 | `feat(skin): hero` | hero + barre de réservation + pastilles |
| 7 | `feat(skin): accueil` | sections de l'accueil (flotte, aéroport, chauffeur, process, atouts, avis, FAQ, contact) |
| 8 | `feat(skin): pages` | flotte, détail véhicule, réservation/confirmation, contact, services, à-propos, FAQ, aéroport |
| 9 | `feat(skin): rtl + a11y` | miroir RTL, focus, cibles tactiles, `prefers-reduced-motion` |
| 10 | `docs(skin): bilan` | écarts restants + points à valider |

---

## 4. Ce qui ne doit pas changer (checklist de non-régression)

Reprise de [`01-AUDIT-SITE.md`](./01-AUDIT-SITE.md) §4 : routes, `BookingSearchProvider`,
`use-live-vehicles`, calcul de prix (`lib/booking-pricing.ts`), disponibilités
(`/api/public/availability`), création de réservation (`/api/public/reservations`),
signature, i18n (`messages.ts` / `messages-en.ts`), SEO/metadata, analytics,
liens WhatsApp, accessibilité.

**Règle d'or :** aucun fichier `src/lib/**`, `src/app/api/**`, `src/data/**`,
`src/app/sitemap.ts`, `src/middleware.ts` n'est modifié par cette refonte.
