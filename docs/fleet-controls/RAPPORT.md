# Carrousel « Nos véhicules » — commandes retouchées

Vérification du 2026-10-18, harnais `scripts/test/fleet-controls-check.mjs`
(85 contrôles DOM : géométrie, couleurs, états, ARIA, RTL, mouvement réduit,
périmètre) lancé contre `DEMO_MODE=true FLEET_TEST=on npm run dev`.
Mesures brutes et résultats : `after/_report.json`. Captures : `after/*.png`.

## Ce qui a changé (section « Nos véhicules » uniquement)

1. **Flèches** — les deux cercles blancs à ombre de part et d'autre de la
   pagination sont remplacés par deux boutons ronds de 40 × 40 px dans
   l'en-tête, au bout de la rangée « Nos véhicules » (à droite en LTR, à
   gauche en RTL), écart de 10 px. Fond transparent, filet 1 px
   `rgba(15, 27, 45, 0.14)`, aucune ombre ; flèche SVG 18 px, trait 1,5 px,
   bouts arrondis, `--surface-navy`. Cible tactile de 44 px portée par un
   pseudo-élément (la boîte visible reste de 40 px, 6 px de vide entre les
   deux cibles). Appui / survol : fond `--surface-navy`, flèche blanche,
   150 ms. `focus-visible` : anneau 2 px bleu nuit, décalage 2 px. Carrousel
   non infini : bouton désactivé et à 35 % d'opacité aux extrémités
   (comportement précédent conservé). Swipe et scroll-snap inchangés.
2. **Progression** — tirets (rouge actif + gris) et compteur « 02 / 07 »
   supprimés. Sous la rangée prix + « Réserver », à 26 px : numéro courant,
   ligne de 2 px (`rgba(15, 27, 45, 0.10)`, longueur flexible), total ;
   écart de 14 px, numéros 13 px tabulaires (courant `--surface-navy` 500,
   total `--text-muted-on-light`). Segment bleu nuit de `100 / n` % posé en
   JSX depuis les DONNÉES, peint sur `scrollLeft` frame par frame
   (`translateX` en % de sa propre largeur) : suivi du doigt en temps réel,
   aucun ressaut (le carrousel ne boucle pas). Rangée décorative
   (`aria-hidden`) sauf le numéro courant, dans une région
   `aria-live="polite"` annonçant le libellé traduit
   (`a11y.vehicleNOf` : « Véhicule 2 sur 7 » / « السيارة 2 من 7 » /
   « Vehicle 2 of 7 »). En RTL la ligne se remplit de droite à gauche.
3. **« Voir toute la flotte »** — pilule (999 px) de 48 px, pleine largeur du
   conteneur, fond blanc, texte #0a0a0a 16 px / 500 sans majuscules, flèche
   fine 18 px / trait 1,5 px à 10 px du texte, groupe centré ; filet 1 px
   `rgba(15, 27, 45, 0.14)` + ombre `0 1px 2px rgba(15, 27, 45, 0.05)`.
   Appui (et survol pointeur fin) : fond #F4F4F2, flèche +3 px, 150 ms.
   `focus-visible` : anneau 2 px bleu nuit. Style porté par la seule classe
   `.fleet-all-pill` : le CTA homonyme de « Vos trajets en famille » reste
   en `.btn-secondary`. En RTL la flèche passe à gauche et pointe à gauche.
4. **« Réserver »** du carrousel en pilule : 999 px, 48 px, fond #0a0a0a et
   texte blanc 16 px / 500 ; même lien vers la fiche. Portée
   `.fleet-focus .fleet-slide__cta` : la « Voiture du mois » garde son bouton.
5. **Réassurance** « Annulation gratuite jusqu'à 24 h · Sans carte de crédit » :
   elle ÉTAIT encore rendue sous le « Réserver » du carrousel — retirée de ce
   carrousel seul. La « Voiture du mois » (car-of-month.tsx) la conserve.

## Valeurs retenues

| Élément | Valeur |
| --- | --- |
| Flèches | 40 × 40 px, rayon 999 px, filet 1 px `rgba(15,27,45,.14)`, icône 18 px / 1,5 px |
| Cible tactile | 44 × 44 px (pseudo-élément centré) |
| Écart entre flèches | 10 px |
| États flèches | appui/survol → `--surface-navy` + blanc, 150 ms ; désactivé 35 % |
| Progression | 26 px sous prix + Réserver ; écart 14 px ; numéros 13 px tabulaires |
| Ligne | 2 px, `rgba(15,27,45,.10)` ; segment `--surface-navy`, `100 / n` % |
| CTA flotte | 48 px, rayon 999 px, fond blanc, filet 1 px, ombre `0 1px 2px rgba(15,27,45,.05)` |
| Texte CTA | #0a0a0a, 16 px, 500, letter-spacing 0 ; flèche 18 px / 1,5 px, écart 10 px |
| Appui CTA | #F4F4F2 + flèche +3 px, 150 ms |
| Anneaux focus | 2 px `--surface-navy`, offset 2 px |
| « Réserver » | 48 px, rayon 999 px, #0a0a0a, blanc 16 px / 500 |

## Contrastes mesurés (fond blanc, sauf mention)

- flèche navy : 17,28:1 (icônes ≥ 3:1 ✓) — blanc sur navy à l'appui : 17,28:1 ;
- numéro courant navy : 17,28:1 ; total #646462 : 5,93:1 (AA ✓) ;
- texte du CTA #0a0a0a : 19,80:1 ; « Réserver » blanc sur #0a0a0a : 19,80:1.

## Testé / non testé

Testé (harnais, 85 contrôles OK) : géométrie et couleurs des cinq blocs,
états appui / désactivé / focus-visible (vrai TAB), cible tactile 44 px par
`elementFromPoint`, position du segment à chaque index + suivi continu
(≥ 18 positions intermédiaires pendant un défilement), extrémités
désactivées à 35 %, stabilité de mise en page au changement de voiture
(repères relatifs au haut de section), RTL complet (flèches inversées à
gauche du titre, progression droite→gauche, flèche du CTA à gauche, libellés
arabes), `prefers-reduced-motion` (transitions à 0 s, piste instantanée),
périmètre (Voiture du mois, CTA famille, pastilles photos, cartes), aucune
erreur console.

NON testé ici : le survol réel (le Chrome headless du bac à sable déclare
`hover: none` — la règle est vérifiée dans les feuilles de style, sous
`@media (hover: hover) and (pointer: fine)`, et le retour visuel est mesuré
sur l'appui) ; lecteurs d'écran réels (l'ARIA est vérifié dans le DOM) ;
iOS/Safari réels.
