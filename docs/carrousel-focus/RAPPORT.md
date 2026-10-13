# Carrousel « Notre flotte » à focus central — vérification

Le carrousel de la section d'accueil **« Notre flotte »** (`FleetShowroom`,
anciennement Embla + cartes larges) est devenu un **carrousel à focus
central** : le véhicule actif est centré et en pleine taille, ses voisins
sont réduits (×0,82), estompés (opacité 0,6) et à moitié visibles. Seules la
présentation et les interactions de cette section changent : données
véhicules, prix, traductions, logique de réservation et autres sections sont
inchangés.

## Fichiers modifiés / créés

- `src/components/site/fleet-focus-carousel.tsx` — **créé** : piste de scroll
  natif + `scroll-snap`, états `active|near|far`, compteur, flèches, pastilles
  / ligne de progression, clavier, ARIA, RTL, recentrage resize/rotation
- `src/app/fleet-focus.css` — **créé** : tous les styles du carrousel
  (importé en dernier dans `layout.tsx`)
- `src/components/site/sections.tsx` — `FleetShowroom` monte le nouveau
  composant (en-tête et « Voir toute la flotte » inchangés)
- `src/app/layout.tsx` — import de `fleet-focus.css` ; graisse 300 de Barlow
  Condensed et de Tajawal ajoutées
- `next.config.mjs` — paliers `deviceSizes` 480 et 800 px (srcset portrait)
- `src/app/premium-v2.css` — retrait des règles mortes de l'ancien carrousel
  (barre fine `.fleet-head::after`, `.fleet-dots`, `.snap-rail`)
- `scripts/test/fleet-focus-harness.mjs`, `scripts/test/fleet-focus-shots.mjs`
  — outillage de capture et de vérification (96 checks)

## Mesures (navigateur, getComputedStyle / geometry)

| Critère | Attendu | Mesuré |
| --- | --- | --- |
| Slide mobile (375 px) | `clamp(236px, 64vw, 300px)` | 240 px, gap 12 px, padding latéral `calc(50% - slide/2)` |
| Slide ≥ 900 px | 380 px, 3 visibles, conteneur ≤ 1100 | 380 px, piste 1100 px, 3 slides visibles |
| Snap | `x mandatory` / `align center` | `x mandatory` / `center` |
| Barre de défilement | masquée | masquée (WebKit + Firefox + `scrollbar-width`) |
| États | active 1/1, near 0,82/0,6, far opacité 0 | `[[0,near,.82,.6],[1,active,1,1],[2,near,.82,.6],[3,far,.82,0]]` |
| Transitions | 450 ms `cubic-bezier(.3,.7,.2,1)`, transform/opacity seulement | oui (transform, opacity) |
| Photo | ratio 3:4, rayon 22 px, `object-fit: cover` | ratio 0,75, rayon 22 px, `cover`, `object-position` 50 % 62 % |
| Dégradé photo | noir 0,55 → transparent sur 55 % | oui (bas de la photo) |
| Détails hors active | `opacity 0`, `visibility hidden`, `tabindex -1`, `aria-hidden`, hauteur conservée | oui ; hauteurs 463/463/463/463 px stables quand l'active change |
| Compteur | « 02/10 » au chargement, synchrone au scroll, LTR en AR | oui (02/10 au chargement FR et AR ; `dir="ltr"`) |
| Flèches | 44 px, blanc 88 % + flou 6 px, ombre, centrées sur la photo, disabled aux bouts | oui ; `disabled` + opacité 0,35 aux deux extrémités ; ≥ 1240 px : 22 px hors conteneur |
| Pastilles | 14×4 `#cfcfcf`, active 30×4 `#8b1021`, > 8 véhicules → ligne 120 px | oui (7 véhicules : pastilles ; 10 véhicules : ligne 120 px, remplissage 26,7 px = 2/9) |
| Départ | 2e véhicule centré, flèche précédente active | index 1, Δ 0 px, compteur 02/10, prev active (FR + AR, 375/768/1440) |
| Positionnement initial | `scrollTo` + `offsetLeft`, avant premier rendu, sans `scrollIntoView` | oui (`useLayoutEffect` ; jamais `scrollIntoView`) |
| Clavier | ←/→, Home/End sur la région | oui (End → index 9, Home → 0) |
| Toucher une voisine | recentre, n'ouvre pas le lien | oui (index 4, URL inchangée) |
| Glissement au doigt | avance/recule, compteur + pastilles synchrones | oui (± 1 cran selon la vélocité de fling, compteur synchrone) |
| Autoplay | aucun | aucun (aucun minuteur de défilement) |
| Images | srcset 480/800, `width`/`height`, 3 premières eager, `fetchpriority=high` sur la 2e, lazy ensuite | oui (`loading=eager` ×3 dont 2e `fetchpriority=high`, puis `lazy`) |
| CLS | non dégradé vs avant | FR 0,0000 / 0,0000 / 0,0007 (identique) ; AR : voir note |
| Scroll vertical parasite | aucun au chargement | `scrollY = 0` sur les 6 chargements à froid |
| Débord horizontal de page | aucun | 0 px (375/768/1440, FR + AR) |
| Rotation / redimensionnement | l'active reste centrée | 375×812 → 812×375 : index 5 Δ 0 ; 1024 → 1440 : index 5 Δ 0 |
| `prefers-reduced-motion` | pas de transition, `scroll-behavior: auto` | `auto` / `none` / `none` ; commandes toujours fonctionnelles |
| `:focus-visible` | contour or 2 px | `rgb(201,162,75)` `solid 2px` |
| ARIA région | `role=region`, `aria-roledescription=carrousel`, label « Notre flotte » | oui, focusable (`tabindex 0`) |
| ARIA slides | `role=group`, `diapositive`, « n sur N » | oui (« 1 sur 10 » …) |
| Région vivante | `aria-live=polite` annonce l'actif | oui (« Renault Clio 5 ») |
| CTA | seul point de tabulation, mène à la fiche de l'actif | 0 CTA focusable hors active ; href `/vehicules/dacia-logan-hicle1` → HTTP 200 |
| Erreurs console | aucune | 0 (parcours mobile complet, FR) |

**96/96 vérifications automatisées OK** — détail dans
`docs/carrousel-focus/_rapport-after.json` (rejouable :
`node scripts/test/fleet-focus-shots.mjs --phase after`).

## Vérifications manuelles sur captures

- 375 / 768 / 1440 px, FR et AR : véhicule actif centré et entier, voisins
  réduits et estompés débordant de l'écran au mobile (effet « focus »),
  aucune coupure disgracieuse des voitures dans le cadrage portrait.
- AR : piste et ordre des slides inversés (1re à droite, 2e centrée, 3e à
  gauche), flèches et chevrons inversés, compteur chiffres LTR à gauche,
  en-tête et légendes alignés à droite.
- En-tête : « Nos véhicules » à gauche, compteur à droite, filet 1 px
  `#d4d4d4` en remplacement de la barre fine ; « Voir toute la flotte »
  inchangé (à sa place, flèche comprise).
- 7 véhicules (`/fleet-test?n=7`) : pastilles 14×4, active 30×4 bordeaux,
  cliquables ; 10 véhicules : ligne de progression 120 px.
- 1 seul véhicule (`n=1`) : reste centré, flèches désactivées, compteur 01/01.

## Notes sandbox

- **Polices** : Google Fonts inaccessible dans le bac à sable ; les captures
  utilisent la fonte de repli système. La cascade Barlow Condensed 300 /
  Tajawal 300 s'applique en production (graisses ajoutées au `layout.tsx`).
- **Photos** : pas de base de données ici (véhicules de démonstration sans
  image) ; les captures « après » de la page d'accueil injectent des photos
  locales par interception de `/api/public/vehicles`. Les captures
  `/fleet-test?n=…` montrent donc les tuiles monogramme de repli.
- **CLS arabe** : la bascule `dir="rtl"` après montage (i18n-provider) décale
  toute la page — comportement **préexistant**, mesuré avant : 0,0805 /
  0,0859 / 0,3703 ; après : même ordre de grandeur (≤ +0,012), non imputable
  au carrousel.
- **Contraste** : l'anneau de focus or `#c9a24b` sur fond blanc titre
  2,36:1 (réservé aux éléments graphiques de focus, conforme à l'usage
  existant du site qui emploie déjà cet or pour `:focus-visible`).

## Captures

- `before/` — ancien carrousel Embla : `375-fr.png`, `375-ar.png`,
  `768-fr.png`, `768-ar.png`, `1440-fr.png`, `1440-ar.png`
- `after/` — carrousel à focus central : mêmes six vues + parcours
  (`375-fr-fleche-suivante.png`, `375-fr-premiere.png`, `375-fr-derniere.png`,
  `375-fr-7vehicules.png` pastilles, `375-fr-focus-cta.png` anneau de focus)
- `_rapport-before.json` / `_rapport-after.json` — mesures et checks complets
