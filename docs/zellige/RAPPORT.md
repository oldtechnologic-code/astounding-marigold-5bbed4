# Motif zellige de la carte de réservation — passe de sobriété

Moins, mais mieux : le motif se sent plus qu'il ne se voit.

## 1. Ce qui existait

La carte est le composant `src/components/site/booking-card.tsx` (enveloppe :
titre, pastille de disponibilité, `FleetSearchForm`), habillé entièrement par
`src/app/premium-v2.css`, section « ZELLIGE ROUGE » (~ligne 355).
Le motif de l'en-tête était une tuile **56×56** en data URI composée de **deux
`<rect>` superposés** (carré + carré pivoté à 45°) : les contours se croisaient
forcément. Un fondu `linear-gradient(90deg, transparent 15%, #000 85%)` en
`mask-image` estompait les bords. La bande (8 px) portait une **rangée de
losanges 24×8** répétée sur toute la largeur, entre deux filets bordeaux
`rgba(179,24,45,.7)`. Le cadre était un double filet : extérieur 1 px
`#b3182d`, intérieur 1 px `rgba(179,24,45,.28)` à 6 px. La pastille verte
portait son teintage d'origine composité sur l'encre.

## 2. Ce qui change

| Élément | Avant | Après |
| --- | --- | --- |
| Motif de l'en-tête | 2 carrés superposés, tuile 56×56, `stroke-width .6` | **une** étoile à 8 branches, **un seul contour**, tuile 80×80, `stroke-width .8`, ni cercle central ni traits de coin |
| Fondu | `transparent 15% → #000 85%` | `transparent var(--zl-fade-start) → #000 90%` (35 % par défaut), RTL en `270deg` |
| Bande | 8 px, losanges 24×8 répétés, filets `.7` | 6 px, **double filet** (1 px `rgba(179,24,45,.6)` haut/bas), **aucun motif intérieur** |
| Filet intérieur | `rgba(179,24,45,.28)` | `rgba(179,24,45,.2)` |
| Pastille live | dégradé vert composité | **fond uni `#0a0a0a`** (jamais de motif derrière du texte) |
| CTA « Réserver » du hero | liseré clair `inset 0 0 0 1px rgba(255,255,255,.35)` | supprimé (voir §5) |

Technique : la tuile est un **masque**, pas une image. `::before` porte un aplat
`background-color: var(--zl-line)` masqué par `mask-image: var(--zl-tile),
linear-gradient(...)` avec `mask-composite: intersect` (et
`-webkit-mask-composite: source-in` pour Safari). Conséquence : changer la
couleur du motif = changer une variable, sans retoucher le SVG. Si un
navigateur ne connaît pas `mask-composite`, la première couche de masque
s'applique seule : le motif reste juste, seul le fondu disparaît — jamais de
couleur pleine.

Un seul rectangle de fond était nécessaire : le pavage est **ancré sur le bord
opposé au titre** (`mask-position: 100% 50%` en FR, `0 50%` en RTL) pour que
l'étoile la plus proche de ce bord soit toujours entière, jamais rognée par le
coin arrondi.

## 3. Valeur finale des trois variables (une ligne chacune, dans `.booking-card`)

```css
--zl-line: #d0152f;      /* couleur du trait */
--zl-opacity: 0.45;      /* opacité du trait (≈22 % effectifs sur l'encre) */
--zl-fade-start: 35%;    /* début du fondu, côté titre */
```

La tuile elle-même n'est pas une variable à régler : elle est fournie telle
quelle (`--zl-tile`, 80×80, un seul `path`, `stroke-opacity='.45'`).
`--zl-opacity` est appliqué en `opacity: calc(var(--zl-opacity) / 0.45)` : la
valeur saisie est donc l'opacité **finale** lisible (`.3` plus discret, `.55`
plus net), toute la chaîne restant en une seule ligne.

## 4. Vérification (captures dans ce dossier, `before/` et `after/`)

Chromium 153 sans fenêtre, captures par CDP (`Page.captureScreenshot`) pour
rogner exactement la carte, en FR et AR (cookie `arc_lang`), viewport 375 / 768
/ 1440 et `device-pixel-ratio: 3`. Les mesures sont dans `before/_report.json`
et `after/_report.json` (même méthode des deux côtés).

| Contrôle | Résultat |
| --- | --- |
| Étoiles visibles dans l'en-tête à 375 px | **2 nettes** en FR (opacité relevée 0,33 et 0,48 + une à 0,14) et **2 nettes** en AR (0,48 et 0,32 + deux à 0,11–0,14) — bien en deçà de la limite de 3 à 5, la quatrième étoile tombant déjà sous 0,10 |
| Croisement de lignes | aucun (un seul contour par étoile, un seul contour par tuile) |
| Étoile coupée sur un bord | aucune : pavage ancré sur le bord opposé au titre |
| Fondu sous le texte | opacité nulle du motif jusqu'à ~65 % de la largeur ; titre et pastille sur fond uni `#0a0a0a` |
| CLS attribuable à la carte | **0,0000** sur les 12 captures (avant : 0,0000 aussi — la carte n'a jamais bougé ; le CLS résiduel du site vient des images du hero et des drapeaux de langue) |
| Scroll horizontal | aucun : `scrollWidth == innerWidth` à 375, 768 et 1440, FR et AR |
| Erreurs console | aucune provenant de la carte (la page ne remonte que le bruit connu : CSP `upgrade-insecure-requests` en Report-Only et le websocket HMR du serveur de développement) |
| Contraste du texte | titre et pastille 19,8:1 · libellés `#8b1021` 9,6:1 · texte des champs 17,5:1 — au-delà de 4,5:1. Le motif est décoratif (1,5:1) : aucun seuil applicable, c'est la définition d'un motif « qui se sent sans se voir ». `node scripts/check-contrast.mjs` : 40/40 paires conformes |
| RTL | fondu en `270deg` et pavage ancré à gauche : la carte arabe est le miroir exact de la française |

### Détail mesuré (capture 375 px en DPR 3, FR et AR)

Opacité réelle du trait, relevée au pixel dans l'en-tête : 0,22 loin du titre,
0,10 à mi-course du fondu, 0,00 sous le texte (bord du titre). Sur la même
zone, l'ancien motif mesurait 0,75 en permanence, jusqu'aux bords de la carte —
d'où la bande de croisillons écrasés qui se voyait à droite du titre.

## 5. Bonus — le double contour du bouton « Réserver »

Le CTA du hero portait `box-shadow: inset 0 0 0 1px rgba(255,255,255,.35)`
(règle `.btn-primary--on-dark`, `src/app/buttons.css`), ce qui dessinait un
anneau gris à l'intérieur de la pastille noire. Il est retiré **uniquement**
pour ce bouton (`.hero-slider__cta.btn-primary--on-dark`), la boîte ne change
pas, et le contour de focus clavier est conservé (outline blanc du système +
halo encre pour rester visible sur la photo). Le CTA de l'en-tête flottant,
qui n'a jamais eu ce liseré, n'est pas touché. Voir `cta-hero-avant.png` /
`cta-hero-apres.png`.

## 6. Captures

Rogner la carte (PNG sans perte) :

- `comparatif-375-fr-card.png`, `comparatif-375-ar-card.png`
- `comparatif-375-fr-card-dpr3.png`, `comparatif-375-ar-card-dpr3.png` — bandeau
  d'en-tête à l'échelle réelle d'un téléphone (3×), pour juger la finesse du trait
- `comparatif-768-fr-card.png`, `comparatif-768-ar-card.png`
- `comparatif-1440-fr-card.png`, `comparatif-1440-ar-card.png`
- `before/`, `after/` : toutes les captures brutes (carte + contexte) et les
  mesures JSON

Chaque comparatif présente l'avant au-dessus, l'après en dessous.
Les fichiers de contexte (`*-hero.jpg`) montrent la carte dans la page, photo
comprise ; les autres sont des PNG sans perte.

## 7. Fichiers modifiés

- `src/app/premium-v2.css` — section zellige réécrite (motif, fondu, bande,
  filet intérieur, pastille) + suppression du liseré du CTA du hero.
- `src/components/site/booking-card.tsx` — commentaires seulement (le composant
  n'a pas bougé : mêmes classes, même formulaire, même logique).
- `docs/zellige/**` — ce rapport et les captures.

Aucune dépendance ajoutée, aucun SVG externe (data URI et dégradés inline),
aucun contenu, aucune traduction et aucune logique de réservation touchés.
