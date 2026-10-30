# Phase 2 — Accueil

Captures : `docs/refonte/phase-2/` (390 et 1440, FR et AR). Avant : `docs/refonte/avant/`.

---

## 1. Résultat en une ligne

**16 blocs → 7 sections + la barre de réservation mobile. 12 949 px → 5 828 px.
18 titres de niveau 2 → 8. JS de la page : 17,1 → 3,42 kB.**

| | Avant | Après |
| --- | --- | --- |
| Hauteur desktop | 12 949 px | **5 828 px** (−55 %) |
| Blocs | 16 | **7** |
| Blocs sans photo | 9 | **3** |
| Titres H2 | 18 | **8** |
| JS spécifique à la page | 17,1 kB | **3,42 kB** |
| Carrousels de véhicules | 3 (sélection, showroom, voiture du mois) | **1** |

## 2. Composition

| # | Section | Format | Ce qui la distingue |
| --- | --- | --- | --- |
| 1 | Hero | 100svh, photo plein cadre | un seul CTA rouge, barre de réservation en verre |
| 2 | Outils | ligne de 4, séparateurs de 1 px | aucune icône dans un cercle décoratif : c'est un raccourci, pas une décoration |
| 3 | Catégories | cartes 2,4:1 | nom en serif + **effectif réel** (« 3 véhicules »), utilitaire sans photo |
| 4 | Sélection | grille 6 colonnes, formats alternés | deux grandes tuiles 16:11 encadrant deux portraits 3:4 |
| 5 | Pourquoi nous | asymétrique 58/42 | une grande photo de flotte + trois faits, sans cartes |
| 6 | Réserver | bandeau encre, pleine largeur | numérotation éditoriale (01 02 03) + prix d'appel réel |
| 7 | Avis | — | **masquée** : aucun profil vérifié (`REVIEW_PROFILES` à `null`) |
| 8 | Agence | coordonnées + carte | adresse, téléphone, e-mail, livraison réels |

Supprimés : barre de recherche en doublon du hero, « Des repères concrets »,
« Une voiture. Une destination. », le module chauffeur, le module pro, la FAQ
d'accueil (elle vit sur `/faq`), le CTA final en doublon, la bande de marque,
le showroom 3D et la voiture du mois. Ces contenus ne sont pas perdus : les
services vivent sur `/services`, `/aeroport` et `/location-avec-chauffeur`.

## 3. Photos — ce qui est réel, ce qui ne l'est pas

Les 14 véhicules de la base n'ont **aucune photo enregistrée**. Trois photos de
modèle existent dans le dépôt (`public/fleet-real/`) : Peugeot 208, Peugeot 308,
Hyundai Tucson. Le site les utilise **uniquement** pour ces modèles
(`src/lib/model-photo.ts`), et seulement si la base ne fournit pas d'image —
dès qu'une vraie photo est enregistrée, elle prend la place.

- Grille de sélection : 2 tuiles photo + **1 tuile de renvoi** vers la flotte
  complète (« 8 autres véhicules »). Aucun faux visuel, aucune initiale.
- Les 9 autres catégories/véhicules restent sans image : la liste complète est
  dans `docs/refonte/AUDIT.md` § 9.2 (67 vues à fournir).
- Mention « Photos non contractuelles » sous la grille.

## 4. Contrastes mesurés (fond réel, texte masqué)

| Élément | 390 FR | 390 AR | 1440 FR | 1440 AR |
| --- | --- | --- | --- | --- |
| Nom de véhicule | 16,6:1 | 15,7:1 | 16,6:1 | 16,4:1 |
| Prix | 11,4:1 | 11,4:1 | 11,3:1 | 11,3:1 |
| Catégorie · année · carburant | 9,3:1 | 8,8:1 | 10,3:1 | 9,7:1 |
| Compteur de catégorie | 9,1:1 | 9,2:1 | 9,1:1 | 9,2:1 |
| Faits « Pourquoi nous » | 6,2:1 | 6,2:1 | 6,2:1 | 6,2:1 |
| Étapes | 7,8:1 | 7,8:1 | 7,8:1 | 7,8:1 |
| Clés « Agence » | 6,2:1 | 6,2:1 | 6,2:1 | 6,2:1 |
| Libellés de la rangée d'outils | 16,7:1 | 16,7:1 | 16,7:1 | 16,7:1 |

**Minimum : 6,2:1.** Le voile des tuiles a été densifié jusqu'à 40 % de la
hauteur (contre 22 % d'abord) : le nom, le prix et la catégorie vivent dans le
tiers bas, la photo reste intacte au-dessus.

## 5. Mise en page et accessibilité

- **CLS 0,0003** (390) et **0,0005** (1440) — résidu de la navigation, pas des
  images. **7 images sur 7** ont leurs dimensions intrinsèques, **1 seule** est
  chargée en avance (le hero), les 6 autres en `lazy`.
- Cibles tactiles : outils 83 px, tuiles 269 px, catégories 150 px, liens du
  pied de page 48 px au doigt / 40 px à la souris, bouton menu 44 px.
- Ordre de tabulation naturel, `outline: 2px solid` sur chaque cible focale.
- RTL : grille, voiles et flèches miroir ; titres en Amiri, libellés en Readex
  Pro. Vérifié en 390 et 1440 (`accueil-ar-*.webp`).
- La carte de l'agence a un lien direct « Ouvrir dans Google Maps » : si
  l'iframe est bloquée, l'information reste accessible.

## 6. Analytics

`src/components/site/tracked-link.tsx` émet `cta_<action>` via Vercel Analytics
(déjà installé), avec un placement (`header`, `tools`, `selection`, `steps`,
`agency`, `footer`). Actions : `book`, `whatsapp`, `call`, `agency`, `vehicle`,
`fleet_all`, `contact`. Aucun cookie, aucune donnée personnelle ; si le script
est bloqué, l'appel échoue en silence et le lien fonctionne.

> Les liens de l'en-tête et du pied de page n'émettent pas encore d'événement :
> composants de la phase 1, ils seront instrumentés en phase 6 avec le reste.

## 7. À valider

1. **Deux photos au lieu de quatre** dans la sélection : c'est la conséquence
   directe des 67 vues manquantes. À réception des photos, la grille se remplit
   sans autre modification.
2. **Ordre de la grille** : Premium (900 MAD) en haut, puis Économique
   (250 MAD). Un tri strictement décroissant placerait Premium, SUV, Berline,
   puis Économique ; ici les modèles photographiés passent devant.
3. **Avis** : la section reste absente. Il suffit d'une note et d'une URL de
   profil Google pour qu'elle apparaisse.
4. **LCP** : mesuré à 3,6 s (390) sur le serveur de **développement**, qui
   compile à la volée ; la mesure de référence se fait en phase 6 sur un build
   de production. CLS, lui, est déjà définitif.
