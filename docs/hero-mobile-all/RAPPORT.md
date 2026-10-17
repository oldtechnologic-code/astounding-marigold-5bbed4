# Hero mobile — trois slides, un seul système

17 octobre 2026. Modifications limitées à la présentation mobile du carousel et à la visibilité de sa barre d’actions. Aucune dépendance ajoutée au projet.

## Réalisation

- `hero-mobile-carousel.tsx` contient un unique `HeroSlideLayout` utilisé par les trois slides : photo existante, voile supérieur, gradient inférieur, chip sur une ligne, titre blanc/rouge, emplacement de détail, CTA rouge plein large de 56 px, secondaire souligné de 44 px minimum, même ligne de réassurance.
- Les textes famille viennent de `home.familyFleetTitle`, `vehiclesSubtitle`, `offerTitle` et `offerTerms`, les clés de la section famille existante. Seules la ponctuation du chip et la casse de « offre » sont adaptées. Aucun changement à cette section elle-même.
- Le troisième slide français affiche « Du nouveau dans la flotte. / Bientôt disponible. ». Son CTA conserve exactement le numéro et le message WhatsApp préexistants.
- Une pagination mobile persistante : trois barres, remplissage de la barre active, barres précédentes pleines et compteur `n / 3`. Les points verticaux restent réservés au desktop.
- Navigation tactile native `overflow-x: auto` et `scroll-snap-type: x mandatory`, synchronisée avec l’index. Rotation à 6 secondes, pause au toucher/défilement et au focus ; aucun autoplay en mouvement réduit ou onglet masqué. Les images, leurs sources responsives et la priorité eager/high du premier visuel sont conservées. Le premier `<picture>` évite également de charger un portrait supplémentaire sur desktop.
- La barre Appeler / WhatsApp / Réserver observe le hero entier avec `IntersectionObserver` : masquée au-dessus de 50 % de visibilité, réaffichée en dessous, quel que soit le slide.
- Libellés de carousel et de slide, slides inactifs `inert`, focus visible, contrôles d’au moins 44 px. FR / EN / AR et scroll-snap RTL vérifiés.

## Header : diagnostic réel, sans hausse arbitraire du z-index

Le masquage signalé n’est **pas reproduit** dans le checkout : avant modification, `elementFromPoint` / `elementsFromPoint` trouvent déjà le logo et le header au premier plan, avec opacité 1, z-index 50 et aucun ancêtre transformé. La capture `header-before.png` le documente. Le header est en revanche transparent en état `data-bar="clear"` ; le nouveau voile supérieur améliore son contraste sur chacune des photos. Aucun faux correctif d’empilement ni modification du logo ou du menu n’a été ajouté. Le test final vérifie que l’élément au premier plan au centre du header appartient effectivement au header sur les trois slides et aux trois tailles.

## Vérifications exécutées

Script : `scripts/test/hero-mobile-all.cjs` ; ses outils Playwright/Chromium/pngjs sont installés uniquement dans `/tmp/hero-all-tools`, pas dans les dépendances du projet.

| Contrôle | Résultat |
|---|---|
| 360 × 640 | PASS, viewport utile 360 × 552 |
| 390 × 844 | PASS, viewport utile 390 × 756 |
| 430 × 932 | PASS, viewport utile 430 × 844 |
| Trois slides, CTA alignés, absence de débordement horizontal et de chevauchement chip/texte | PASS |
| Header au premier plan sur les 9 combinaisons | PASS |
| Barre fixe : masquée à 51 %, visible à 49 %, masquée au retour en haut | PASS |
| Swipe tactile réel via événements Chrome DevTools | PASS |
| Autoplay 6 s, pause tactile prolongée, mouvement réduit | PASS |
| Liens réservation, flotte, notification WhatsApp | PASS |
| FR / EN / AR, alignement RTL | PASS |
| Contraste sur les fonds réellement composités | PASS, 84 rectangles, minimum 5,12:1 |
| Desktop 1440 × 1000 : géométrie hero | Identique |
| Desktop : comparaison pixels hors header animé | 0 différence sur 912 960 pixels |
| `npx tsc --noEmit` | PASS |
| `git diff --check` | PASS |
| `CI=1 npm run lint` | Bloqué : configuration ESLint interactive inexistante dans le dépôt |
| `ALLOW_BUILD_WITHOUT_DB=true npm run build` | Échec réseau de `next/font` : Anton et Barlow Condensed sur Google Fonts (`ECONNRESET`) |

### Limites explicites

- Chrome headless n’affiche pas sa vraie barre d’adresse native. Les tests réservent **88 px** pour les barres navigateur/système et utilisent les dimensions d’écran demandées avec contexte mobile tactile. Ce n’est pas une validation sur téléphone physique avec barre Chrome réellement affichée.
- `svh` et une hauteur minimale commune de 600 px évitent de compresser les contrôles sur les écrans courts. À 360 × 640 avec les 88 px réservés, la fin de la réassurance nécessite un léger défilement ; le CTA principal et le secondaire restent accessibles. La marge inférieure protège le contenu de la carte réservation qui remonte de 48 px sur le hero.
- Les captures locales utilisent les polices de repli, puisque Google Fonts n’est pas accessible ici. La police déclarée reste le token d’affichage existant.
- Le build et le lint ne sont pas annoncés comme réussis. Leurs sorties sont disponibles dans `build.log` et `lint.log`.

## Preuves

- Neuf captures `*chrome-reserved-slide*.png`.
- `viewports.json`, `contrast.json`, `interactions.json`, `desktop.json`.
- `desktop-before.png` / `desktop-after.png` et `header-before.png`.

Aucun asset source, logo CA0215, branding intégré aux photos ou section hors hero n’a été modifié.
