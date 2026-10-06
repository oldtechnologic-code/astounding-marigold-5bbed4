# Héros « ATLANTIC NOIR » — rapport de refonte

Branche : `arena/df284f3c-astounding-marigold-5bbed4`
Périmètre demandé : **le héros seulement** (+ ce qui lui est indivisible : barre de
marque transparente, tokens et polices appliqués globalement mais sans restyler
les autres sections). Aucune logique métier touchée : réservation, états, routes,
API et clés i18n existantes inchangées (5 clés d'accessibilité ajoutées par langue).

## 1. Ce qui a changé

### Tokens & polices (globaux, hérités partout)
- Encre chaude `--color-ink #0B0908` / `--color-ink-2 #16110F`, ivoire `#F7F2EA`,
  sable `--color-sand #C9A66B` (+ `--sand-deep` pour écrire sur clair),
  `--color-success #2E9E6B` (point « en direct » seulement).
- **Un seul rouge** : `--color-red #D91F2A`. Le logo officiel échantillonne
  `#FF011B` (mesure `scripts/extract-logo.py` + analyse des pixels alpha) :
  teinte 359,6° mais 3,98:1 avec du texte blanc — inutilisable. `#D91F2A` garde
  la même teinte (356°) à la clarté qui passe AA (5,02:1 avec blanc). Rôles
  stricts : point final du H1, pastille-flèche du CTA, envoi de réservation,
  états actifs, petits badges. Jamais de mot rouge sur photographie.
- Deux familles variables auto-hébergées (OFL, `public/fonts/`, copiées depuis
  `@fontsource-variable`) : **Manrope 200-800** (latin) et **Cairo 200-1000**
  (arabe + latin, pour que chiffres occidentaux et noms de véhicules restent
  DANS Cairo en mode AR). `font-display: swap`, `unicode-range` par
  sous-ensemble (un visiteur FR ne télécharge jamais Cairo), **un seul preload**
  (Manrope latin), fallbacks **métriques** `Manrope Fallback` / `Cairo Fallback`
  ajustés sur Arial par mesure navigateur (`scripts/measure-font-fallbacks.mjs` :
  size-adjust 98,2 % / 92,7 %, ascent/descent overrides). Archivo, Inter et
  Tajawal supprimés du projet.
- Poids arabe = latin + 100, interlettre 0, pas de capitales, interlignes 1,6
  (H1 1,25) ; chiffres `tabular-nums`.

### Héros — trois zones, une seule arête
- Zone 1 message (eyebrow sable 12/600, H1 Manrope 700 **casse de phrase**
  `clamp(2.5rem, 1.6rem+4.4vw, 5.5rem)` lh 1.02 tracking −0.03em, point final
  rouge ; phrase ivory 88 %), zone 2 photographie dégagée, zone 3 action
  (progression + pause, CTA) ancrée au-dessus de la carte qui pointe.
- Tout est calé sur la même arête de début de ligne (logo, eyebrow, H1, phrase,
  chrome, CTA, carte) en propriétés logiques : en arabe l'arête passe à droite,
  **rien n'est miroité** (ni photo, ni logo).
- Bloc « Ahmed Red Cars / La route, c'est nous. » + filet dégradé **retirés du
  héros** (le logo porte la marque, le pied de page porte la devise).
- Copie resserrée à sens égal (FR puis AR) ; promesse « Tarifs clairs · Caution
  annoncée · Aucune surprise » déplacée en **ligne de confiance permanente**
  sous l'envoi de la carte (clé `hero.trustPromise`).
- CTA : pilule 52 px — principal ivoire/texte encre/**pastille rouge** à flèche
  (un bouton rouge se camouflerait sur la scène de la voiture rouge),
  secondaire verre d'encre `rgba(11,9,8,.45)` + bord ivory 35 % + flèche de
  direction (plus de ↗ : `/vehicules` est interne), WhatsApp (le numéro existe
  déjà dans la config) en bouton-glyph 44 px.
- Carrousel : **la barre de progression EST le minuteur** — deux segments 2 px,
  le remplissage CSS (`hero-seg-fill`, 7 s) déclenche `animationend → scène
  suivante` ; pause visuelle = pause réelle (`animation-play-state`), aucun
  `setInterval`. Fondu 1,2 s, pose 1,05 → 1,00 (transform seul), sortie 300 ms
  / entrée 500 ms décalée 60 ms par ligne, `inert` + `aria-hidden` sur la scène
  inactive, `aria-roledescription="carousel"`, H1 unique (scène 02 = H2).
  Pauses : survol, focus, doigt maintenu, onglet masqué, héros hors écran,
  bouton pause/lecture 44 px. `prefers-reduced-motion` : aucune rotation
  (vérifié : index inchangé après 9 s), aucun zoom, fondu court conservé.
- Photographie : configuration typée `HERO_SLIDES`
  `{id, imageMobile, imageDesktop, focal, focalMobile, frame, frameMobile,
  eyebrowKey, titleKey, subKey, alt}`. Cadrage **composé** par `object-position`
  + boîte image (hauteur/décalage) : sur téléphone le véhicule remonte dans sa
  bande sans recuire les fichiers ; en RTL le point de fuite se déplace
  (100 − x). Scène 01 = LCP (`<img>` réel, `fetchpriority="high"`), scène 02
  montée après idle et **décodée avant le premier fondu**.
- Voile de lisibilité CSS **identique sur les deux scènes** : encre 92 → 0 sur
  le haut (logo/eyebrow), 92 → 0 sur le bas (action/carte), teinte statique
  11 % `--red-deep` qui unifie les deux étalonnages, voile latéral côté colonne
  de lecture en paysage. Le reflet spéculaire de la scène 02 est maté par le
  cadrage + le dégradé bas. Un seul motif zellige (khatam 8 branches, 1 px sable
  à 5 %) sur la bande sombre du bas, masqué ailleurs.

### Barre de marque & langue
- Transparente sur le héros (c'est le voile haut qui porte le logo) ; après
  24 px : `rgba(11,9,8,.85)` + `blur(12px)` + filet ivory 12 %. Filet rouge
  permanent et voile dégradé legacy supprimés ; soulignement d'onglet = rouge
  seul (plus de segment or).
- Sélecteur de langue : **plus aucun drapeau** — contrôle segmenté textuel
  « FR | العربية », cibles 44 px, `lang` sur chaque libellé, ordre identique en
  RTL, état actif franc.

### Carte de réservation (zone d'action du héros)
- Ivoire, rayon 28, ombre haute douce (plus de backdrop-filter) ; titre 18/700 ;
  point `--success` qui ne pulse que si le mouvement est permis ; champs 56 px
  rayon 16, focus 2 px `--red-deep` + halo 4 px rouge 20 % ; envoi rouge plein
  56 px pleine largeur ; assistant : étape active `--red-deep`, libellés 12/600
  casse de phrase ≥ 4,5:1. Chevauchement `--hero-peek` (208 px en mobile,
  224 px en `sm` et `lg`) partagé
  avec le padding bas du héros : en-tête **et premier champ au-dessus de la
  ligne de flottaison** à 360×800, 390×844, 430×932, 768×1024 et 1440×900.

## 2. Fichiers touchés
`src/app/globals.css`, `src/app/layout.tsx`, `src/components/site/{hero-slides,
hero-backdrop,sections,navbar,lang-switcher,fleet-search}.tsx`,
`src/lib/messages.ts`, `public/fonts/*` (ajout), `package.json` /
`package-lock.json` (2 polices), scripts de preuve (ajout) :
`scripts/{hero-shots,check-hero-contrast,measure-font-fallbacks,hero-perf}.mjs`,
`scripts/rebuild-serve.sh`.

## 3. Mesures vs cibles
Outils : `scripts/hero-shots.mjs` (playwright-core + chromium embarqué, FR & AR,
2 scènes × 5 viewports), `scripts/check-hero-contrast.mjs` (voile rejoué pixel
par pixel sur les JPEG servis, pire pixel de chaque zone).

| Cible | Résultat |
| --- | --- |
| H1 ≤ 2 lignes (360/390, FR+AR) | ✅ 2 lignes partout |
| Phrase ≤ 2 lignes | ⚠️ 2 lignes partout **sauf** FR scène 01 à 360/390 (3 lignes) — voir §4 |
| Véhicule visible, non couvert par le texte | ✅ bande véhicule ~25-32 % selon viewport ; aucun texte dessus |
| En-tête + 1ᵉ champ de carte au-dessus du pli | ✅ aux 5 viewports, FR + AR |
| Aucun défilement horizontal | ✅ scrollWidth = clientWidth partout |
| Contraste ≥ 4,5:1 (3:1 grand) sur fond composé | ✅ 25/25 zones (pire pixel) : eyebrow 7,6-8,7 ; H1 14,7-17,9 ; phrase 10,4-15,8 ; blanc/rouge 5,02 |
| Zéro CLS au changement de scène | ✅ CLS mesuré 0 ; scènes dans la même cellule de grille |
| Changement de langue sans déplacement des ancres | ✅ CTA & carte ancrés (positions identiques FR/AR) ; le bloc message varie de ≤ 10 px (hauteurs de lignes Cairo vs Manrope) |
| Mouvement réduit honoré | ✅ aucune rotation après 9 s, pas de pose zoomée |
| Poids image héros mobile | ✅ 11,9 Ko (WebP 414w) / 39 Ko (828w) — budget 140 Ko |
| Police critique | ✅ 24,8 Ko (Manrope latin, preload unique) |
| LCP ≤ 2,5 s / INP ≤ 200 ms / Lighthouse | non mesurables ici (sandbox sans réseau Google ni CPU throttling) : le LCP est vérifié être l'image du héros, chargée en `fetchpriority=high` ; à confirmer par un Lighthouse 4G en preview |

Preuves visuelles locales (non commitées) : `shots/` — régénérables par
`LD_LIBRARY_PATH=/tmp/al2023/lib node scripts/hero-shots.mjs [dir]`.

## 4. Hypothèses & écarts assumés
1. **Périmètre** : la consigne finale (« seulement le héros ») prime sur la
   mention « header » du brief initial uniquement là où les deux se recoupent :
   la barre n'est modifiée que parce qu'elle est transparente SUR le héros
   (seuil 24 px, lame d'encre, sélecteur de langue, diagnostic n° 9). Aucune
   autre section n'est restylée ; les tokens/polices sont globaux par design.
2. **Phrase FR scène 01 en 3 lignes à 360/390** : la copie imposée
   (« Réservez en deux minutes. Récupérez vos clés à l'aéroport, à la gare ou
   devant votre hôtel. », 89 caractères) ne tient pas en 2 lignes à 16 px dans
   une gouttière de 20 px (il faudrait ≈ 14 px ou ≈ 66 caractères). Arbitrage :
   lisibilité 16 px + copie exacte ; la zone message reste ≤ 40 % du héros.
   Variante courte proposée en §6 si la limite de 2 lignes prime.
3. **Rouge** : `#D91F2A` (teinte du logo, clarté AA) plutôt que `#FF011B`
   littéral, qui échoue à 3,98:1 avec le texte blanc de l'envoi.
4. `next/font/google` impossible dans cet environnement (Google Fonts
   injoignable) : auto-hébergement WOFF2, le fallback métrique étant mesuré
   localement au lieu d'être généré par Next.
5. Le lien « Voir la flotte » reste `/vehicules` (route interne existante, non
   modifiée) : flèche de direction, pas de ↓ (il ne scrolle pas vers une
   section) et plus de ↗.
6. Cadrages : les masters actuels ne permettent pas de match-cut parfait
   (scène 01 = corniche réelle, scène 02 = studio) ; le brief de prise de vue
   est en §6, les fichiers ne sont pas recuits.

## 5. Sections à reprendre plus tard (non touchées)
Bandeaux de page (`page-band`), section Signature (`sig-*`), showroom flotte,
pickup, témoignages, pied de page : ils héritent des nouveaux tokens/polices
mais gardent leurs registres bordeaux/or legacy (`--color-gold*`,
`--color-red-lift/photo`, `.sig-lockup`, `.btn-satin` hors en-tête). À passer en
revue séparée pour étendre ATLANTIC NOIR sans mélanger les chantiers.

## 6. Recommandations (RAPPORT UNIQUEMENT — non implémentées)
1. **Copie** : si la limite « 2 lignes » prime, variante à 66 caractères :
   « Réservez en deux minutes. Clés remises où vous voulez. » (ou garder les
   trois lieux en scène 02).
2. **Lieu de restitution** : par défaut = lieu de prise, avec bascule
   « restituer ailleurs » (supprime un champ et 1 ligne d'explication au
   premier écran de la carte).
3. **Locale EN** : la pile typographique est prête (Manrope) ; ajouter un
   dictionnaire `en` reprend exactement les 5 nouvelles clés + le existant.
4. **Preuves de confiance** : si l'agence accepte les paiements en ligne ou
   possède un avis Google réel, l'ajouter à la ligne de confiance (jamais de
   chiffre inventé : le « 4,8/5 · 250+ avis » existant reste à sourcer).
5. **Ancres de prix** : « dès X DH/jour » sur les teasers de flotte, uniquement
   avec les prix réels de la base.
6. **Barre « Réserver » collante** en mobile après scroll (hors périmètre héros).
7. **Brief de prise de vue** (pour le match-cut manquant) : S1 = 3/4 avant,
   angle bas, heure dorée (Oudayas / Bouregreg / tour Hassan), véhicule au tiers
   droit-bas, ciel calme sur 45 % haut ; S2 = même caméra/horizon, crépuscule,
   véhicule entier, aucun reflet spéculaire dans la zone texte ; étalonnage
   commun : hautes lumières chaudes, ombres noir chaud profond, sat −8 %, grain
   fin ; masters 4:5 2160×2700 et 16:9 3840×2160.
