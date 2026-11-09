# Phase 2 — Audit du site de référence (histrips.com)

## 0. Méthode et limites

La référence est un storefront Shopify. Le HTML/CSS de production a pu être lu
directement (feuille `cdn/shop/t/92/assets/theme.css`, récupérée en clair),
ce qui donne les **vraies valeurs** du thème : échelle d'espacement, géométrie
des boutons, rayons, breakpoints, interlignages.

- ✅ Design tokens structurels, géométrie des composants, breakpoints, transitions,
  comportement des cartes/accordéons, grilles → **mesurés dans le CSS**.
- ⚠️ Les *valeurs de réglages* du thème (couleurs exactes, familles de polices,
  valeur de chaque pas de `--spacing-*` et de `--rounded-*`) sont injectées dans un
  `<style>` généré côté serveur à partir des *theme settings* : elles ne sont pas
  exposées dans la feuille récupérable. Elles sont donc **reconstituées** à partir
  de l'échelle standard du thème (pas de 4 px) et du rendu public.
- ❌ Aucune capture d'écran fournie (`Captures de référence jointes : [oui/non]`
  n'était pas renseigné) : la correspondance « au pixel » ne peut pas être
  validée visuellement de mon côté — voir points à valider dans `04-VERIFICATION.md`.

Le thème est un thème Shopify moderne de la famille **Maestrooo « Impact »**
(conventions `--spacing-*`, `--rounded-*`, `.h0…h6`, `content-over-media`,
`circle-chevron`, `scroll-carousel`, custom elements `impact-text`).

---

## 1. Design tokens extraits

### 1.1 Espacement

Échelle unique en `--spacing-N`, base 4 px, utilisée pour **tout** (padding de
section, gouttières, gap interne, marges) :

| Jeton | Valeur | Usage observé |
| --- | --- | --- |
| `--spacing-1` | 4 px | gap icône/texte |
| `--spacing-1-5` | 6 px | pastilles de chargement |
| `--spacing-2` | 8 px | gap compact |
| `--spacing-2-5` | 10 px | padding vertical bouton (mobile) |
| `--spacing-3` | 12 px | badge ↔ bord de carte (mobile), padding bouton (desktop) |
| `--spacing-4` | 16 px | badge ↔ bord de carte (desktop), padding back-link |
| `--spacing-5` | 20 px | padding de carte, padding bouton horizontale (mobile) |
| `--spacing-6` | 24 px | padding bouton horizontal (desktop), padding de tuile |
| `--spacing-8` | 32 px | accordéon large, padding bouton XL |
| `--spacing-12` | 48 px | padding de bloc, bouton circulaire |
| `--spacing-16` | 64 px | padding éditorial desktop |
| `--spacing-20` | 80 px | écart inter-blocs max |

### 1.2 Rayons

| Jeton | Valeur retenue | Usage |
| --- | --- | --- |
| `--rounded-xs` | 4 px | badges compacts |
| `--rounded-sm` | 8 px | champs, petites surfaces |
| `--rounded-md` | 12 px | cartes produit, tuiles |
| `--rounded-lg` | 16 px | grandes cartes, panneaux |
| `--rounded-xl` | 24 px | feuilles/dialogues |
| `--rounded-full` | 999 px | pastilles d'onglet, boutons circulaires, avatars |
| `--rounded-button` | pilule | **tous** les boutons (réglage du thème) |

### 1.3 Largeurs et grille

- `--container-max-width` : conteneur centré, gouttière `--grid-gutter`.
- Grilles : 1 colonne < 700 px, 2 colonnes ≥ 700 px, 3 colonnes ≥ 1000 px,
  4 colonnes ≥ 1150/1400 px selon le bloc.
- **Breakpoints réels** : `700` / `1000` / `1150` / `1400` px
  (et `@media (pointer: fine)` pour les survols — jamais `:hover` sur tactile).

### 1.4 Ombres

Aucune ombre décorative sur les cartes : la séparation se fait par **filet
1 px** `rgb(var(--text-color) / .12)`. Les ombres sont réservées aux éléments
flottants (en-tête collant, menus, dialogues).

### 1.5 Couleurs (rôles, transposés dans notre palette)

| Rôle référence | Référence | Nous |
| --- | --- | --- |
| fond de page | blanc `--background-primary` | `--neutral-100` / `--surface-warm` |
| texte principal | encre `--text-primary` | `--neutral-4` |
| texte secondaire | encre à 60-70 % | `--text-muted-on-light` |
| filet | `text-color / .12` | `hsl(var(--neutral-4) / .1)` |
| CTA primaire | encre pleine + texte blanc | **rouge de marque** `--brand-fill` (#inchangé) |
| CTA secondaire | encre pleine | `--neutral-4` |
| badge promo | encre pleine, texte blanc, 11 px capitales | rouge de marque |
| accent de lecture (lien, soulignement d'onglet actif) | encre | rouge de marque |
| fonds de section alternés | gris très clair | `--surface-warm` |

Thème de la référence : **clair**, surfaces blanches, photographies plein cadre.
Thème Ahmed Red Cars : clair + blocs d'encre alternés — **conservé** (règle 4/6).

---

## 2. Typographie

- Famille UI/boutons : **Inter** (déclarée en dur dans `.button`), graisse **700**
  pour les boutons, `letter-spacing: var(--text-letter-spacing)`.
- Titres : `.h0` → `.h6`, interlignes **1** (h0), **1.1** (h1/h2), **1.2** (h3),
  **1.3** (h4), **1.4** (h5/h6) — échelle fluide pilotée par `--text-h*`.
- Corps : `line-height: 1.6`, `font-size: var(--text-base)`.
- Petites étiquettes : capitales, graisse 600-700, interlettre large (0,08-0,12 em),
  11-12 px (« 58% OFF », « Shop by Goal », kickers).
- Prix : graisse 700, prix barré en gris (`line-through`), écart de 8 px.
- Titres de section : casse normale, très gras, interlettre légèrement négative,
  centrés au-dessus des grilles.

## 3. Layout par type de bloc

| Bloc référence | Structure | Comportement |
| --- | --- | --- |
| Bandeau d'annonce | bande pleine encre, texte 11-12 px capitales centré | défile avec la page (pas collant) |
| En-tête | 2 niveaux : barre de nav (logo à gauche, liens au centre, icônes à droite), menus déroulants | **collant**, filet 1 px, fond opaque dès le défilement |
| Hero | image plein cadre, hauteur ~ 70-85 vh, texte superposé centré, 1 CTA pilule, badges « note / avis » | image `object-fit: cover`, overlay, pas de parallaxe |
| Bandeau de preuve sociale | avatars ronds 40 px + nom + rôle, défilement horizontal continu | marquee, pause au survol |
| Grille catalogue | titre centré + rangée d'onglets pilules + grille 4 colonnes | onglets = filtres, actif = encre pleine |
| Carte produit | média ratio ~1:1 sur fond gris clair, badge promo en haut à gauche (12-16 px du bord), cœur en haut à droite, puis note ★, titre 15-16 px, prix gras + barré, CTA pleine largeur | survol : léger zoom du média, filet plus contrasté ; pas de translation |
| Bloc éditorial image/texte | 2 colonnes 50/50, texte centré verticalement, image plein bord | passe en 1 colonne < 1000 px, image d'abord |
| Avis | carrousel de cartes, étoiles, citation, auteur | flèches rondes 48 px |
| FAQ | accordéon pleine largeur séparé par filets 1 px, chevron rond 24 px qui pivote | un seul panneau ouvert |
| Newsletter / CTA final | bande pleine, titre court, champ + bouton pilule | — |
| Pied de page | 4-5 colonnes de liens, séparateur, réseaux, mentions légales, paiements | fond encre ou gris clair |

## 4. Composants

**Boutons** (valeurs exactes du CSS) :

```css
.button {
  border-radius: var(--rounded-button);   /* pilule */
  font-family: Inter; font-weight: 700;
  font-size: 14px;                        /* .button--sm, mobile */
  padding: 10px 20px;                     /* mobile */
  transition: background-color .15s ease-in-out,
              color .15s ease-in-out,
              box-shadow .15s ease-in-out;
}
@media (min-width: 700px) {
  .button { padding: 12px 24px; font-size: 15px; }
  .button--lg { padding: 14px 32px; font-size: 16px; }
  .button--xl { padding: 17px 40px; }
}
.button--outline { background: none; box-shadow: inset 0 0 0 2px; }
```

- États : `:hover` couleur plus dense, `:active` idem, `:disabled` opacité .5,
  focus visible = anneau 2 px décalé (`:focus-visible`), jamais `outline: none` nu.
- Bouton circulaire : 48 px (sm 40, lg 56), icône centrée, transition .15 s.
- Flèche animée : chevron 2 px + trait, `transform .2s ease-in-out` au survol du groupe.

**Cartes** : rayon 12-16 px, filet 1 px, aucun fond d'ombre, média en débord
(le badge est positionné à 12/16 px du bord), contenu padding 16-20 px.

**Champs** : mêmes rayons que les cartes, filet 1 px, hauteur ≥ 48 px,
label au-dessus en 12 px, focus = filet plus contrasté + anneau.

**Onglets / filtres** : rangée de pilules, inactive = filet seul, active = fond
encre + texte blanc, `transition .15s`.

## 5. Interactions et mouvement

- Courbes : `ease-in-out` / `ease-in`, durées **0,15 s** (couleurs, boutons) et
  **0,2 s** (flèches, chevrons, images).
- Aucune animation d'apparition au scroll (pas de fade/slide/parallaxe).
- Le seul « effet » est le **zoom d'image** au survol de carte (scale ~1.03,
  0,2 s) et le pivot du chevron d'accordéon (180°).
- `prefers-reduced-motion: reduce` : transitions neutralisées (`0s`).
- Survols uniquement `@media (pointer: fine)`.

> Conséquence pour nous : les nombreuses animations d'apparition déjà présentes
> (`Reveal`, `ProReveal`, reflets, pulsations) sont **désactivées par la peau**
> pour se rapprocher de la sobriété de la référence (règle « pas d'effets gadget »).
