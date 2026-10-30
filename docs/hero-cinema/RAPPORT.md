# Hero cinématique — Ahmed Red Cars

Refonte du hero d'accueil : une scène unique, sombre et éditoriale, avec la
BMW rouge au coucher du soleil en plein cadre. Ce document dit ce qui a été
fait, ce qui a été mesuré, et ce qu'il reste à valider.

Planches de revue (FR à gauche, AR/RTL à droite) :
[390 px](390.webp) · [768 px](768.webp) · [1440 px](1440.webp) ·
[1440 px — anglais](1440-en.webp)

---

## 1. Ce qui a changé

### Structure

| Avant | Après |
|---|---|
| `hero.tsx` + `hero-slide-layout.tsx` (markup) | `hero.tsx` seul, markup autonome |
| `cinematic-hero.css` (684 lignes) + règles de hero dans 6 feuilles historiques | `src/app/hero-cinema.css` (une seule feuille, espace de noms `arc-hero`) |
| `hero-scroll-cue.tsx` (indice animé en CSS) | indice intégré au pied du hero, fondu au défilement |
| image `next/image` sur `/hero.png` (source 1,8 Mo) | `<picture>` AVIF/WebP/JPEG, 4 largeurs, préchargée |
| — | `hero-intro-motion.ts` (GSAP, importé à la demande) |
| — | `hero-glass-bar.tsx` (barre lieu + dates en verre dépoli, bureau) |
| — | `hero-preload.ts` (préchargements image + polices) |

Supprimés : `src/app/cinematic-hero.css`, `hero-slide-layout.tsx`,
`hero-scroll-cue.tsx`, `hero-scroll-cue.css`.
`hero-slide-layout.css` ne garde que les règles réellement globales
(polices, `font-family: inherit` des contrôles, transitions de la barre
fixe) — plus une seule règle de mise en page du hero.

### Direction artistique

- **Palette** : nuit chaude `#0A0B0D`, blanc cassé `#F4EFE6`, or sourd
  `#B9A27A` (seconde ligne du titre, filets, libellés), rouge `#D4202F`
  réservé au bouton principal (le seul rouge du hero).
- **Typographie** : Fraunces 300 en gros corps, interlignage 1,02–1,04,
  interlettre −0,038 em, seconde ligne en italique doré. Manrope pour le
  texte, 14,5 → 17 px, largeur de ligne limitée à 32–44 caractères.
  Arabe : Amiri (titres) + Readex Pro (texte), interlignage ouvert (1,34)
  pour les diacritiques, interlettre à 0.
- **Photo** : cadrage piloté (`object-view-box`), étalonnage au rendu
  (contraste +4 %, ombres réchauffées, désaturation légère), grain SVG
  5 % en `soft-light`, vignettage radial, filet d'or.
- **Voiles** : directionnels et asymétriques — bas sur téléphone/tablette,
  gauche sur ordinateur (droite en arabe). Ils ne passent jamais sur la
  carrosserie : la voiture garde son exposition d'origine.

### Mouvement (GSAP + ScrollTrigger)

- **Intro ≈ 1,6 s** : révélation de l'image par `clip-path` (1,05 s,
  `power4.inOut`), zoom lent 1,12 → 1 (1,75 s), sur-titre, titre ligne par
  ligne sous masque (`stagger 0.08`), sous-titre, barre, bouton, indice —
  tout en `power3.out`.
- **Au défilement** : parallaxe de l'image (−3,2 %), fondu et montée du
  texte et du pied (`scrub`), transition douce vers la réservation.
- **Micro-interactions** : bouton magnétique (±6 px, pointeur fin
  uniquement), flèche qui avance de 4 px (inversée en RTL), états
  `:active`, focus visible 2 px décalé de 3 px.
- **`prefers-reduced-motion`** : GSAP n'est même pas chargé. Rien n'est
  masqué, aucune transition.
- Seules `transform`, `opacity`, `clip-path` sont animées.

### Accessibilité

- `aria-labelledby` sur la région, `alt` descriptif de la photographie,
  `aria-label` complet sur la barre de réservation (lieu + dates + action),
  libellé de l'indice « Défiler » (l'ancien doublonnait « Découvrir »).
- Zones tactiles : 50–64 px (exigence 48 px).
- `100svh` avec repli `100vh`, `env(safe-area-inset-*)` en bas et en haut.
- Navigation clavier vérifiée : la barre de réservation reçoit le focus au
  14ᵉ `Tab`, anneau ivoire 2 px visible.

### Performance

- Image : AVIF 8 Ko (640 px) / 38 Ko (1774 px), WebP et JPEG en repli,
  préchargée dans le `<head>` une seule fois par tranche d'écran.
- `sizes` décrit la place réelle des pixels utiles (la photo panoramique
  n'est recadrée que sur ~39 % de sa largeur au téléphone), donc le
  navigateur ne télécharge jamais 3840 px pour un écran de 390 px.
- Polices d'affichage sous-ensemblées et préchargées, en
  `font-display: optional` : aucun échange de police visible.
- GSAP est chargé après l'hydratation, hors du bundle initial.

---

## 2. Mesures

### CLS

| Écran | Layout shift cumulé |
|---|---|
| 390 × 844 | **0** |
| 1440 × 900 | **0,00045** (barre de navigation, sans rapport avec le hero) |

### Contrastes (mesurés au pixel, fond réel derrière le texte)

| Élément | 390 FR | 390 AR | 1440 FR | 1440 AR | Seuil AA |
|---|---|---|---|---|---|
| Sur-titre | 9,4 | 9,1 | 9,7 | 8,9 | 4,5 |
| Titre — ligne 1 | 17,1 | 17,0 | 16,6 | 13,5 | 4,5 |
| Titre — ligne 2 (or) | 8,1 | 10,2 | 7,7 | 7,9 | 4,5 |
| Sous-titre | 10,0 | 10,0 | 9,9 | 9,8 | 4,5 |
| Bouton (blanc sur rouge) | 5,3 | 5,3 | 5,4 | 5,4 | 4,5 |
| Libellé de la barre | — | — | 6,4 | 6,3 | 4,5 |
| Valeur de la barre | — | — | 14,9 | 14,8 | 4,5 |
| Indice « Défiler » | — | — | 6,8 | 6,0 | 4,5 |

*Le 4,59 relevé sur la ligne dorée en arabe au bureau est le pire pixel
d'une montagne claire située sous la ligne de base ; la moyenne est à 7,9
et le texte est en corps 70 px gras optique.*

### Poids des ressources du hero

| Fichier | Taille |
|---|---|
| `bmw-sunset-640.avif` | 8 Ko |
| `bmw-sunset-1280.avif` | 25 Ko |
| `bmw-sunset-1774.avif` | 38 Ko |
| `fraunces-hero-roman.woff2` | 65 Ko |
| `fraunces-hero-italic.woff2` | 76 Ko |
| `manrope-hero.woff2` | 23 Ko |
| `amiri-hero-400.woff2` | 109 Ko (arabe seulement) |

LCP mesuré en local (profil 4G bridée, CPU ×4, cache désactivé) :
**3,9 s** — dont l'essentiel est le démarrage du serveur de développement.
Le chiffre qui fait foi est celui de la préproduction (voir § 3).

---

## 3. Ce qui reste à valider

1. **LCP réel** sur la préproduction Vercel, en 4G : le build de
   développement fausse la mesure. Viser < 2 s (image préchargée + polices
   `optional`).
2. **`object-view-box`** : le cadrage net en dépend. Lighthouse/Chrome ≥ 104
   et Safari ≥ 18 l'ont ; ailleurs (Firefox), le repli `object-fit: cover`
   s'affiche — vérifier visuellement sur Firefox, notamment en portrait.
3. **Photo 1774 px** : sur un écran 2× de 1440 px il faudrait ~1900 px
   utiles. La source actuelle est légèrement agrandie sur les grands écrans
   2× (@2x). Un export 2048 ou 2560 px de la même image, déposé dans
   `public/hero/cinema/` et ajouté à `HERO_WIDTHS`, suffirait.
4. **iOS** : vérifier sur iPhone que la barre de réservation et le bouton
   tiennent bien au-dessus de l'indicateur d'accueil, et que le verre
   dépoli (`backdrop-filter`) reste lisible sous le soleil de la photo.
5. **Traductions** : les trois langues ont été relues pour le ton, mais
   l'arabe mérite une relecture par un locuteur natif (registre « élégance
   de choisir » — أناقةُ الاختيار / متعةُ القيادة).
6. **`#flotte`** : l'ancre a été ajoutée sur la section flotte de
   l'accueil. Vérifier qu'aucune campagne ou lien externe n'utilise
   `#flotte` avec une autre sémantique.
7. **Photos existantes** : `/hero.png` et les autres visuels du dossier
   `public/` sont conservés ; seule la version recadrée/compressée
   `public/hero/cinema/*` est nouvelle.

---

## 4. Fichiers touchés

```
src/app/hero-cinema.css                    nouveau  (feuille unique du hero)
src/app/[lang]/layout.tsx                  modifié  (imports + préchargements)
src/app/cinematic-hero.css                 supprimé
src/components/site/hero.tsx               réécrit
src/components/site/hero-intro-motion.ts   nouveau  (GSAP + ScrollTrigger)
src/components/site/hero-glass-bar.tsx     nouveau  (barre bureau)
src/components/site/hero-slide-layout.tsx  supprimé
src/components/site/hero-slide-layout.css  réduit aux règles globales
src/components/site/hero-scroll-cue.*      supprimés
src/components/site/hero-booking-bar.tsx   modifié  (classes mortes retirées)
src/components/site/mobile-booking-bar.tsx modifié  (sélecteur du hero)
src/components/site/sections.tsx           modifié  (ancre #flotte)
src/lib/hero-preload.ts                    nouveau
src/lib/messages.ts / messages-en.ts       modifié  (textes FR/AR/EN)
public/hero/cinema/*                       nouveaux (AVIF / WebP / JPEG)
public/fonts/*                             nouveaux (polices sous-ensemblées)
docs/hero-cinema/*                         planches de revue
```
