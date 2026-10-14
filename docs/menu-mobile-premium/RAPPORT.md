# En-tête mobile & menu burger — passe « pilule de verre »

Redessin de la seule barre mobile (**≤ 1023 px**, la plage où le burger existe
sur ce site : le menu desktop prend le relais à 1024 px). **Aucun** changement
de liens, de textes, de traductions, de routes ni de logique métier — seule la
présentation change. Le desktop (≥ 1024 px) est strictement intact.

Captures : `avant/` (HEAD d'origine) et `apres/` (cette passe), 390 × 844 en
FR et AR, plus 360 × 640 AR et les états intermédiaires.

## 1. Fichiers touchés

| Fichier | Rôle |
| --- | --- |
| `src/app/mobile-nav.css` (**nouveau**) | toute la présentation mobile : pilule, menu, motifs, animations, RTL, mouvement réduit |
| `src/app/layout.tsx` | un `import "./mobile-nav.css"` **en dernier** (hors couche, donc prioritaire) |
| `src/components/site/navbar.tsx` | structure de la pilule et du panneau, états de défilement, piège de focus élargi |
| `src/components/site/lang-switcher.tsx` | variante `variant="segmented"` (même composant, même logique) |
| `src/app/premium-v2.css` | **ancien** habillage de l'en-tête mobile et du dialogue retiré (341 lignes), remplacé par un renvoi vers `mobile-nav.css` |

## 2. La pilule

- `position: fixed`, `top: calc(env(safe-area-inset-top) + 16px)`, 16 px de
  chaque côté, **64 px** de haut (56 px après 50 px de défilement), rayon 32,
  `z-index: 50`.
- Verre dépoli : `rgba(10,10,12,.62)` + `backdrop-filter: blur(14px)
  saturate(140%)` (+ `-webkit-`), ombre `0 12px 32px rgba(0,0,0,.45)` ; repli
  `rgba(10,10,12,.92)` sous `@supports not (backdrop-filter)`.
- **Liseré dégradé 1 px** : `::before` avec `padding: 1px`,
  `linear-gradient(120deg, #e11d2e, transparent 42%, rgba(255,255,255,.28))`,
  double masque `content-box` + `exclude` (`-webkit-mask-composite: xor`),
  `pointer-events: none`. Miroité en RTL (`240deg`).
- **Motif zellige** : une seule tuile SVG en ligne de **330 octets** (carré
  16 × 16 centré, le même à 45°, losange reliant les milieux des côtés),
  pavée en 32 × 32, `opacity: .06`, masquée par
  `linear-gradient(90deg, transparent 0%, #000 60%)` — donc présente surtout à
  droite (à gauche en AR), jamais sous le logo.
- **Reflet de carrosserie** : bande `linear-gradient(105deg, …)`, une seule
  traversée de 1,4 s à +0,6 s (`animation: … 1  both`), **jamais en boucle** ;
  jouée une seule fois par visite (elle attend que la pilule apparaisse si la
  page s'ouvre en haut du hero), inversée en RTL.
- Contenu : logo à 22 px du bord (16 px sous 360 px), puis à droite le
  sélecteur segmenté **44 px** (fond `rgba(255,255,255,.08)`, option active sur
  pastille claire, anneaux de drapeaux retirés) et le burger **44 × 44**
  (traits de 2 px : 22 px et 14 px, gouttière 6 px, `gap: 10px`).
- Défilement : encre de 40 px, compacte de 50 px, **retrait** en descente
  (`translateY(-120%)`, seuil 96 px, franchi à partir de 8 px de geste) et
  retour en montée. Transition `250ms cubic-bezier(.2,.8,.2,1)`, écouteur
  `passive` + `requestAnimationFrame`, et **jamais de retrait menu ouvert**.

## 3. Le menu

- Panneau plein écran `100dvh`, fond `#0b0b0f`, **déployé en cercle depuis le
  burger** (`clip-path: circle(0 → 150% at var(--menu-x) var(--menu-y))`,
  variable posée depuis `getBoundingClientRect()`), 450 ms. Le panneau vit
  **sous** la pilule (z-45 < z-50) : le logo et la croix gardent exactement
  leurs coordonnées, et le bouton se transforme sur place. Repli en fondu +
  `translateY(12px)` sans `clip-path`.
- Burger → croix : rotations ±45° en 300 ms ; **en position fermée le bouton
  est nu, dès l'ouverture il prend sa bordure** `rgba(255,255,255,.2)` (44 × 44).
- Motif du panneau : même tuile, `opacity: .05`, dense en haut à droite
  (`radial-gradient(130% 100% at 100% 0%)`), plus un halo
  `rgba(225,29,46,.3)` en bas à droite. Miroir complet en RTL.
- Liens **existants** numérotés `01…05` (12 px, or `#c9a96e`,
  `letter-spacing: .2em`), libellés 48 px condensés en majuscules (38 px sous
  720 px de haut, 40/34 px en arabe), filets `1px rgba(255,255,255,.1)`,
  `padding-block: 14px`. Actif en rouge `#ef4555` (5,29:1 sur l'encre ;
  le `#e11d2e` pur n'y donne que 4,1:1). Cascade 350 ms,
  `translateY(16px → 0)`, 60 ms d'écart.
- Pied : « À partir de 300 MAD / jour » (`t.home.stickyPrice`, 70 %), puis
  « Réserver » rouge (`flex: 1`, 56 px, rayon 16), WhatsApp vert 56 × 56 et
  téléphone 56 × 56 cerclé à 20 % — **mêmes liens** (`/vehicules`, `wa.me`,
  `tel:`) que ceux déjà utilisés.
- Verrou de défilement inchangé (`document` + `body`), Échap, clic sur un lien
  et changement de route ferment ; fermeture aussi si la fenêtre passe en
  desktop alors que le menu est ouvert.

## 4. Vérifications faites en local (`next dev`, 3000)

| Épreuve | Résultat |
| --- | --- |
| 320 / 360 / 390 / 430 px, FR et AR | aucun débordement horizontal (`scrollWidth == innerWidth`), aucun chevauchement (écart minimal 10 px entre logo, sélecteur et burger) |
| Défilement haut → bas → haut | transparent à 0, pilule d'encre à 60, **compacte 56 px**, retirée en descente (`translateY(-67px)`), revenue en montée |
| Menu ouvert / fermé | panneau complet, encre verrouillée (`overflow: hidden`), page rendue intacte à la fermeture (`overflow: clip visible`, même `scrollY`) |
| Clavier | boucle fermée dans l'ordre du document : 01 → 05 → Réserver → WhatsApp → téléphone → logo → drapeaux → burger → 01 ; retour arrière enroulé ; **Échap rend le focus au burger** ; anneau blanc 2 px partout |
| Clic sur un lien | fermeture immédiate + navigation (`/services`), verrou relâché, `aria-expanded="false"` |
| `prefers-reduced-motion` | reflet masqué, pas de cascade, pas de `clip-path` (fondu simple), **pas de retrait de la pilule** (un masquage sans transition serait un saut) |
| Autres pages (`/vehicules`, `/services`, `/a-propos`, `/contact`, `/faq`, `/mentions-legales`) | aucune erreur, aucun débordement, pilule à 64 px |
| Desktop 1024 / 1280 / 1440, tablette 768 / 820 | filets, voile, navigation desktop, réserve `--header-h` et position du contenu **identiques** avant/après (diff automatisé) |
| `npx tsc --noEmit`, `next build` (production) | OK, 22 pages générées |

Contrastes (calculés, texte ≥ 4,5:1) : libellé blanc sur le panneau 19,6:1 ;
lien actif 5,29:1 ; or 8,78:1 ; prix 9,70:1 ; « Réserver » blanc sur rouge
4,75:1 ; logo et traits du burger 5,65:1 même dans le pire cas (verre à 62 %
sur fond blanc).

## 5. Ce qui va au-delà de la spécification

1. **Le burger reste en place et devient la croix, dans la pilule.**
   Le panneau vivant *sous* la pilule (z-45 < z-50), le logo et le bouton
   gardent exactement leurs coordonnées : rien ne « saute », et la croix
   cerclée de 20 % demandée par la spec existe bien — simplement sur le bouton
   qui a servi à ouvrir (retour de focus naturel, une seule cible de fermeture).
2. **Le contraste est vrai, pas approximatif** : le rouge d'état actif passe à
   `#ef4555` (teinte exacte du rouge de charte, montée en clarté — même
   convention que le jeton `--color-brand-night` déjà présent) parce que
   `#e11d2e` échoue AA sur `#0b0b0f` ; « Réserver » (`#e11d2e` conservé) est
   vérifié à 4,75:1, tout comme l'or des numéros et le blanc à 70 % du prix.
3. **Verre dépoli réellement fonctionnel** : ni `will-change` ni transformation
   permanente sur l'en-tête (un ancêtre transformé deviendrait le « backdrop
   root » et le flou ne mordrait plus sur la page) ; le masquage se fait donc
   en translation pure, uniquement dans l'état retiré.
4. **Garde-fous mobiles** : variante courte (≤ 720 px de haut) pour que les cinq
   liens tiennent sous la pilule, plafond de logo et gouttière à 16 px sous
   360 px, gouttière de défilement du panneau pour que le focus clavier ne
   s'arrête jamais derrière la pilule, et fermeture automatique si la fenêtre
   passe en desktop menu ouvert.
5. **Mouvement réduit cohérent de bout en bout** : le reflet, la cascade et le
   déploiement circulaire disparaissent (fondu simple, 160 ms — le fichier
   global réduit déjà toute transition à 1 ms), et la pilule ne se masque plus,
   exactement comme la barre de bureau.
6. **Un seul fichier de style pour tout l'en-tête mobile**, chargé en dernier et
   **hors couche** : la refonte ne s'appuie sur aucun `!important` nouveau (un
   seul existant, déjà dans `premium-v2.css`, est neutralisé par cascade), et
   le reste du site ne voit pas la différence.
