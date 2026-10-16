# Notre sélection → voyage en famille

Implémentation locale du 16 octobre 2026, depuis `5d7d64d` (refonte famille plate conservée).

## Résultat

- Le fond extérieur de **Notre sélection** utilise maintenant `bg-background`, exactement comme **Voiture du mois** : `--color-background`, blanc existant `#ffffff`. Le blanc continue sous la carte puis derrière le nouveau titre, sans dégradé ni bande grise intermédiaire.
- Nouveau **h2** : « Votre voyage, notre passion. » / « Your journey, our passion. » / « رحلتكم، شغفنا. ». Clé `home.familyJourneyHeading`, dans les trois dictionnaires existants et leur type commun.
- Même conteneur que VDM : `max-w-7xl`, gouttières `px-4 sm:px-6 lg:px-8`. Même famille, taille, graisse, interlignage, interlettrage, couleur et alignement `start`, comparés par styles calculés sur les 18 configurations.
- Espacement carte → h2 **56 px**, h2 → photo **24 px** sur mobile ; **64 / 32 px** dès 768 px. Le titre est ainsi rattaché à la photo plutôt qu’à la carte précédente.
- L’ancien titre devient **h3**, sans modification de ses styles typographiques. Son nom accessible complet est fourni une seule fois par `aria-label` ; les mots animés restent `aria-hidden`. Le second nœud de texte masqué a été retiré : un seul texte visible dans le DOM, un seul titre accessible. Dans la séquence contrôlée : h2 VDM, h2 Peugeot existant, h2 introduction, h3 famille ; aucun saut de niveau ajouté.
- CTA : même `Link` Next et mêmes classes de variante que le lien sous la flotte (`fleet-section__all fleet-section__all-cta btn-secondary`), même flèche `ArrowRight`/`rtl-flip`, même libellé, même `/vehicules`, même comportement natif. Variante globale inchangée. Seuls l’espacement contextuel et le fond blanc sont locaux : le secondaire partagé est transparent sur la flotte blanche, alors que le panneau famille reste gris. Les états encre/blanc et l’anneau clavier partagés sont conservés et comparés à la référence.

## Fichiers applicatifs modifiés

| Fichier | Modification |
|---|---|
| `src/components/site/sections.tsx` | Fond extérieur `bg-background` ; documentation obsolète du bloc remplacée. Aucun changement à la carte Peugeot. |
| `src/components/site/family-journeys.tsx` | Introduction h2, ancien titre h3, retrait route/eyebrow, CTA secondaire partagé. |
| `src/components/site/family-journeys.css` | Retraits dédiés, typographie/espacements du h2, contexte blanc du CTA. |
| `src/lib/messages.ts` | Type et traductions FR/AR de `home.familyJourneyHeading`. |
| `src/lib/messages-en.ts` | Traduction EN. |

Aucun changement au header, sticky, autres sections, styles globaux, palette, actifs image ou dépendances. Les textes et styles du sous-titre, prix et offre sont comparés avant/après. Le markup complet de la carte Peugeot et de la photo famille est identique dans les 18 cas.

### Conservation du cadrage

La suppression de l’eyebrow diminuait indirectement la hauteur de la grille à 1024 px en FR/EN, donc changeait le cadrage malgré des styles image identiques. Sa hauteur de ligne desktop existante (12 px × 1,45) est redistribuée dans le padding vertical du panneau texte, sans spacer ni élément caché. Dimensions photo avant/après vérifiées aux 18 configurations : largeur identique, écart maximal de hauteur **0,015625 px** (arrondi sous-pixel des deux demi-paddings). Sources, `srcSet`, `sizes`, ratios, `cover`, point focal `54% 50%` et animations photo conservés.

### Suppressions

- Élément `.family-road`, point rouge `::after`, styles de pointillés et animation `family-draw` : exclusivement locaux, aucun usage partagé.
- Marge haute 48/64 px, pseudo-élément de transition ivoire → gris et ses hauteurs 96/120 px.
- Eyebrow famille, son petit filet, import `Eyebrow`, sélecteurs locaux et animation `family-rule`.
- Ancien span de titre accessible et sa règle de masquage, remplacés par le nom accessible du h3.
- Import `Button` et surcharges rouges de l’ancien CTA.
- **Clé `vehiclesEyebrow` conservée** : toujours utilisée par `fleet-focus-carousel.tsx`.

Le délai supplémentaire du prix a été réindexé du troisième au deuxième paragraphe après retrait de l’eyebrow, afin de préserver son ordre d’apparition. Les autres animations, le secours CSS sans observer et le fondu réduit existant restent en place.

## Vérifications

| Vérification | Résultat |
|---|---|
| `npx tsc --noEmit` | PASS après implémentation et après tentative de build |
| `node scripts/check-i18n-keys.mjs` | PASS : aucune clé manquante/incomplète EN/AR |
| `git diff --check` | PASS |
| `CI=1 npm run lint </dev/null` | **Non exécuté jusqu’à analyse** : le dépôt n’a pas de configuration ESLint ; Next ouvre son assistant, sortie 1. Aucune configuration/dépendance ajoutée hors périmètre. |
| `ALLOW_BUILD_WITHOUT_DB=true npm run build` | **Échec environnement** : téléchargement Google Fonts Anton et Barlow Condensed, `fonts.googleapis.com`, `ECONNRESET`. Build production non validé. |
| FR/EN/AR × 375, 390, 430, 768, 1024, 1440 px | **18/18 PASS**, captures avant/après ci-dessous |
| Contenu protégé et dimensions/cadrage photo | PASS sur les 18 comparaisons |
| Titres DOM/noms accessibles/niveaux, absence route et eyebrow | PASS sur les 18 configurations |
| Fond et typographie identiques à VDM, alignement logique, espacement, absence de débordement horizontal | PASS sur les 18 configurations |
| Hover, focus visible et actif comparés au CTA flotte | PASS, 3 langues × 390/1440 px |
| Navigation native par Entrée vers `/vehicules` | PASS sur ces 6 cas, textes/href identiques aux 18 baselines |
| Blanc continu, échantillonnage pixels des deux bords VDM → fin du nouveau bandeau | PASS sur ces 6 cas : RGB 255/255/255 |
| Stabilité du reveal après stabilisation des polices | **6/6 PASS** : aucun layout-shift avec source dans ces blocs, géométrie stable |
| Réservation d’espace de l’image, source retirée puis rechargée | **6/6 PASS** |
| Sans JavaScript et `prefers-reduced-motion: reduce` | PASS à 390 px, 3 langues ; transformations désactivées, fondu réduit existant 400 ms conservé |
| Secours CSS si IntersectionObserver ne révèle jamais | PASS |

Contrastes contrôlés : texte bouton encre/blanc ≈ **19,8:1** ; inverse hover/actif identique ; anneau de focus marque sur gris ≈ **8,26:1**. Nouveau titre foreground/blanc ≈ **17,9:1**. Les textes et couleurs du contenu famille n’ont pas changé. Ces contrôles ciblés ne constituent pas une certification WCAG de l’ensemble du site.

Les essais ont été menés en Chromium automatisé, `DEMO_MODE=true` (aucune écriture réelle). Les ressources externes sont bloquées ; les actifs locaux restent chargés. **Anton/Barlow Condensed ne sont pas récupérables ici : captures avec les polices de repli existantes**, Tajawal/Inter locaux disponibles. L’égalité typographique avec VDM est vérifiée dans ce même environnement. Pour les captures uniquement, les éléments fixes/sticky externes et l’indicateur Next sont masqués ; aucun masquage dans le code applicatif.

Un premier lancement des tests complémentaires a rencontré une limite Chromium serverless `--single-process` lors de la fermeture d’un contexte. Le script utilise désormais le mode multiprocessus ; la suite complète a ensuite terminé avec succès. Les essais intermédiaires n’ont pas été retenus comme résultats finaux.

## Preuves et reproduction

- `before.json`, `after.json` : mesures, styles et markup protégé des 18 configurations.
- `interactions.json` : six cas états/navigation/stabilité/pixels, trois cas sans JS/mouvement réduit et secours observer.
- `scripts/test/journey-transition.cjs` : capture et comparaison avant/après. Le mode `before` doit être utilisé sur la version initiale ; ne pas écraser les baselines depuis la version finale.
- `scripts/test/journey-interactions.cjs` : états, contrastes, pixels blancs, stabilité et fallbacks.

Outils QA installés **hors dépôt**, sans modification de `package.json`/lockfile :

```sh
npm ci
npm install --prefix /tmp/journey-tools playwright @sparticuz/chromium pngjs
DEMO_MODE=true npm run dev -- --hostname 0.0.0.0
# Dans un autre terminal, depuis la racine du dépôt :
NODE_PATH=/tmp/journey-tools/node_modules node scripts/test/journey-transition.cjs after
NODE_PATH=/tmp/journey-tools/node_modules node scripts/test/journey-interactions.cjs
```

### Captures avant / après

| Langue | 375 | 390 | 430 | 768 | 1024 | 1440 |
|---|---|---|---|---|---|---|
| FR avant | [375](before/fr-375.png) | [390](before/fr-390.png) | [430](before/fr-430.png) | [768](before/fr-768.png) | [1024](before/fr-1024.png) | [1440](before/fr-1440.png) |
| FR après | [375](after/fr-375.png) | [390](after/fr-390.png) | [430](after/fr-430.png) | [768](after/fr-768.png) | [1024](after/fr-1024.png) | [1440](after/fr-1440.png) |
| EN avant | [375](before/en-375.png) | [390](before/en-390.png) | [430](before/en-430.png) | [768](before/en-768.png) | [1024](before/en-1024.png) | [1440](before/en-1440.png) |
| EN après | [375](after/en-375.png) | [390](after/en-390.png) | [430](after/en-430.png) | [768](after/en-768.png) | [1024](after/en-1024.png) | [1440](after/en-1440.png) |
| AR avant | [375](before/ar-375.png) | [390](before/ar-390.png) | [430](before/ar-430.png) | [768](before/ar-768.png) | [1024](before/ar-1024.png) | [1440](before/ar-1440.png) |
| AR après | [375](after/ar-375.png) | [390](after/ar-390.png) | [430](after/ar-430.png) | [768](after/ar-768.png) | [1024](after/ar-1024.png) | [1440](after/ar-1440.png) |

## Points à valider manuellement

1. **Le fond gris-beige propre au visuel Peugeot reste distinct du blanc extérieur.** Il est visible sur les captures ; carte/image/badge/légende/lien non modifiés, conformément à la consigne.
2. Relecture arabe par un locuteur : texte fourni repris exactement, registre pluriel respectueux conservé, RTL contrôlé techniquement.
3. Contrôle sur navigateur de production avec Anton/Barlow réellement chargées, notamment à 1024 px ; relancer le build dans un environnement autorisant Google Fonts et disposant de la base attendue.
4. Lecture réelle VoiceOver/NVDA, Safari/iOS et Android physique, réseau mobile/4G, zoom et changement de langue via le menu : non certifiés par ces tests Chromium directs sur trois routes.
5. Les tests CLS sont **isolés après chargement des polices** ; ils ne garantissent pas le CLS global/terrain du site ni son comportement au chargement initial sur réseau lent.
6. Lint à relancer après configuration ESLint du projet dans une intervention dédiée.

Les preuves historiques `docs/family-flat` sont conservées sans modification ; elles documentent l’étape précédente, pas les critères de cette nouvelle intervention.
