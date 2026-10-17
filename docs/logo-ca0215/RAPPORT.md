# Intégration du logo CA0215

## Implémentation

Le fichier fourni `public/images/logo-ahmed-red-cars-CA0215.png` reste strictement intact : SHA-256 `a41bdf90ecd4a21104edee999d01270218c21e72f816d3db46520bbdb6c6d204`.

### Inventaire des usages

| Usage | Avant | Après / chargement |
|---|---|---|
| Header desktop/mobile, compact après défilement | `public/logo-ahmed-red-cars.png`, 1157×286 | `public/brand/logo-ahmed-red-cars-CA0215-framed.png`, via `BrandLockup` et `next/image` |
| Menu mobile | Pas de second logo : celui du header reste affiché | Même composant partagé |
| Footer | `BrandLockup`, variante plaque | Nouvelle copie ; lazy conservé |
| Portail de signature | `BrandLockup`, variante plaque | Nouvelle copie par composant partagé |
| Bandeau promotionnel mobile / desktop | Deux `Image` dans `sections.tsx` | Nouvelle copie ; dimensions HTML 1157×286, tailles CSS 24/22 px conservées |
| JSON-LD organisation / agence | `PUBLIC_LOGO_URL` vers ancien PNG | URL du PNG fourni, non modifié |
| Icône / Apple Touch | `src/app/icon.png` 192×192, `apple-icon.png` 180×180 | Nouveaux fichiers publics, métadonnées explicites |
| Favicon | `public/favicon.ico`, 48×48 | Nouveau `public/brand/favicon-CA0215.ico` référencé dans les métadonnées |
| Open Graph / Twitter | `/og/og-home.jpg`, 1200×630 | Photo de flotte sans logo d'agence : inchangée |
| Manifest | Aucun trouvé | Aucun ajouté |
| 404 | Globale : texte seul ; localisée : header partagé | Aucun logo spécifique à remplacer |

Aucun ancien actif supprimé ou écrasé. Les anciens fichiers d'icônes Next restent présents mais les métadonnées explicites sélectionnent les nouveaux actifs. Les accès directs aux anciennes URL peuvent toujours montrer l'ancien rouge : conservation intentionnelle des originaux.

### Marges et mise en page

Le nouveau PNG est 1952×528, avec dessin dans `(32,27)–(1923,499)`. La copie est obtenue uniquement par suppression de marges transparentes, puis ajout de 9/10 px transparents à gauche/droite : **1910×472**. Aucun pixel du dessin n'est recoloré ou rééchantillonné.

Le ratio de boîte historique `1157 / 286` est conservé explicitement avec `object-fit: contain`. Il absorbe l'écart minime entre ratios sans étirer le dessin. `priority`, `loading`, `sizes`, `alt` et qualité restent inchangés ; toujours une seule source statique redimensionnée par Next. Le script contrôle les boîtes x/y/largeur/hauteur à une tolérance de 0,1 px et produit des superpositions avant/après dans `overlays/`.

### Effets de couleur

- Pas de filtre brightness/saturate/hue-rotate/contrast sur le logo trouvé dans le code inspecté.
- Sur header mobile transparent : `drop-shadow(0 1px 3px rgba(0,0,0,.55))`, **conservé** ; il ne recolore pas les pixels opaques.
- Le reflet blanc `.arc-nav__shine`, au-dessus du contenu, pouvait transitoirement éclaircir le nouveau R à **RGB 208/30/48**. Un `clip-path` exclut désormais l'emprise du logo compact de ce reflet, avec propriétés inversées en RTL. Le reflet reste sur le reste de la barre ; aucune couleur/token global modifié.

### Mesures rendues

Mesures Playwright à DPR 2, PNG de l'élément, pixels rouges dominants dans une zone normalisée du R et dans la silhouette. Ce sont des résultats locaux, pas des mesures de la production distante ; le `#D0090C` signalé n'a pas été reproduit dans cet environnement.

| Zone / état | Avant | Après observé |
|---|---|---|
| R, header hero | RGB 224/2/8 (`#E00208`) | RGB 202/1/22 (`#CA0116`) |
| R, header compact / menu | RGB 224/2/8 | RGB 201/1/20 (`#C90114`) |
| R, footer selon largeur | RGB 224/2/8 | RGB 202/1/22 à 204/0/22 |
| Silhouette | Environ RGB 231–233/0–1/0–3 | Environ RGB 203–204/2–3/21 |

Les valeurs exactes par capture, styles des ancêtres, URL réseau et métadonnées sont enregistrés dans `before.json` / `after.json` lorsque la suite se termine. Les écarts de 1–2 niveaux au rouge du PNG viennent du redimensionnement et de l'optimisation d'image existants. Les contrôles automatisés exigent ±6 par canal pour le R.

Contraste nominal du rouge CA0215 sur noir : environ **3,5:1** ; sur rouge sombre `#2b050a`, environ **3,1:1**. Le mot Red reste identifiable, avec le lettrage blanc alentour et la plaque existante au footer. Un logo de marque est exempté des seuils WCAG de texte ; pas de prétention à 4,5:1 sur tous les pixels de photographie possibles.

## Actifs annexes

`scripts/logo-ca0215-assets.py` génère les trois nouvelles icônes depuis leurs originaux : décalages HSL sur les pixels à ±25° du rouge, pondération progressive par saturation et atténuation progressive de 15° à 25°. Aucun seuil binaire de saturation. Les noirs/blancs/gris exacts et tous les alphas sont vérifiés identiques ; les autres teintes sont conservées. Les variations de lumière de la silhouette restent présentes : les petites icônes ne deviennent pas un aplat CA0215.

Les dominantes avant/après, dimensions et nombres de pixels modifiés figurent dans `assets.json`. Fonds noir, blanc et rouge sombre à 400 % : `asset-proofs/`. Les icônes historiques ont un fond noir opaque, conservé volontairement ; elles ne deviennent pas transparentes. Le nouveau logo, lui, conserve son alpha. Aucune nouvelle dépendance applicative : outils installés uniquement dans `/tmp`.

## Ancien rouge laissé en place

- Originaux non référencés : anciens PNG/JPEG de logo dans `public/`, anciennes icônes `src/app/icon.png`, `src/app/apple-icon.png`, ancien `/favicon.ico`.
- `/videos/hero.mp4` (carte Atouts, plan final logo) et son image de secours `/images/atouts-flotte-4-voitures-{640,1200}.webp` : logo incrusté, non retouchés.
- Visuels promotionnels et photographies susceptibles d'incruster du branding, notamment les assets réservations et la vitrine Peugeot : pas de retouche de photographie ou de vidéo. Pas d'inventaire pixel exhaustif de toute la médiathèque en 15 minutes.
- Rouges de boutons/liens/accents et voiture du hero : tokens et actifs inchangés, volontairement hors périmètre.
- OG flotte : pas de logo d'agence trouvé, donc pas de recoloration aveugle des voitures ou du coucher de soleil.

## QA et limites

Captures aux largeurs **375, 390, 768, 1440 px**, pour hero, après défilement, footer, et menu mobile aux trois premières largeurs. Les scripts et les fichiers JSON constituent les résultats vérifiables ; les éventuels essais intermédiaires interrompus ne sont pas des validations finales.

- TypeScript : contrôle exécuté pendant l'intervention.
- Lint : assistant de configuration Next, ESLint absent ; lint non validé et aucune configuration ajoutée hors périmètre.
- Build : résultat de la tentative documenté dans le récapitulatif final ; Google Fonts peut être bloqué dans cet environnement.
- CLS : comparaison des boîtes réservées, dimensions explicites et props de chargement conservées. **Pas de mesure terrain ou de CLS global certifié.**
- LCP : source héro et son chargement inchangés, priorité du logo conservée ; **absence de régression LCP non démontrée par une campagne instrumentée**, à confirmer sur production/réseau mobile.
- Network : URLs collectées par Playwright, contrôle d'absence de requête vers le nom hashé de l'ancien logo ; métadonnées icônes et JSON-LD inspectables dans `after.json`.
- Favicon réellement visible dans l'onglet / cache navigateur, appareils physiques, Safari, route de signature authentifiée et lecture réelle des petits logos : non certifiés.
- RTL : exclusion du reflet prévue côté droit, mais pas de campagne arabe complète dans cette limite de temps.
- Ressources externes bloquées et mode démo ; polices Google de repli possibles. Aucune preuve de performance de production revendiquée.

## Fichiers

Applicatif : `brand-lockup.tsx`, `sections.tsx`, `brand.ts`, `[lang]/layout.tsx`, `mobile-nav.css`.
Créés : quatre actifs `public/brand/*CA0215*`, deux scripts, ce rapport, mesures, captures et preuves de composition. Les tokens du site et le PNG fourni ne sont pas modifiés.

Reproduction : installer Playwright/Chromium/pngjs dans `/tmp/logo-tools`, Pillow dans `/tmp/logo-python`, lancer le serveur en mode démo, puis `NODE_PATH=/tmp/logo-tools/node_modules node scripts/test/logo-ca0215.cjs after`. Ne lancer `before` que sur le code initial pour ne pas écraser les références.

## Résultat final exécuté

- **15/15 cas PASS**, 30 captures d'écran avant/après et leurs crops de logo ; les 15 mesures du R respectent ±6 par canal, les boîtes et les props de chargement sont conservées.
- Network final : une seule source de logo chargée, `logo-ahmed-red-cars-CA0215-framed.6854154a.png`, via l'optimiseur Next (qualité 82 conservée) ; pas de requête vers l'ancien logo hashé.
- Les trois liens d'icône rendus pointent exclusivement vers `/brand/*CA0215*`.
- `npx tsc --noEmit` et `git diff --check` : PASS après tentative de build.
- Build effectivement tenté : **échec Google Fonts Anton/Barlow Condensed, ECONNRESET**. Lint effectivement tenté : configuration ESLint absente, analyse non exécutée.
- Les preuves à 400 % et les superpositions ont été générées ; inspection visuelle représentative du logo et de l'icône effectuée. Vérification exhaustive humaine de chaque pixel/chaque fond non certifiée.
