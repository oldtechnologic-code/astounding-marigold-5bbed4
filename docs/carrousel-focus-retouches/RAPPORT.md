# Retouches du carrousel « Notre flotte » — 375 px

Trois retouches de présentation sur le carrousel à focus central
(`FleetFocusCarousel`). Aucune autre modification : données, prix,
traductions, réservation et autres sections sont inchangés.

La vérification se fait sur la **flotte réelle** rapatriée dans `fleet-real/`
(11 véhicules de la base de production, dont 6 disponibles avec leur photo) —
la base Supabase n'est pas joignable depuis le bac à sable. Les photos sont
posées par **identifiant de véhicule** (jamais par position) et servies depuis
`public/fleet-real/`.

## 1. Cadrage — champ focal par véhicule

`OBJECT_POSITION` était **vide** : toutes les photos tombaient sur le repli
`50% 62%`, qui rognait l'avant des véhicules placés à droite de l'image
(cas signalé : calandre et plaque de la Peugeot 208 coupées au bord droit).

Le champ focal `'x% y%'` est appliqué tel quel en `object-position` (le
navigateur recalcule le cadrage à chaque largeur). Clé « Marque Modèle »
normalisée (minuscules, accents retirés, espaces multiples réduits) : la base
porte des libellés à espaces parasites (« PEUGEOT  208 », « Tucson  »).

| Marque Modèle | Focale | Photo réelle | Effet |
| --- | --- | --- | --- |
| HYUNDAI Tucson | `38% 58%` | `tucson.jpg` | avant + calandre entiers, véhicule recentré |
| PEUGEOT 308 | `34% 55%` | `peugeot-308.jpg` | moitié avant (roue, capot) — voir limite ci-dessous |
| **PEUGEOT 208** | `62% 55%` | `peugeot-208-2024.jpg`, `peugeot-208-2026.jpg` | **calandre ET plaque entières**, avant au centre |
| SEAT ATECA | `40% 58%` | `seat-ateca-2025.jpg`, `seat-ateca-2026.jpg` | avant + calandre entiers, véhicule recentré |
| *tout autre véhicule* | `50% 62%` | — | repli documenté |

Mesuré à 375 px : les deux clichés de 208 passent de la plaque tronquée
(`8792…` coupé au bord droit) à la plaque **entière et centrée**, avec de
l'air autour de l'avant.

### Limite à connaître — Peugeot 308

Le cliché de la flotte est un **profil complet** : le véhicule occupe toute la
largeur de l'image et « l'avant » n'est pas un sujet isolable. En fenêtre
portrait 3:4, **aucun cadrage ne peut montrer la voiture entière** sans
écraser l'image (ce que la consigne interdit : pas de déformation — le code
n'utilise que `object-fit: cover`). La valeur retenue (`34% 55%`) montre la
moitié avant, la plus identifiable ; **un cliché de trois-quarts avant serait
nécessaire** pour un cadrage idéal, comme sur les autres véhicules.

Aucune déformation n'est introduite nulle part : uniquement `object-fit: cover`
et un déplacement de la fenêtre de recadrage.

## 2. Voisines plus visibles

- `--fleet-slide-w` : `clamp(236px, 64vw, 300px)` → **`clamp(224px, 58vw, 290px)`**
  (224 px à 375 px) ; `sizes` de l'image suivi (`58vw`).
- Flèches : 44 px → **40 px**, retrait 10 px → **8 px** du bord (palier
  bureau ≥ 1240 px hors conteneur inchangé).

| Mesure à 375 px | Avant | Après |
| --- | --- | --- |
| Largeur de slide (active) | 240 px | **224 px** |
| Part de voisine dans le cadre | 55,5 px (~14 %) | **63,5 px (~17 %)** |
| Flèches | 44 px à 10 px du bord | **40 px à 8 px du bord** |

## 3. Espacement avant la section suivante

| Palier | Avant | Après |
| --- | --- | --- |
| 375 px | 28 px | **48 px** |
| 768 px | 32 px | **64 px** |
| 1440 px | 40 px | **64 px** |

Marge basse des indicateurs (20 px au mobile, 64 px ≥ 640 px) et
`padding-block-end: 0` de la section dès 640 px pour que la cible soit
exacte ; identique pour la ligne de progression (> 8 véhicules).

## Captures et mesures

- `before/`, `after/` — **375 px FR et AR** (`375-{fr,ar}-chargement.png`),
  cas Peugeot 208 (`375-fr-peugeot-208.png`) et `after/375-fr-vehicule-1..6.png`
  (un cliché par véhicule réel, focale mesurée dans `after-vehicules.json`).
- Mesures DOM : `_mesures-before.json`, `_mesures-after.json`.
- Outillage : `scripts/test/fleet-tweaks-{shots,vehicles}.mjs` ; la page de
  vérification `/fleet-test?source=real` (jamais servie hors `FLEET_TEST=on`)
  sert la flotte réelle et ses photos.

## Notes de vérification

- `npx tsc --noEmit` : aucun diagnostic.
- Les captures n'acceptent que des **photos réellement chargées**
  (`naturalWidth > 0`) : l'optimiseur d'images de `next dev` est instable en
  rafale dans le bac à sable et faisait tomber certaines photos sur la tuile
  de repli (phénomène de bac à sable, sans lien avec les retouches).
- `npm run build` ne peut pas aboutir **dans le bac à sable** : `next/font` ne
  joint pas Google Fonts (réseau restreint) et la garde `BUILD_DB_UNREACHABLE`
  de `next.config.mjs` refuse un build sans base — deux comportements
  antérieurs, sans rapport avec ces retouches.
