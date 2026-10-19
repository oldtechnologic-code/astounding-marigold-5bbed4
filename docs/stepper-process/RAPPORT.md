# « Réservez en 3 étapes » → stepper horizontal interactif

Implémentation locale du 19 octobre 2026, depuis `c9ecede` (`site-public`).

## Résultat

- La timeline verticale (filet de fuite, points dorés `bg-gold`, libellés `01 / 02 / 03`) est
  remplacée par le **stepper horizontal** de la référence HorizonX, **inversé sur fond blanc** :
  éléments d'encre au lieu d'éléments blancs sur carte noire. Le fond de la section reste
  `bg-background` (#ffffff) — aucune carte noire, aucun changement de fond.
- **Rail** : trois cercles de 32 px reliés par deux filets de 2 px (`flex: 1 1 auto`) qui
  prennent toute la largeur du conteneur (`max-w-6xl`). Le numéro d'étape vit DANS le cercle.
- **États des cercles** (`data-status`) : à venir = fond `#ECECEC`, numéro `#8A8A8A` 13 px
  semi-bold ; en cours = fond encre (`--color-ink`), point blanc de 8 px, `scale(1.1)` ;
  terminé = fond `#2B2B2B`, coche blanche (pop 300 ms). Filet à venir `#D9D9D9`, filet parcouru
  encre.
- **Copie** : titre (Barlow Condensed 600, `--text-strong`) + description (Inter, 13,5 px mobile /
  16 px ≥ 640 px, `--color-foreground-soft`), alignés sur le début de la ligne sous le premier
  cercle, mesure bornée (52ch, 46ch en arabe) pour rester sur 2 à 3 lignes.
- **Navigation** : « Précédent » (texte seul, sans fond ni filet, même boîte que la pilule) non
  rendu à l'étape 1 ; « Continuer » = `.btn-primary` existant (le bouton « Réserver » du site :
  même hauteur 48 px, même rayon pilule, même graisse, même anneau de focus). Sur la dernière
  étape il devient « Terminer » et ramène à l'étape 1.
- **Le geste** : 450 ms, `--ease-soft` (`cubic-bezier(0.22, 1, 0.36, 1)`, déjà la courbe du site) —
  le filet se remplit (`scaleX 0→1`, origine au début de la ligne), la puce sortante coche, la
  suivante s'allume (couleur + échelle, 300 ms), l'ancien texte sort (24 px + flou 4 px) pendant
  que le nouveau entre depuis l'autre côté : **fondu croisé**, les deux panneaux se chevauchent
  dans la même case de grille. « Précédent » rejoue le même geste à l'envers (le filet se vide,
  l'ancien texte sort à droite, le nouveau arrive de gauche) ; « Terminer » vide les deux filets
  et réinitialise les cercles.
- **Aucun saut de mise en page** : la hauteur de la zone de texte est tenue par un gabarit
  invisible (`.stepflow__sizer`, les trois panneaux empilés, `visibility: hidden`) — la hauteur est
  donc celle du texte le plus long, dans les trois langues, sans nombre magique en CSS.
- **`prefers-reduced-motion`** : plus de translation ni de flou — un simple fondu (200 ms), filets
  et cercles changent d'état sans transition perceptible, coche sans pop.
- **RTL** : propriétés logiques partout (`inline-size`, `margin-inline-start`, `inset-inline`),
  origine des filets et course du texte retournées par `[dir="rtl"]`, boutons inversés
  automatiquement (flex + `margin-inline-start: auto`). Tajawal via la bascule globale
  `--font-heading` / `--font-sans`, interligne relevé.
- **Accessibilité** : `<ol role="list">` avec une `<li>` par étape (nom accessible
  « Étape n : titre »), `aria-current="step"` sur l'étape active, zone de texte en
  `aria-live="polite"` + `aria-atomic="true"` avec compteur « Étape n sur 3 » en `sr-only`,
  panneau sortant retiré de l'arbre accessible, focus visible (anneau bordeaux du site) sur les
  deux boutons, cible tactile 48 px.
- Aucun scroll au clic, aucun re-render hors du bloc, **aucune dépendance ajoutée** (état React +
  CSS), aucune donnée ni appel réseau.

## Fichiers applicatifs modifiés

| Fichier | Modification |
|---|---|
| `src/components/site/process-stepper.tsx` | **Nouveau.** Composant client du stepper : rail, copie, navigation, état (`index`, sens du geste, panneau sortant). |
| `src/components/site/process-stepper.css` | **Nouveau.** Styles préfixés `stepflow` : géométrie, états des cercles et des filets, fondu croisé, RTL, mouvement réduit. |
| `src/components/site/sections.tsx` | `ProcessSection` : timeline supprimée, stepper posé sous le chapeau (titre et sous-titre de section inchangés). Import `bookingProcess` retiré (il ne servait que les libellés `01/02/03`). |
| `src/lib/messages.ts` | Type `process.stepper` + traductions FR et AR (`previous` / `next` / `finish`, `listLabel`, `stepLabel`, `live`). |
| `src/lib/messages-en.ts` | Traductions EN des mêmes clés. |
| `src/app/refonte.css` | Suppression du bloc `.process-step*` / `.process-steps` (55 lignes) : il n'habillait que la timeline remplacée, aucun autre balisage ne l'utilise. |

Titre, sous-titre et contenu des trois étapes conservés à l'identique (`t.process.title`,
`t.process.desc`, `t.process.steps`). Header, barre fixe « Appeler / WhatsApp / Réserver », page
Services (qui a son propre balisage) et toutes les autres sections inchangés.

## Vérifications

- `npx tsc --noEmit` : 0 erreur.
- `node scripts/check-i18n-keys.mjs` : `fr → en` et `fr → ar`, 0 clé manquante.
- `next dev` : `/`, `/ar` et `/en` en 200, sans erreur ni avertissement d'hydratation ; balisage
  SSR contrôlé dans les trois langues (`dir="rtl"` en arabe, `aria-current="step"` sur l'étape 1,
  « Continuer » / « متابعة » / « Continue », « Précédent » absent à l'étape 1) et CSS
  `stepflow` présent dans la feuille servie (`page.css`).
- Largeurs cibles : le rail tient à 360 / 390 / 430 px (3 × 32 px + 2 × 12 px de départ de filet
  = 120 px fixes, les deux filets se partagent le reste) comme en desktop plein conteneur ; la
  rangée de boutons tient à 360 px (« Précédent » ≈ 100 px + « Continuer » ≈ 128 px + 12 px
  d'écart < 328 px disponibles).
- Les captures avant/après ne sont pas jointes : aucun navigateur n'est disponible dans cet
  environnement (les scripts `*.cjs` du dépôt exigent un binaire Chromium). Le rendu reste à
  valider visuellement dans l'aperçu live.
