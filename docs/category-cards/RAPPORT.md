# Cartes « Parcourir par catégorie » — rapport

Section d'accueil : `HomeCategoriesSection` (`src/components/site/home-narrative-sections.tsx`),
cartes : `src/components/site/category-cards.tsx` + `category-cards.css`,
catalogue visuel : `src/lib/category-media.ts`.

## 1. Ce qui a changé

| Avant | Après |
| --- | --- |
| Liens-pastilles blancs (icône + nom) dans une grille de 4 | Cartes photographiques 2,4:1, nom en capitales sur voile sombre |
| Aucune image | `citadine.webp`, `suv.webp`, `premium.webp` fournies par le client, servies via `next/image` |
| — | Carte **sans photo** pour les catégories sans visuel : noir chaud, filet rouge 1 px, marque rouge 2 px, prête à recevoir une image |

Aucune autre section, route ou traduction n'a été touchée. Les noms de catégorie
continuent de venir de la base ; seules les catégories réellement présentes dans
la flotte publique sont affichées, comme avant.

## 2. Règles tenues

- **Format** : `aspect-ratio: 2.4 / 1`, `object-fit: cover`. À 390 px, la carte
  mesure 358 × 150 px (ratio 2.387, plancher `min-block-size: 150px`).
  À 768 px : 360 × 150 px. À 1440 px : 292 × 122 px — en quatre colonnes la
  largeur reprend la main (le plancher de 150 px est désactivé au-delà de 1024 px
  pour que les quatre cartes gardent le même cadrage).
- **Lisibilité** : deux voiles composés — un dégradé horizontal 90° lancé depuis
  le côté où commence le texte (donc inversé en RTL via `270deg`) et une assise
  basse. Le contraste du nom est mesuré sur le fond réel (photo + voiles), texte
  masqué, à chaque carte, à chaque point de rupture, en FR et en AR :

  | Vue | Minimum mesuré | Cible |
  | --- | --- | --- |
  | 390 FR | 16,68:1 | ≥ 4,5:1 |
  | 390 AR | 15,98:1 | ≥ 4,5:1 |
  | 1440 FR | 14,02:1 | ≥ 4,5:1 |
  | 1440 AR | 15,59:1 | ≥ 4,5:1 |

  Le voile s'éteint à 64 % de la largeur : la moitié opposée au texte reste une
  photographie lisible, jamais une plaque noire.
- **Aucun décalage** : `next/image` avec `width=1200 height=500` (dimensions
  réelles des fichiers), `sizes="(min-width:1024px) 23vw, (min-width:640px) 46vw, 92vw"`,
  `loading="lazy"` (défaut, section sous la ligne de flottaison). CLS mesuré :
  **0,0000** à 390 px, **0,0005** à 1440 px (le résidu vient de la navigation
  existante, pas des cartes). Les visuels arrivent en AVIF/WebP via l'optimiseur :
  358 px de large à 390 px de viewport, 331 px à 1440 px.
- **Accessibilité** : `alt=""` sur les photos (le nom du lien porte déjà
  l'information, pas de doublon vocal), `aria-label` « Catégorie — Visuel à venir »
  sur les cartes sans photo, `focus-visible` 2 px + 3 px de retrait, cibles
  ≥ 48 px de haut, survol et états actifs uniquement sur `transform`/`opacity`.
- **Mouvement** : survol = carte `translateY(-2px)` + photo `scale(1.045)`,
  désactivé sous `prefers-reduced-motion: reduce`.
- **RTL** : voile inversé, nom aligné à droite, flèche en miroir. Les noms latins
  restent lisibles en arabe (la face arabe est utilisée dans la page AR, comme
  pour les titres).

## 3. Cartes sans photographie

Trois catégories de la flotte de démonstration n'ont pas encore de visuel :
**Berline**, **Économique** et **Utilitaire**. La consigne portait sur
« Utilitaire » ; le mécanisme est générique, donc les deux autres basculent
automatiquement sur la même carte éditoriale (noir chaud `#100d0b`, filet rouge
1 px à 42 %, marque rouge 2 px en haut, silhouette de voiture discrète, mention
« Visuel à venir »).

Pour ajouter un visuel plus tard : déposer le fichier 2,4:1 dans
`public/images/categories/` et ajouter une ligne dans `CATEGORY_MEDIA`
(`src/lib/category-media.ts`). Aucun autre fichier à toucher.

`selection-seltos.webp` (Kia Seltos, 1600 × 1067) est stocké dans le même
dossier et **n'est pas** branché sur la grille de catégories : il est réservé aux
cartes « Notre sélection » (constante `SELECTION_SELTOS`, non utilisée pour
l'instant).

## 4. Vérifications

- `npx tsc --noEmit` : propre.
- `ALLOW_BUILD_WITHOUT_DB=true npx next build` : succès.
- Captures : `390-fr.webp`, `390-ar.webp`, `768-fr.webp`, `1440-fr.webp` dans ce
  dossier (bannière de démonstration masquée pour la lisibilité).
- Contraste, CLS, `loading`, dimensions intrinsèques : mesurés au navigateur
  headless sur la page réelle, FR et AR.

## 5. À valider

- Les trois autres catégories (Berline, Économique, Utilitaire) restent sans
  photo. Si des visuels existent, ils s'ajoutent en une ligne.
- Le cadrage des photos fournies est respecté sans recadrage (ratio identique) :
  sur « Citadine » le voile couvre le flanc gauche de la MINI, sur « Premium » il
  effleure l'avant de la BMW. Si le client préfère voir davantage la voiture, on
  peut décaler le point de départ du voile.
