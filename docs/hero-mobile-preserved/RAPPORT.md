# Hero mobile — dimensions et slide 3 préservés

Mission du 17 octobre 2026, commencée à 03:47:47 UTC. Aucune dépendance ajoutée.

## Périmètre

- `RentalHeroContent` est l’unique variante des slides 1 et 2 : titre existant, mêmes police/taille/casse/position, interlettrage zéro, seconde phrase rouge via le token photo `--color-brand-night`. L’interligne existant de 0,98 est conservé (≈ 1) afin de ne pas changer la hauteur du titre.
- Le sous-titre visible est remplacé par un bloc strictement de 43,5 px : localisation + pin sur 18 px, prix / séparateur / check / absence de carte sur 25,5 px. Le texte d’origine reste visuellement masqué, accessible et présent dans le DOM.
- Réserver garde ses classes, dimensions, couleur, icône et ancre. Le bouton WhatsApp carré de 52 px utilise l’icône blanche existante, le fond blanc à 12 %, une bordure fine et le lien/message existant. Voir la flotte conserve son lien et son apparence ; les espaces entre les trois contrôles passent à 18 px pour tenir à 360 px sans réduire Réserver.
- Le slide famille reçoit seulement des dégradés de contraste : haut 220 px, bas localisé autour des informations/actions, et un voile dégradé ajusté au titre. Ce dernier est nécessaire lorsque la police de repli occupe 3–4 lignes : aucun assombrissement uniforme de toute la photo et aucun changement de source/cadrage.
- `HeroProgress` est monté une seule fois au niveau du carousel. Nombre dynamique de barres 3 px/rayon 2 px, compteur zéro-rempli 12 px semi-gras, marges 20 px, position absolue dans l’espace existant. Il lit `index`, `running`, `reduced` et la constante de durée du hook existant. Le timer reste un intervalle de **5000 ms**, avec les mêmes pauses et commandes ; aucun changement de swipe/navigation.
- Les points sont retirés sur les trois slides **mobiles**. Les contrôles desktop restent inchangés, conformément à la contrainte desktop.
- Le JSX, les textes (« Coming soon » inclus), le chip, la photo, les liens, boutons et styles du slide 3 ne sont pas modifiés.
- Aucun changement au header, à la barre fixe, au widget ou aux assets.

## Réutilisation de l’historique

Le checkout est superficiel. La branche historique `arena/f42e8b7d-astounding-marigold-5bbed4` a été récupérée via `git fetch`, sans changer de branche de travail. Les objets `hero.mobileFirst` FR/EN/AR en proviennent textuellement. MapPin, Check et WhatsAppGlyph sont les composants d’icônes existants. Le lien location utilise toujours le numéro existant et `t.common.whatsappMsg` ; le lien spécifique de notification du slide 3 n’a pas été touché.

## Étape 0 : références réellement prises avant modification

Lecture de `hero-slider.tsx`, du hook interne `useHeroSlideshow`, ainsi que de l’ancien `hero-slides.tsx` (non utilisé par ce hero). Première série de mesures/captures avant modification dans `before.json` et `before-390x844-slide*.png`.

### Mesures avant → après, pixels CSS

| Écran | Hauteur hero | Haut du widget | Haut du titre slides 1/2 | Taille du titre |
|---|---:|---:|---:|---:|
| 360 × 640 | 448,00 → 448,00 | 433,88 → 433,88 | 141,88 → 141,88 | 36,00 → 36,00 |
| 390 × 844 | 590,80 → 590,80 | 576,67 → 576,67 | 141,88 → 141,88 | 36,24 → 36,24 |
| 430 × 932 | 652,39 → 652,39 | 638,27 → 638,27 | 141,88 → 141,88 | 38,48 → 38,48 |

À 390 × 844 : hauteur du titre slides 1/2 **106,50 → 106,50 px** ; haut du titre slide 3 **169,88 → 169,88 px**, hauteur **35,50 → 35,50 px**. Sous-titre visible **43,50 → 43,50 px** ; Réserver **137,92 × 52,00 px**, position verticale **504,67 px**, inchangés.

Tous les écarts de géométrie contrôlés sont **0 px**, donc dans la tolérance ±2 px. Les retours du titre avec les polices de repli sont les mêmes qu’avant ; chaque nouvelle ligne d’information et la rangée de boutons tiennent sur une ligne à 360 px. Pas de défilement horizontal parasite.

## Comparaisons visuelles

La première comparaison GPU montrait du bruit de rasterisation de quelques niveaux RVB. Pour une comparaison stricte reproductible, le composant original a été temporairement rechargé depuis `HEAD`, puis le composant modifié restauré, et les deux capturés en rendu logiciel identique, polices prêtes et animations décoratives neutralisées. Les références initiales n’ont pas été remplacées.

- `software-before-*` / `software-after-*` : chaque slide aux trois tailles mobiles + desktop 1440 × 1000.
- **Slide 3 mobile : zéro pixel différent hors des zones pagination/anciens points, sur la capture entière**, aux trois tailles. Le masque de pagination inclut l’ombre légère du compteur.
- **Desktop : zéro pixel différent dans la zone visible du hero**, sur les trois slides. Le header global et le widget qui chevauche le bas ne font pas partie de ce test pixel du hero ; leur géométrie n’a pas changé, et leurs fichiers n’ont pas été modifiés.
- Aucun déplacement nécessaire pour insérer les barres. Leur zone visuelle est entre le header et le titre/chip ; elles n’occupent pas le flux.

## Contraste slide 2

Contrôle sur pixels de fond réellement composités, après masquage des glyphes. Les zones décoratives (séparateur, bordure arrondie et soulignement) et les marges typographiques vides des boîtes de titre sont exclues des échantillons.

- Titre blanc : minimum **14,30:1**.
- Titre rouge : minimum **3,42:1** (seuil 3:1).
- Localisation/prix : minimum **11,02:1**.
- Compteur : minimum **5,98:1**.
- Lien flotte : minimum **12,40:1** sur le fond échantillonné.

Détails : `contrast.json`.

## Commandes / résultats

- `npx tsc --noEmit` : **PASS** après les dernières modifications.
- `git diff --check` : **PASS**.
- `CI=1 npm run lint </dev/null` : **non validé** ; le dépôt demande la configuration ESLint interactive, sortie 1 (`lint.log`).
- `ALLOW_BUILD_WITHOUT_DB=true npm run build` : **échec réseau externe**, `next/font` ne peut télécharger Anton et Barlow Condensed depuis Google Fonts (`build.log`). Aucun remplacement de police ou ajout de dépendance pour contourner ce problème.
- `scripts/test/hero-mobile-preserved.cjs` : captures/mesures.
- `scripts/test/hero-mobile-preserved-checks.cjs` : géométrie, pixels, lignes compactes, liens et contraste — **PASS**.
- `scripts/test/hero-mobile-progress.cjs` : remplissage réel, autoplay existant 5 s, pause au focus, barre pleine en mouvement réduit et maintien du texte Coming soon — **PASS**.

Les outils QA sont externes dans `/tmp/hero-tools` ; aucun changement de package.json ou du lockfile. Les captures locales utilisent les polices de repli à cause du blocage Google Fonts. Aperçu en mode démo, bannière incluse dans les coordonnées verticales ci-dessus.
