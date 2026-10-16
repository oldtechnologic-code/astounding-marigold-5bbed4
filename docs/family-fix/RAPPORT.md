# Correctif famille : photo intégrée et contenu restauré

## Restauration, sans réinterprétation commerciale

L'historique était initialement shallow ; après récupération, `git log -S"Voir toute la flotte" --oneline` et la recherche du sous-titre identifient **`96b60ba`**, qui avait supprimé le bloc. Source restaurée : **`96b60ba^:src/components/site/sections.tsx`**, styles correspondants dans `premium-v2.css`.

Reprise du markup et des classes du contenu : `Eyebrow tone="dark"`, sous-titre, ligne prix, lien blanc `/vehicules`, offre avec `GoldPercent`. Les déclarations titre/prix/bouton/offre sont recopiées de cette version, sans nouveau design. Les anciennes valeurs FR/EN/AR de `home.vehiclesSubtitle` sont rétablies. Prix 300 transmis depuis la constante existante ; aucun tarif ou calcul ajouté. La nouvelle clé **`home.familyFleetTitle`** porte le titre demandé ; les anciennes clés de titre et `familyJourneySubtitle` restent présentes, inutilisées ici.

Exceptions nécessaires à la reprise littérale : retrait des deux anciens wrappers `Reveal` pour n'avoir qu'un observer ; ajout de wrappers neutres pour le mouvement et de spans par mots au H2. Nom accessible complet, mots animés `aria-hidden` ; aucune découpe de lettres arabes.

## Composition et animation corrigées

- Fond **`#efefef`**, valeur lue dans `.showroom` (`src/app/showroom.css:13`), y compris derrière la route. Raccord haut ivoire→gris sur 64 px. Route, point rouge, tailles et positions conservés.
- Carte à hauteur du contenu, sans ratio ni vide réservé sous la photo. Rayon 28, encre, bord ivoire 8 %, ombre demandée, gutters existants conservés.
- Image WebP d'origine inchangée, lazy/async/srcset/sizes conservés. Couche absolue haute `clamp(300px,85vw,460px)` ; contenu à `.78 × hauteur image`. Scrim transparent jusqu'à 60 %, arrêts progressifs, encre **100 % au bord inférieur de l'image**, pas au bord de la carte. Desktop : image pleine carte, minimum 640 px, copie max 520 px en bas au début de ligne ; voile latéral inversé en RTL, photo jamais miroirée.
- Ancienne cause du rendu « bannière » : boîte paysage d'environ 180–200 px sur mobile, mais scrim dimensionné sur toute la carte ; son début transparent se trouvait après la fin de la photo. Le texte était positionné au bas d'une carte à ratio fixe, séparé de l'image.
- Ancienne animation : l'observer surveillait la petite route à .3 plutôt que la carte ; un saut de scroll pouvait la manquer. Le secours à 2,2 s pouvait alors afficher le contenu hors écran sans entrée visible. Le mode réduit sortait de l'observer et supprimait toute animation.
- Nouvel observer **sur la carte**, seuil **.1**, rootMargin **`0px 0px -10% 0px`**, une seule fois. Séquence complète FR ≤ **1,68 s**, image 1,4 s, détails espacés de 80 ms. Secours CSS 2,2 s ; pré-état caché uniquement sous `scripting: enabled`. Parallaxe progressive dans son wrapper séparé ; overscan ancré en bas pour garder les visages plus hauts.
- Mouvement réduit : transforms/parallaxe neutralisés, **fondu d'opacité 400 ms testé**. `globals.css` possède une règle universelle `animation-duration: .001ms !important` sous reduced-motion, ainsi que des `animation:none` pour certains composants ; remplacement strictement local de la durée sur cette carte. Aucune règle globale modifiée.

## Vérifications

`after/` : cartes FR/AR aux **360×800, 390×844, 430×932, 768×1024, 1440×900**. À 390 : frames viewport entrée/1,8 s et carte sans JavaScript. Captures de carte isolées : éléments fixes masqués **dans le test uniquement**, pour ne pas cacher l'offre ou fausser le contraste ; frames viewport gardent le chrome réel.

**PASS** : contenu restauré, lien, fond exactement identique au Showroom, aucun scroll horizontal, H2 ≤3 lignes, rapport padding/image .78 sur mobile/tablette, sécurité observer bloqué, texte sans JS, mode réduit 400 ms sans mouvement. Frames différentes : **306 867 pixels FR**, **306 452 AR** sur 329 160.

### Contraste

Échantillonnage des rectangles de **chaque ligne réelle de texte** via Range, texte/ombres/transitions masqués temporairement ; mesure WCAG sRGB sur les pixels photo+scrim, bouton compris. Les rectangles couvrent davantage que les seuls glyphes : mesure conservatrice. Minima finaux sur les dix formats : **7,83:1** au total, **8,00:1 en FR 390**, **8,18:1 en AR 390**. Tous >4,5:1. Données par ligne : `checks.json`.

### Peugeot et stabilité

Markup, styles, image et observer Peugeot inchangés ; seul l'appel à la section famille reçoit la constante prix déjà existante. Comparaison contrôlée ancienne/nouvelle CSS famille dans le même document, animations figées uniquement dans le test : **4 paires strictement identiques** ; autres paires : **123–209 pixels de coins anticrénelés, delta maximal 1/255 RGB**, zéro différence à tolérance 1. Ce n'est donc **pas un zéro pixel brut sur les dix paires** ; le bruit de rasterisation est documenté dans `peugeot-pixel-diff.json`, pas présenté comme une modification du produit.

Test de mouvement après stabilisation de la page/polices, FR/AR à 390 : **aucun layout-shift**, géométrie identique avant/après (`motion-cls.json`). Hauteur réservée par le contenu en flux normal, image absolue avec dimensions ; aucun JS de scroll. Pas de garantie de CLS terrain du site entier.

- TypeScript, clés FR/EN/AR, `git diff --check` : **PASS**.
- Lint : assistant Next, **ESLint non configuré** ; pas de validation prétendue.
- `ALLOW_BUILD_WITHOUT_DB=true npm run build` : **bloqué** par le téléchargement Google Fonts Anton/Barlow Condensed, `ECONNRESET` vers un hôte interdit ici. Layout/politique DB non modifiés.
- Démo existante pour les captures (base absente), Chromium DPR1 ; pas de mesure sur Android physique/4G.

## Hypothèses et limites

Le fichier 1360×752 coupe déjà des parties des corps : on garantit les quatre **visages présents dans le cadre**, pas des corps entiers inexistants dans la source. Les centres des visages sont privilégiés dans la zone haute ; le visage de l'enfant le plus bas peut dépasser légèrement la limite géométrique de 60 %, notamment sans overscan en mouvement réduit. Aucune retouche d'image ou déformation pour forcer ce seuil. Styles commerciaux historiques conservés, **y compris or, titre et prix en famille display** : pas de modernisation typographique ajoutée contre la consigne « do not restyle ». Les polices Google indisponibles ici peuvent apparaître en fallback dans les captures.

## Fichiers

- `src/components/site/family-journeys.tsx`, `.css` : restauration et composition/motion.
- `src/components/site/sections.tsx` : une ligne, transmission du prix existant.
- `src/lib/messages.ts`, `messages-en.ts` : nouvelle clé titre et sous-titres historiques rétablis.
- `scripts/test/family-fix*.cjs`, `docs/family-fix/**` : tests et preuves.

Aucune dépendance ajoutée. Header, hero, réservation, sticky bar, Showroom, routes, API et logique commerciale non modifiés.

Reproduction : serveur démo local, puis outils Playwright/pngjs installés séparément :
```sh
PLAYWRIGHT_MODULE=/path/playwright PNGJS_MODULE=/path/pngjs CHROMIUM=/path/chromium node scripts/test/family-fix.cjs
PLAYWRIGHT_MODULE=/path/playwright PNGJS_MODULE=/path/pngjs CHROMIUM=/path/chromium node scripts/test/family-fix-peugeot.cjs
PLAYWRIGHT_MODULE=/path/playwright CHROMIUM=/path/chromium node scripts/test/family-fix-cls.cjs
```
