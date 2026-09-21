# AHMED RED CARS — Passe « cinématographique »

Document de travail de la **deuxième passe visuelle** : ce qui a été touché, pourquoi,
et comment le vérifier. L'identité ne change pas — noir profond, rouge bordeaux, or
champagne en détail. Ce qui change, c'est la **densité**, la **profondeur** et le
**mouvement**.

Aucune donnée commerciale n'a été inventée : véhicules, catégories, tarifs, statuts,
adresse, coordonnées, lieux de prise en charge et textes proviennent tous de la base
Supabase ou des dictionnaires i18n existants (`src/lib/messages.ts`, `src/lib/content.ts`).

---

## 1. Hero — priorité absolue

| Demande | Réponse |
|---|---|
| Image de fond **permanente** et de haute qualité | Nouvelle photographie générée en 16:9 (**1672 × 941**) et 3:4 (**1086 × 1448**), servie par art direction `<picture>` : un seul fichier téléchargé par format. |
| « Permanente » au sens strict | **Trois** garanties indépendantes : (1) art direction `<picture>` + optimiseur Next, (2) `background-image` peint sur `.hero-media` (donc même si `<img>` ou l'optimiseur échoue, le fond reste une photo), (3) fond opaque `#2a2119` sous la photo. Le hero ne peut plus être un aplat brun. |
| Overlay sombre **subtil** | `.hero-scrim` : dégradé à cinq arrêts, plus dense sous l'en-tête (0,52 / 0,46) et sous la lame de réservation (0,52 / 0,46), volontairement mince au centre (**0,24 / 0,18** contre 0,32 avant) — et surtout **allégé dans la bande basse** (0,30 / 0,24 à 74 %) pour que les carrosseries restent lisibles. S'y ajoutent une **vignette** (radial 122 × 96 %, totalement transparente jusqu'à 42 % du rayon, 0,34 seulement dans l'angle) et un **contre-jour** qui redresse le contraste du titre sans former de tache. |
| Titre à **tracking légèrement ouvert** | L'interlettre de repos est désormais **positive** : `0.012em` → `0.016em` (≥ 640 px) → `0.02em` (≥ 1024 px), définie à un seul endroit (`.arc-title-rise` dans `globals.css`). En arabe : `0em` (l'approche casse les lettres liées). |
| **Animation d'apparition élégante** (fade + léger slide-up) | `arc-title-rise` : 18 px de montée, fondu, et une interlettre qui **se pose** (+0,06 em → repos) sur 1,35 s en `cubic-bezier(0.16, 1, 0.3, 1)`. Le flou de l'ancienne version a été retiré : on gagne en netteté sans perdre en douceur. |
| **Parallax / mouvement subtil** | Parallaxe de défilement portée à **26 px** (contre 18) via `--hero-shift`, plus une **respiration** de 32 s (échelle 1 → 1,032) sur le cadre intérieur. Les deux mouvements vivent sur deux éléments différents : ils ne se rencontrent jamais. `prefers-reduced-motion` annule les deux. |
| **Bouton principal plus premium** | Nouvelle classe `.btn-luxe` : blanc légèrement dégradé (la lumière tombe du haut), filet intérieur, **trois ombres** (contact, portée, ambiante), cerclage champagne qui s'allume au survol, soulèvement de 2 px et **balayage d'or** qui traverse le bouton une seule fois. |

## 2. Espacement et rythme

Le vide perçu venait d'un mécanisme précis : **deux sections voisines additionnaient leur
padding** (44 + 44, puis 48 + 48, puis 60 + 60 px). Chaque section est désormais décrite
par **une seule variable**, `--section-y` :

```css
--section-y : 2.25rem (36 px)  → 2.5rem (40 px, ≥ 640)  → 3rem (48 px, ≥ 1024)
```

Soit **−18 % à −20 % de vide entre les sections**, sans perdre la respiration (72–96 px
entre deux blocs de contenu). La densification se fait **à l'intérieur** des sections,
jamais en supprimant des marges au hasard :

- **Services** — la section passe de deux colonnes aérées à **deux registres serrés** :
  à gauche le chapeau (`t.services.desc`, jusqu'ici jamais affiché) + les **6 lieux de
  prise en charge** dans un encart compact + une passerelle vers la réservation ; à
  droite les 6 services en registre à filets sur deux colonnes. La section double sa
  densité **sans ajouter un seul bloc** : c'est la même donnée, mieux posée.
- **Contact (le grand vide noir)** — trois changements : le chapeau de section reçoit
  `t.contact.desc` ; la bande passe de `pt-20 / pb-16` à `pt-16 / pb-14` (et 12/10 en
  mobile) ; surtout, la **dernière action**. qui vivait dans une bande séparée après
  12 à 16 rem de marge, est désormais **dans la colonne de droite**, sous la carte de
  livraison, dans un encart à liseré champagne. L'encre se termine sur du contenu, plus
  sur du vide.
- **FAQ** — rail gauche (titre + chapeau + porte de sortie vers le contact) et liste
  d'accordéons à droite, sur deux colonnes.
- **Rythme vertical unifié** sur tout le site : pages Flotte, Services, À propos, FAQ,
  pages légales, tunnel de réservation, confirmation, portail de signature —
  tous passés à `.section-y` ou à des paddings calculés sur `--header-h`.

## 3. Cartes véhicules

- **Survol** : élévation de **6 px** (contre 4), ombre à **trois couches** qui s'ouvre,
  liseré champagne `rgba(201,164,76,0.42)`, et une **pointe d'or** ajoutée sous la carte
  (`0 22px 46px -32px`) qui la fait « flotter au-dessus du showroom ».
- **Zoom** : `scale(1.065)` sur la photo, avec `saturate(1.06) contrast(1.02)` — un
  zoom optique, pas un étirement.
- **Ratio uniforme** : `aspect-[16/9]` pour **toute** la flotte (showroom, grille,
  signature) — aucune voiture n'est cadrée autrement qu'une autre.
- **Cadre photo** : fond de cadre en dégradé d'atelier (plus de gris d'interface) et
  **filet intérieur** d'un demi-pixel (`ring-inset`) qui « monte » la photo dans son
  cadre — c'est ce détail qui fait propre sur les carrosseries claires.
- **Insignes** : verre fumé éclairé par le haut, liseré champagne intérieur, ombre de
  contact. Nouvelle variante `--accent` (champagne) pour le badge de durée des résultats
  de recherche, seul endroit où l'or **écrit** sur la carte.
- **Désirabilité** : au survol, le prix se teinte (bordeaux sur clair, champagne sur
  encre), le liseré champagne apparaît sous la ligne prix / caractéristiques, la pastille
  d'action se soulève et son cerclage s'allume.

## 4. Micro-interactions & animations

- **Révélations au défilement, en cascade** — `Reveal` gagne quatre variantes
  (`default`, `card`, `line`, `lead`) et un utilitaire `stagger(index, step, cap)`.
  Les grilles (showroom, signature, avantages, services, FAQ, flotte) entrent en
  cascade de 40 à 70 ms, plafonnée à 6 crans pour ne jamais faire attendre la fin
  d'une grille. Les listes à filets utilisent `line` (9 px de course), les cartes
  `card` (échelle 0,978 + 22 px), les chapeaux `lead`.
- **Transitions du formulaire de réservation** — le sens de navigation est mémorisé :
  avancer glisse depuis le bas, **revenir** glisse depuis le haut
  (`arc-step-enter--back`), et le panneau d'étape reçoit un **liseré champagne qui se
  pose à l'arrivée** (`arc-step-panel`). La pastille d'étape active **arrive**
  (échelle 0,86 → 1) et porte un cerne d'or très pâle.
- **Survols** — boutons (`light`, `outline`, `dark`), cartes, puces de catégorie,
  liens éditoriaux, lignes de coordonnées, zones de livraison, footer, bouton WhatsApp
  flottant : tous les hovers passent à 300–500 ms en courbe sortante, avec
  soulèvement d'un pixel et réchauffement du filet (champagne). Aucun hover n'existe
  sans souris (`@media (hover: hover) and (pointer: fine)`).
- **FAQ** — la réponse se **déploie** (`grid-template-rows: 0fr → 1fr`) au lieu de
  sauter. Si un navigateur ignore `0fr`, la déclaration est abandonnée : la réponse
  reste visible, jamais perdue.

## 5. Typographie, or de détail, ombres et rayons

- **Titres de section** : interlettre `-0.032em` → `-0.034em` (mobile) / `-0.036em`
  (≥ 640), `line-height` 1,12 → 1,10. Titres de bloc : `-0.018em`.
- **Nouveau `.arc-lede`** : le chapeau de section, mesure bornée à 60 caractères,
  interligne 1,6, taille 14 → 15 px. C'est lui qui « remplit » proprement les sections
  là où un vide s'installait (il utilise des textes déjà présents dans les dictionnaires).
- **Or de détail à très faible opacité** : filets d'un pixel (`rule-gold`), liserés de
  survol, cernes de pastilles, halos de bouton — jamais au-dessus de 0,5 d'opacité,
  jamais en texte (seuls `gold-deep` 6,09:1 et `gold-lift` 13,17:1 écrivent).
- **Ombres** : chaque niveau (`--shadow-soft`, `--shadow-card`, `--shadow-card-hover`,
  `--shadow-card-night*`) passe de deux à **trois couches** — contact, portée, ambiante.
  Une ombre d'une seule couche se lit toujours comme un contour ; trois couches se
  lisent comme de la profondeur.
- **Rayons** : inchangés (échelle unique du thème), mais le cadre photo, les insignes et
  les encarts utilisent désormais les mêmes valeurs que les cartes qui les portent.

## 6. Ce qui n'a **pas** changé

- Palette, familles typographiques, structure de la page d'accueil et des pages
  intérieures : **intactes**.
- Logique de réservation, API, base Supabase, ISR 60 s, repli hors-ligne : **intacts**.
- Bilingue FR / AR avec RTL : **intact** (l'interlettre repasse à 0 en arabe, les
  iconographies directionnelles sont toujours miroir).
- Accessibilité : `prefers-reduced-motion` neutralise parallaxe, respiration et
  révélations ; `scripting: none` affiche tout le contenu ; focus visibles conservés.

---

## 7. Vérifications exécutées

| Contrôle | Résultat |
|---|---|
| `npx tsc --noEmit` | **0 erreur** |
| `npm run build` | **succès** — 23 routes générées, aucune régression de bundle |
| `node scripts/check-contrast.mjs` | **34/34 paires conformes WCAG AA** |
| `node scripts/check-rail-stops.mjs` | **tous les contrôles passent** (14, 6 et 2 véhicules, grille desktop) |
| Serveur de développement | `/`, `/vehicules`, `/vehicules/[slug]`, `/reservation/[slug]`, `/contact`, `/services`, `/faq`, `/conditions`, `/confidentialite` → **200** |
| Feuille compilée | `section-y`, `btn-luxe`, `hero-scrim`, `arc-acc__panel`, `arc-step-panel`, `arc-step-dot--active`, `arc-breathe`, `arc-lede`, `reveal--line`, `arc-dot-in` présents dans `layout.css` |

## 8. Points à l'attention du client

1. **Photographie de hero** — les deux nouveaux visuels sont des images générées :
   mêmes scène et intention (arche mauresque, coucher de soleil, deux voitures, phares
   allumés), mais **ce ne sont pas les mêmes véhicules** que sur l'ancienne photo
   (marques et logos volontairement non lisibles). Si vous préférez vos visuels actuels,
   il suffit de remplacer `public/hero-arche-wide-hd.jpg` et
   `public/hero-arche-mobile-hd.jpg` — aucun code à toucher.
2. **Anciens visuels** — `hero-arche-208-corsa.jpg` et `hero-arche-208-corsa-mobile.jpg`
   restent dans `public/` (plus référencés par le code). À supprimer si vous validez les
   nouveaux.
3. **Chevauchement du hero** — la carte de réservation chevauche toujours la
   photographie de 72 à 88 px : si la photographie change, vérifiez que les voitures
   restent au-dessus de la ligne de coupe (`background-position: center 42 % / 45 %`,
   modifiable dans `.hero-media`).

---

## 9. Passe de précision — survol des cartes, vides, apparitions

Trois réglages demandés, appliqués à la lettre. Aucun élément de hero n'a été touché,
aucun jeton de couleur n'a changé.

### 9.1 Survol des cartes véhicules

| Réglage | Valeur |
|---|---|
| Élévation | `translateY(-7px)` |
| Ombre | `--shadow-card-hover` — trois couches, plus marquée **et** plus douce (jusqu'à 84 px d'ambiance, opacités basses) |
| Photo | `scale(1.05)`, contenu par l'`overflow: hidden` de `.card-vehicle__media` |
| Transition | **0,35 s** `cubic-bezier(0.25, 0.1, 0.25, 1)` — partagée carte ⇄ photo |

La courbe et la durée sont deux jetons uniques (`--ease-card`, `--dur-card`) : le cadre
et l'image bougent donc **exactement** en même temps. Deux corrections de fond :

- la transition de la photo était déclarée dans la couche `components`, mais court-circuitée
  par `transition-opacity duration-500` (couche `utilities`, **prioritaire en Tailwind v4
  quelle que soit la spécificité**) : le zoom se faisait d'un coup, sans mouvement. Le fondu
  de chargement vit désormais dans `.vehicle-photo` (même couche, spécificité inférieure) ;
- même piège corrigé dans la barre de chiffres : `transition-colors` était porté par
  l'élément animé lui-même, ce qui supprimait son fondu d'apparition.

### 9.2 Espaces vides

- `--section-y` : **20 px → 22 px (≥ 640) → 28 px (≥ 1024)** (contre 28 / 32 / 40), soit
  environ **−30 %** entre deux sections voisines — et `--block-gap` ramené à 16 / 20 px.
- **Services** : nouvelle classe `.section-y--tight`, dont la valeur est
  `calc(var(--section-y) * 0.5)` — donc **−50 %** à tous les paliers, sur l'accueil
  comme sur `/services`.
- **Contact (le grand vide noir)** : la dissolution blanc → encre passe de 48 px à 24 px et
  le padding haut de 36/40/48 px à 20/24/28 px. Le premier mot de la conclusion arrive
  **deux fois plus tôt**.
- Bandeaux de pages intérieures, page contact, tunnel de réservation, fiche véhicule,
  états vides de la flotte : paddings resserrés de la même main.

### 9.3 Apparitions au défilement

- Un seul geste : **fondu + translation verticale courte** (16 px pour les cartes, 14 px
  pour les chapeaux, 9 px pour les listes à filets). Plus aucune échelle sur les cartes.
- Cascade **normalisée** : `stagger(i)` = 60 ms entre deux voisins, plafonnée à 5 crans
  (**300 ms maximum**), utilisée partout — grilles, listes, processus, FAQ, rail de flotte.
