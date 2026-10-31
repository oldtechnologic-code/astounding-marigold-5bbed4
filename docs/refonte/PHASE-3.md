# Phase 3 — Flotte et fiche véhicule

Captures : `docs/refonte/phase-3/` (390 et 1440, FR et AR). Avant : `docs/refonte/avant/`.

> **Correctif appliqué avant la phase 4** — galerie 1 à N photos, rythme de
> grille garanti sans orphelin, similaires en défilement horizontal sur
> mobile : voir `docs/refonte/PHASE-3B.md`. Les captures de ce dossier ont été
> refaites après ce correctif.

---

## 1. Résultat en une ligne

**La flotte n'est plus un tableau de bord de filtres, c'est un parc qu'on
parcourt. La fiche n'est plus une fiche produit, c'est une photo, quatre
chiffres et un prix qui répond aux dates.**

| | Avant (phase 0) | Après |
| --- | --- | --- |
| Flotte — hauteur 1440 | 3 490 px | **3 054 px** |
| Flotte — hauteur 390 | — | 5 313 px (14 tuiles) |
| Flotte — contrôles | 5 facettes × pastilles + 3 selects + bascule liste/grille | **1 ligne d'outils + 7 boutons de catégorie chiffrés** |
| Flotte — formats de tuile | 2 densités de la même carte | **3 largeurs alternées (4/2, 3/3, 2/4)** |
| Fiche — hauteur 1440 | 1 676 px | 2 452 px *(contenu réel ajouté : galerie pleine largeur, bandeau, 3 similaires)* |
| Fiche — action mobile | aucune | **barre fixe « Réserver · WhatsApp »** |
| Fiche — prix | tarif journalier | **total calculé sur les dates choisies** |
| JS flotte | 196 kB first-load | **196 kB** (2,98 kB de page) |
| JS fiche | — | 199 kB first-load (5,8 kB de page) |

La fiche est plus haute parce qu'elle dit plus de choses : la photo occupe
maintenant 90 rem de large, le bandeau de caractéristiques est lisible, et
trois véhicules similaires existent — avant, la page s'arrêtait après le
panneau d'action.

## 2. Flotte — composition

| # | Bloc | Format | Ce qui le distingue |
| --- | --- | --- | --- |
| 1 | En-tête | titre serif + une ligne | pas de bandeau de page : le titre est la page |
| 2 | Ligne d'outils | collante sous le header | compteur réel à gauche (`role="status"`), tri natif, filtres à droite |
| 3 | Catégories | bande défilante, 44 px | **effectif réel** sur chaque bouton (« SUV 3 »), remonte bord à bord |
| 4 | Filtres secondaires | 4 champs, repliés | boîte, carburant, places, tarif max — mêmes valeurs qu'avant |
| 5 | Critères actifs | pastilles retirables | apparaissent seulement s'il y a un filtre |
| 6 | Grille | 6 colonnes, cycle 4+2 / 3+3 / 2+4 | deux rangées pleines par cycle, aucun trou |
| 7 | Note photo | une ligne | « Photos non contractuelles… » |

Supprimés de cette page : `ClientPageHeader`, `StickyPill`, les cinq facettes à
pastilles (`arc-facet` / `arc-option`), la bascule liste/grille et le
localStorage associé, `useFleetGridMotion`. Aucun autre écran ne les utilisait
(`grep` vérifié) ; le fichier `use-fleet-grid-motion.ts` est supprimé.

**Conservé à l'identique** : les états et leurs valeurs (`""` = pas de filtre,
`0` = pas de plafond), les comparaisons (`category.name`, `transmission`,
`fuelType`, `seats >= n`, `basePriceDay <= n`), les tris, la lecture de
`?categorie=` à l'ouverture (liens partagés et cartes de catégorie de
l'accueil), et le rafraîchissement live (`useLiveVehicles`).

## 3. Fiche véhicule — composition

| # | Bloc | Format | Détail |
| --- | --- | --- | --- |
| 1 | Fil d'Ariane | 12 px | Accueil › Nos véhicules › Peugeot 208 |
| 2 | Galerie | photo 16:9 pleine largeur | `priority`, sans vignettes (aucun véhicule n'a plus d'une photo) |
| 3 | Titre | serif 48 px | + catégorie · année · couleur |
| 4 | Bandeau | 4 colonnes, filets de 1 px | places, boîte, carburant, portes |
| 5 | Colonne éditoriale | 1,45 fr | description réelle, informations sur la demande, année + kilométrage |
| 6 | Panneau | 1 fr, collant | prix TTC, remise 7 jours, **dates → total**, réserver, WhatsApp |
| 7 | Barre fixe | mobile uniquement | total + « 3 jours » · Réserver · WhatsApp |
| 8 | Similaires | 3 tuiles | même catégorie d'abord, puis tarif le plus proche, réservables en premier |

**Prix daté.** Les deux champs de date alimentent le moteur de tarif existant
(`computeBookingPrice`) : le total affiché est le même que celui du tunnel de
réservation, remise de 10 % dès 7 jours comprise. Le lien « Réserver » transmet
`?start=&end=`, que la page `/reservation/[slug]` accepte déjà. Les dates
choisies dans le widget de la page d'accueil sont reprises via
`readBookingDates()` et renvoyées par `rememberBookingDates()` — aucune date
inventée, aucun prix écrit à la main.

**Bagages.** Le modèle de données ne contient **aucun champ bagages**
(`PublicVehicle` : places, portes, année, kilométrage, carburant, boîte). Le
bandeau affiche donc les quatre données réelles disponibles et n'invente pas de
volume de coffre. À ajouter côté base si la donnée devient disponible.

**WhatsApp.** Le numéro vient de l'agence (`getAgency()`, champ `phone`), pas
d'une constante : si aucun numéro joignable n'est publié, le bouton n'est pas
rendu — il n'y a jamais de lien mort.

## 4. Contrastes mesurés

Méthode : `getComputedStyle` sur les nœuds, fond réel remonté jusqu'à la
première surface opaque ; pour les tuiles, échantillonnage des pixels du
bandeau texte (P95 de luminance) puisque le fond est une photo.

| Élément | Flotte 1440 FR | Flotte 390 FR | Fiche 1440 FR |
| --- | --- | --- | --- |
| Titre de page | 18,4:1 | 18,4:1 | 18,4:1 |
| Chapeau / texte courant | 6,2:1 | 6,2:1 | 6,2:1 |
| Compteur « 14 véhicules » | 6,2:1 | 6,2:1 | — |
| Bouton de tri / catégorie | 19,0 / 17,6:1 | 19,0 / 17,6:1 | — |
| Nom de véhicule (sur photo) | ≥ 12:1 | ≥ 12:1 | ≥ 12:1 |
| Méta + prix (sur photo) | ≥ 7,8:1 | ≥ 7,8:1 | ≥ 7,8:1 |
| Libellé de caractéristique | — | — | 6,2:1 |
| Valeur de caractéristique | — | — | 18,4:1 |
| Total | — | — | 19,0:1 |
| CTA rouge (blanc sur #D4202F) | — | — | 5,2:1 |

Le fond des tuiles sans photo a une luminance de 10–21/255 (≥ 17:1 avec le
texte) ; sur les trois tuiles photo, le voile bas culmine à 84/255 au P95, soit
encore 7,8:1. Aucun texte n'est posé sur une zone claire d'image.

## 5. Mise en page, cibles, mouvement

- **Aucun débordement horizontal** : `scrollWidth − innerWidth = 0` sur les
  six pages mesurées (FR et AR, 390 et 1440). La bande de catégories défile
  dans son propre conteneur (`overflow-x: auto`, marges négatives contrôlées),
  elle ne pousse pas la page.
- **Cibles** : tri et filtres 44 px, boutons de catégorie 44 px, champs de
  filtre 44 px, champs de date 44 px, bouton WhatsApp 44 px, CTA du panneau
  48 px. La tuile entière est le lien (≈ 350 × 260 px).
- **CLS** : 0,0011 (flotte 390), 0,0012 (flotte 1440), 0,0009 (fiche 390),
  0,0000 (fiche 1440), 0,0028 (flotte AR 390), 0,0013 (fiche AR 390).
  Toutes les images sont en `fill` dans un cadre à ratio fixe ; les rangées de
  la grille ont une hauteur explicite, donc aucune photo ne déplace le texte.
- **Focus** : anneau de 2 px, offset 2 px, sur catégories, tri, tuiles, champs
  de date, CTA et WhatsApp (vérifié via `Emulation.setFocusEmulationEnabled` —
  `:focus-visible` actif et `outline: solid 2px` sur chaque cible testée). La
  navigation clavier par `Tab` n'a pas pu être mesurée dans le navigateur
  headless de l'atelier (le focus reste sur `BODY` y compris sur l'accueil) :
  à recontrôler en phase 6 dans un navigateur réel.
- **Mouvement** : seules `transform` et `opacity` bougent (voile au survol,
  agrandissement d'image à 1,04, translation de la barre fixe). Bloc
  `prefers-reduced-motion` : transitions neutralisées et zoom de photo annulé.
- **Barre fixe mobile** : masquée dès que le pied de page entre à l'écran
  (`IntersectionObserver` sur `.aft`), pour ne jamais recouvrir les liens
  légaux.
- **RTL** : le bandeau de caractéristiques, la tuile et le panneau sont
  mirroirés par les propriétés logiques (`inset-inline-*`, `border-inline-start`) ;
  les photos de voiture ne sont **jamais** retournées.

## 6. Photos — état réel et à fournir

Les 14 véhicules de la base ont `imageUrl: null`. Trois photos de modèle
existent dans le dépôt (`public/fleet-real/`) et servent uniquement en repli
pour Peugeot 208, Peugeot 308 et Hyundai Tucson (`src/lib/model-photo.ts`).
Les 11 autres tuiles sont typographiques : plaque encre + emblème de marque en
or à 62 %, aucune image inventée.

Vues manquantes, par véhicule (3/4 avant, profil, arrière, intérieur, détail) :

| Véhicule | Aujourd'hui | À fournir |
| --- | --- | --- |
| Dacia Logan 2023 | aucune | 5 vues |
| Dacia Sandero 2022 | aucune | 5 vues |
| Renault Clio 5 2024 | aucune | 5 vues |
| Hyundai i10 2023 | aucune | 5 vues |
| Volkswagen Polo 2023 | aucune | 5 vues |
| Renault Mégane 2023 | aucune | 5 vues |
| Kia Sportage 2023 | aucune | 5 vues |
| Dacia Duster 2023 | aucune | 5 vues |
| Mercedes-Benz Classe C 2024 | aucune | 5 vues |
| BMW Série 3 2023 | aucune | 5 vues |
| Renault Kangoo 2022 | aucune | 5 vues |
| Peugeot 208 2024 | photo de modèle (3/4 avant) | 4 vues (profil, arrière, intérieur, détail) |
| Peugeot 308 2024 | photo de modèle (3/4 avant) | 4 vues |
| Hyundai Tucson 2024 | photo de modèle (3/4 avant) | 4 vues |

Total : **67 vues**. La galerie ne rend les vignettes que si un véhicule a
plusieurs photos : le jour où elles arrivent, la fiche les affiche sans
changement de code.

## 7. Analytics

Deux placements ajoutés à `CtaPlacement` : `fleet` et `vehicle`.

| Événement | Placement | `value` |
| --- | --- | --- |
| `cta_vehicle` | `fleet` / `vehicle` (similaires) | tarif journalier |
| `cta_book` | `vehicle` (panneau et barre fixe) | tarif journalier |
| `cta_whatsapp` | `vehicle` | nom du véhicule |

## 8. Contenu

Aucun prix, aucune remise, aucun avis, aucun chiffre n'a été écrit à la main :

- effectifs de catégories : comptés sur les véhicules reçus ;
- total : `computeBookingPrice` (moteur du tunnel) ;
- remise : `category.discountedDailyRate`, fournie par le serveur ;
- similaires : véhicules de la flotte, jamais le véhicule courant ;
- textes : dictionnaires FR/AR/EN (`fleet.countMany|countOne|seeVehicle|photoNote`,
  `vehicleDetail.yourDates|forDays|total|totalHint|similar|whatsapp|photoPending`).

## 9. Fichiers

Créés :
`src/app/fleet-2026.css` (~1 100 lignes, préfixes `fg-` et `vdp-`),
`src/components/site/fleet-tile.tsx`.

Réécrits :
`src/components/site/fleet-explorer.tsx`,
`src/components/site/vehicle-detail-client.tsx`,
`src/app/[lang]/vehicules/page.tsx`,
`src/app/[lang]/vehicules/[slug]/page.tsx`.

Modifiés :
`src/components/site/tracked-link.tsx` (placements),
`src/lib/messages.ts`, `src/lib/messages-en.ts` (clés FR/AR/EN).

Supprimé : `src/components/site/use-fleet-grid-motion.ts` (devenu inutilisé).

`npx tsc --noEmit` : 0 erreur. `next build` : succès (EXIT=0).

## 10. À valider

1. La grille alternée 4+2 / 3+3 / 2+4 vous convient-elle, ou faut-il un rythme
   plus régulier (6 tuiles égales) ?
2. La fiche passe-t-elle devant « similaires » ou faut-il le remonter au-dessus
   des informations sur la demande sur mobile ?
3. Le bandeau de caractéristiques doit-il inclure les bagages (nécessite un
   champ en base) ?
4. Faut-il rendre les vignettes de galerie dès maintenant, avec une seule
   photo par véhicule ?
5. La barre fixe mobile doit-elle aussi porter les dates (elle n'affiche
   aujourd'hui que le total des dates du panneau) ?

**Prochaine étape (phase 4)** : réservation et contact — trois étapes maximum,
récapitulatif collant, total MAD sans frais cachés, repli WhatsApp.
