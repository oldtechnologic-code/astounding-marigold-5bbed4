# Famille — « la route » / Atlantic Noir

## Correction du bug

**Cause : empilement, pas un reveal bloqué.** Dans l'ancien DOM, `.nos-vehicules__media` était un frère du texte, positionné avec `z-index: 1`. `.nos-vehicules__inner` était positionné sans z-index. Le texte ivoire était donc peint **derrière la photo et son voile**, ce qui produisait le bas sombre vide. Aucune classe reveal n'était attachée à ce texte. Les captures initiales `before/family-*.png` montrent le défaut.

Le nouveau texte est **dans la carte**, au `z-index: 2`, au-dessus de l'image (0) et du scrim (1). Il reste rendu côté serveur et visible par défaut. Le masquage initial n'existe que sous `scripting: enabled` et sans mouvement réduit, avec animation CSS de secours à 2,2 s indépendante de l'observateur. Test d'un IntersectionObserver volontairement inactif : texte revenu visible.

## Ce qui change

- Transition centrée : route pointillée 2×48 px, encre 30 %, point rouge 8 px, dessin vertical 600 ms. **Écart total mesuré carte→carte : 96 px mobile / 120 px dès 768 px.** Le Peugeot possède déjà 48/56 px de padding bas ; seule la marge de la section famille ajoute les 48/64 px restants. Le Peugeot n'a pas été modifié.
- Carte en retrait : gutters 20/24/48+ px, rayon 28 px, encre, bord ivoire 8 %, ombre chaude. Plus de chevauchement −28 px, ni de plein écran horizontal. Pas de motif ni de filet or ; aucun filet or actif n'existait dans cette version initiale.
- Ratios 4:5 / 3:2 à 768 / 16:9 à 1024 ; hauteur mobile plafonnée à `100svh - 200px`.
- Même `<img>` et mêmes fichiers WebP, **sans retouche ni regrade** ; lazy + async conservés, srcset et sizes existants conservés. Fond encre réservé dès le HTML.
- Nouveaux textes dans **deux nouvelles clés** `home.familyJourneyTitle` / `home.familyJourneySubtitle`, FR/EN/AR. Aucune ancienne clé ou ancienne traduction supprimée/renommée. Eyebrow reprend `home.vehiclesEyebrow` (« Nos véhicules »).
- H2 conservé, 28→48 px, titre max 16ch, sous-titre 15/17 px max 32ch ; scrim CSS vertical, identique en RTL. Police globale non condensée, dimensions logiques, arabe sans tracking avec interligne 1,6. La photo ne se retourne jamais.
- Un petit observer (seuil .3) sur la route lance la séquence une seule fois. Image 1.08→1, trait d'eyebrow, titre mot par mot (jamais lettre par lettre), sous-titre après le dernier mot. Le H2 contient le libellé complet accessible ; les mots animés sont `aria-hidden`.
- Parallaxe CSS progressive −3→3 % uniquement si `animation-timeline: view()` est supporté ; overscan 1.1 et settle dans des wrappers séparés. Sous mouvement réduit : aucun transform ni parallaxe, tout visible immédiatement.

## Mesure du cadrage / décisions

L'original fait **1360×752 (1,81:1)**. Un cover plein cadre 4:5 ne garde qu'environ 44 % de sa largeur : il perd le père ou la mère. Sur mobile, une boîte paysage de même ratio, épinglée en haut, garde les quatre visages et les parties des corps présentes dans le fichier. Le reste de la carte est encre. À 360 : carte 320×400, image ≈318×176 ; à 390 : carte 350×437,5, image ≈348×192. Le texte ne couvre aucun visage. À partir de 768, boîte photo de 68 % de la hauteur, point focal physique 50 % / 62 % ; même cadrage en FR/AR. Les quatre visages restent dans la zone haute et au-dessus de la copie.

**Hypothèses / limites explicites :**

- « Quatre personnes entièrement visibles » signifie conserver les quatre visages et la scène disponible : le fichier source coupe déjà des jambes/corps au bord de la voiture. Aucun recadrage ne peut inventer ces parties manquantes.
- Le dépôt utilise réellement **Inter / Tajawal**, pas Manrope / Cairo. Réutilisation de `--font-sans` et des tokens `--nv-*` existants via alias locaux, sans dépendance ni changement global de police.
- Cette branche part de `ac378dd`, qui **a annulé la précédente PR Peugeot**. La carte présente dans ce checkout est donc encore le collage à capsule historique. Elle est volontairement laissée intacte, conformément au « DO NOT TOUCH », sans réappliquer la PR annulée.
- Les captures utilisent le mode démo existant (base inaccessible), Chromium headless à DPR 1. Pas de mesure sur appareil Android physique ni de simulation radio 4G.

## Vérifications et preuves

**60 captures** : FR + AR × 360×800 / 390×844 / 430×932 / 768×1024 / 1440×900 × entrant / centré / sortant, avec JS (`after/`) puis **JS désactivé** (`no-js/`). Les éléments fixes restent visibles. Les captures mobiles centrées montrent la carte au-dessus de la barre sticky. Aucun scroll horizontal, titres ≤3 lignes, sous-titres ≤2 lignes sur les 20 cas JS/no-JS. Contrôles supplémentaires : reduced-motion, sécurité observer bloqué, copie EN à 360 px.

### Contraste réel

Texte temporairement masqué dans le navigateur de test, puis calcul WCAG sRGB sur **tous les pixels du rectangle sous chaque bloc**, donc plus conservateur qu'un échantillonnage limité aux glyphes/lignes. Photo, scrim et parallaxe composités sont inclus. `contrast.json` donne chaque format FR/AR :

| Élément | Minimum des 10 cas |
|---|---:|
| Eyebrow ivoire 82 % | **11,17:1** |
| H2 ivoire | **17,83:1** |
| Sous-titre ivoire 82 % | **11,94:1** |

Tous dépassent 4,5:1. Sur mobile, la copie se pose sur l'encre réservée, pas sur les visages.

### Peugeot inchangé

Aucun diff dans `selection-window.css`, ni dans le markup ou l'observer du Peugeot ; aucune image modifiée. `peugeot-proof/` compare dans le **même document**, à viewport/cadrage identiques, l'ancienne section famille puis la nouvelle, avec les seules animations du Peugeot figées **dans le test**. Neuf paires sont identiques pixel à pixel ; FR 430 diffère de **31 pixels sur 133 330, amplitude maximale 1/255 RGB**, exclusivement aux coins anticrénelés. À tolérance 1 niveau, différence nulle sur les dix paires. Détails : `peugeot-pixel-diff.json`. Les captures indépendantes `before/peugeot-*` sont aussi conservées, mais ne constituent pas une comparaison pixel stricte entre deux chargements (position sous-pixel/polices et ancien panoramique animé).

### Stabilité / performance

Dimensions réservées par aspect-ratio ; image absolue ; animation limitée à opacity/transform. Test isolé de la séquence après stabilisation de la page/polices, sans resize pendant la mesure : **aucun layout-shift et géométrie identique avant/après en FR et AR à 390×844**, voir `motion-cls.json`. Ce résultat concerne cette séquence, pas une garantie de CLS global du site ou terrain. L'API de layout-shift sur une session multi-viewport inclurait aussi les déplacements dus aux composants précédents et aux resizes.

Fichiers source inchangés : variantes WebP 640 = 35 050 octets, 1080 = 65 280, 1360 = 86 342, 1600 = 100 052. Pas de nouvelle image, filtre, blur, écouteur scroll JS ou bibliothèque.

### Commandes

- `npx tsc --noEmit` : **PASS**.
- `node scripts/check-i18n-keys.mjs` : **PASS**, aucune clé manquante FR→EN/AR.
- `git diff --check` : **PASS**.
- Tests navigateur : **PASS**, résultats détaillés `checks.json`.
- `npm run lint` : **non validable**, ESLint n'est pas configuré ; la commande ouvre l'assistant Next. Aucune configuration globale ajoutée.
- `ALLOW_BUILD_WITHOUT_DB=true npm run build` : **échec environnemental**, téléchargements Anton/Barlow Condensed bloqués vers `fonts.googleapis.com` (`ECONNRESET`). Aucun changement du layout, de la politique DB ou du réseau pour contourner cela. À relancer en CI avec les accès requis.

Reproduction (outils de test installés séparément, sans modifier package.json) :

```sh
PLAYWRIGHT_MODULE=/chemin/playwright CHROMIUM=/chemin/chromium node scripts/test/family-journeys.cjs
PNGJS_MODULE=/chemin/pngjs node scripts/test/family-contrast.cjs
PLAYWRIGHT_MODULE=/chemin/playwright PNGJS_MODULE=/chemin/pngjs CHROMIUM=/chemin/chromium node scripts/test/family-peugeot-proof.cjs
PLAYWRIGHT_MODULE=/chemin/playwright CHROMIUM=/chemin/chromium node scripts/test/family-motion-cls.cjs
```

Démarrer auparavant le serveur local, éventuellement en `DEMO_MODE=true` si la base manque. `BASE_URL` optionnel (défaut `http://localhost:3000`). Les fonds de mesure intermédiaires restent dans `/tmp`, pas dans Git.

## Fichiers touchés

- `src/components/site/family-journeys.tsx` + `.css` : section isolée et motion.
- `src/components/site/sections.tsx` : remplacement de la seule section famille ; retrait des variables de son ancien titre ponctué.
- `src/app/premium-v2.css` : retrait du seul ancien bloc CSS famille remplacé.
- `src/lib/messages.ts`, `src/lib/messages-en.ts` : nouvelles clés, anciennes valeurs conservées.
- `scripts/test/family-*.cjs`, `docs/family-journeys/**` : tests et preuves.

Header, hero, réservation, barre sticky, Peugeot, routes, API, logique commerciale : non modifiés.
