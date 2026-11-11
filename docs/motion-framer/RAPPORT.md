# Couche de mouvement (Framer Motion) et passe SEO

Une couche d'animation portée par Framer Motion — entrées au défilement,
inclinaison 3D au pointeur, effets liés au défilement — ajoutée par-dessus la
peau « Impact » sans rien changer au rendu serveur, plus une passe sur les
données structurées, `robots.txt` et le sitemap. Le hero n'est pas touché.

## Ce que la couche garantit

1. **Le HTML servi est l'état final.** Rien n'est masqué sans JavaScript ni
   pour un robot : les 20 blocs `Reveal` de l'accueil sortent du serveur avec
   `opacity:1; transform:none`.
2. **Un bloc n'est « armé » que dans le navigateur, et seulement s'il est
   entièrement sous l'écran** quand le moteur arrive. Ce qui est déjà visible ne
   bouge jamais.
3. **Seules `transform` et `opacity` changent** ; au repos, `transform: none`.
4. **`prefers-reduced-motion`** : aucun effet, et le moteur n'est même pas
   téléchargé.
5. **Le moteur arrive après la page** : demandé au premier temps mort du
   navigateur, par le premier composant animé monté (`MotionBoundary`).

Une section peut couper `Reveal` sur un palier avec `--reveal: off` (utilisé en
téléphone pour le titre des atouts, qui a sa propre apparition).

## Effets

| Effet | Où | Réglage | Appareils |
| --- | --- | --- | --- |
| Entrée au défilement (`Reveal`) | 28 appels, 20 blocs sur l'accueil | ressort amorti ; cartes : montée 40 px + bascule 10° ; chapeaux : étiquette → titre → sous-titre à 90 ms | tous |
| Filet de progression | bord bas de l'en-tête, hors réservation et signature | 2 px, rouge de marque, lié 1:1 au défilement ; origine à droite en arabe | tous |
| Inclinaison 3D au pointeur | tuiles « Votre voyage », trois cartes « atouts » | 4° (grande tuile 2,2°), atouts 5°, reflet sous le pointeur | souris uniquement |
| Frise tracée au défilement | « Réservez en 3 étapes » | filet rouge + numéros qui passent au rouge, dans les deux sens | tous |
| Dépliage 3D | visuel « Voiture du mois » | 14° → 0, échelle 0,93 → 1, opacité 0,6 → 1 | tous |

## Fichiers

- `src/components/motion/` — `motion-engine.ts` (chargement du moteur),
  `motion-provider.tsx` (état partagé, sans code Framer), `motion-boundary.tsx`
  (`LazyMotion` au plus près des composants), `motion-features.ts`,
  `use-below-fold.ts`, `use-smoothed.ts`, `tilt.tsx`, `scroll-tilt.tsx`,
  `scroll-progress.tsx`.
- `src/app/motion.css` — géométrie des calques ajoutés, réglages par palier,
  impression.
- `src/components/site/reveal.tsx`, `src/components/ui/section-heading.tsx` —
  même API qu'avant, moteur Framer.
- Branchements : `navbar.tsx`, `family-journeys.tsx`, `process-stepper.tsx`
  (+ `.css`), `car-of-month.tsx`, `sections.tsx`, `[lang]/layout.tsx`.
- Dépendance ajoutée : `framer-motion` 14.12.0.

## Deux corrections au passage (défauts antérieurs à cette passe)

- **Cartes « atouts » (bureau)** : texte blanc sur fond blanc depuis la peau
  « Impact » → titre à l'encre, texte atténué (`impact-skin/sections.css`).
- **Cartes véhicules de `/vehicules`** : le prix (« dès 250 MAD / jour ») avait
  une largeur nulle sous le bouton « Réserver » pleine largeur → pied de carte
  empilé, prix au-dessus du bouton (`impact-skin/components.css`).

## SEO

- Données structurées reliées par `@id` (`src/lib/structured-data.ts`) :
  `AutoRental` + `WebSite` dans la mise en page ; `BreadcrumbList` sur services,
  à propos, contact, véhicules, mentions légales, FAQ, aéroport, chauffeur et
  fiches véhicule ; `FAQPage` sur `/faq` ; `Product` des fiches complété (`url`,
  prix à la journée, vendeur) ; `Service` relié à l'agence. Aucune donnée
  commerciale inventée.
- `robots.txt` généré par `src/app/robots.ts` : mêmes règles ; l'adresse du
  sitemap suit `SITE_URL` (donc `NEXT_PUBLIC_SITE_URL` en production, comme la
  balise canonique) au lieu d'être écrite en dur. `public/robots.txt` supprimé.
- Sitemap : la page chauffeur n'apparaît plus qu'une fois par langue, sous son
  adresse canonique (30 → 27 URL sans base) ; `lastmod` retiré (il valait la
  date de génération pour toutes les pages).
- Carte Twitter : `description` ajoutée.

## Mesures

Chromium sans interface (rendu logiciel). Deux séries, à ne pas mélanger :

### A. Build de production, avant / après

`next build` + `next start`, sans base de données ; « avant » = le commit de
départ construit de la même façon.

| Critère | Mesuré |
| --- | --- |
| Accueil 1440 px | 19 blocs armés, aucun à l'écran → tous au repos ; CLS 0,0065 |
| Accueil 390 px | 15 armés → tous au repos ; CLS 0 |
| Accueil `/ar`, 1440 et 390 px | aucun bloc armé à l'écran, aucun resté armé ; CLS 0,0043 et 0,00002 |
| Mouvement réduit | 20 blocs statiques ; aucun effet ; moteur non téléchargé |
| Souris, 1440 px | filet, 6 inclinaisons et 6 reflets, frise, dépliage |
| Tactile, 390 px (`/` et `/ar`) | aucune inclinaison ; frise, dépliage et filet actifs ; aucun débordement horizontal |
| `/faq`, `/services`, `/a-propos`, `/contact`, `/vehicules` (1440 et 390 px) | aucun bloc armé à l'écran, aucun resté armé ; CLS de `/faq` à 1440 px ≈ 0,03, identique avant |
| Coût d'un défilement de page entière | temps de script : 87–122 ms avant, 101–166 ms après ; cadence d'images dans le bruit |
| SEO, 9 pages (dont `/ar/faq`, `/en/faq`) | 200, un seul `h1`, canonique et hreflang corrects, JSON-LD valide |

Les décomptes et les CLS de l'accueil (quatre premières lignes) ont été relevés
sur le build qui précède la dernière retouche — le moteur attend désormais que
le mouvement soit autorisé avant d'être demandé ; les autres lignes, sur le
build final. Le code final a été revérifié dans la série B.

### B. Serveur de développement (mode démo), code final

Fenêtres 1440 × 900 et 390 × 844. Le mode démo ajoute un bandeau en haut de
page : les décomptes ne sont pas comparables à ceux de la série A.

| Critère | Mesuré |
| --- | --- |
| Accueil 1440 × 900 (`/`, `/ar`) | 20 blocs armés, aucun à l'écran → 20 au repos, `transform: none` |
| Accueil 390 × 844 (`/`, `/ar`, `/en`) | 15 armés → 15 au repos ; CLS 0 ; aucun débordement horizontal |
| Mouvement réduit (les deux fenêtres) | 20 statiques ; aucune requête vers le moteur ; ni filet, ni frise, ni dépliage |
| Saut au milieu de la page | aucun bloc passé resté armé ; ceux sous l'écran le restent (14 à 1440, 12 à 390) |
| Saut en bas de page | tous les blocs au repos en ≈ 1,2 s ; en remontant écran par écran, aucun bloc masqué |
| Délai « ligne franchie → début d'apparition », défilement à ≈ 3 200 px/s | médiane 17–26 ms (une image). Maximum 32 et 100 ms à 390 px ; à 1440 px, 76 ms sur un passage, 1,2 s pour deux blocs sur l'autre (voir ci-dessous) |
| `/vehicules` (avec véhicules), `/services`, `/aeroport`, `/contact` | blocs armés → au repos : 11 et 12, 3 et 3, 6 et 6, 0 et 1 (1440 puis 390) |
| `/faq` | rien d'armé : les six lignes tiennent dans le premier écran |
| Fiche véhicule, page chauffeur (fr, en), `/a-propos`, `/mentions-legales` | pas de bloc `Reveal` ; filet présent |
| `/reservation/<slug>` | ni filet, ni requête vers le moteur |
| Toutes les pages ci-dessus | aucune erreur console ; aucun débordement horizontal |
| Contrôles du dépôt | `tsc` ; clés i18n (0 manquante) ; contraste (88/88 AA) ; `test:pricing` ; `test:vehicle-image-fallback` (10/10) |

**Images longues à 1440 px.** Pendant le défilement scripté, 2 à 3 images par
passage durent plus de 500 ms (la pire : 1,2 à 1,4 s), sans tâche JavaScript
longue : c'est le rendu, pas le script. Le commit de départ fait de même dans
les mêmes conditions (1 à 4 par passage, la pire : 1,1 à 1,5 s). Un bloc qui
franchit la ligne pendant une telle image attend qu'elle se termine.

**Décalages de mise en page.** Les sources ont été relevées sur l'accueil,
`/faq`, `/services`, `/mentions-legales` et `/aeroport` : aucune n'est un bloc
animé.

- Accueil, 1440 px : 0,001 à 0,016 selon les passages — le titre du hero se
  déplace d'un pixel, y compris en mouvement réduit (couche inerte).
- Pages intérieures, 1440 px : 0,03 à 0,04 sur certains passages, au plus
  0,001 à 390 px — le bandeau de titre se recompose environ 0,5 s après le
  chargement. Intermittent ; relevé aussi en mouvement réduit sur `/faq`, et
  déjà mesuré sur `/faq` avant cette passe (série A).
- `/aeroport` : 0,027 (1440) et 0,040 (390), valeurs identiques sur le commit
  de départ et en mouvement réduit — voir « Constat hors périmètre ».

### Poids JavaScript (gzip, build de production)

| Page | Tableau de `next build` | Scripts référencés par le HTML servi |
| --- | --- | --- |
| Accueil | 251 → 276 kB | 271,9 → 292,6 kB (+20,7) |
| `/faq` | 167 → 184 kB | +22,0 |
| `/services` | 166 → 183 kB | +22,0 |
| `/a-propos` | 164 → 181 kB | +22,5 |
| `/contact` | 201 → 219 kB | +21,9 |
| `/vehicules` | 194 → 211 kB | +21,9 |
| `/mentions-legales` | 168 → 168 kB | +20,7 |
| `/vehicules/[slug]` | 194 → 194 kB | non mesuré (page sans base) |
| `/reservation/[slug]` | 222 → 223 kB | non mesuré (page sans base) |

Soit **≈ +21 kB sur chaque page** au premier chargement, puis 19,2 kB de moteur
et 0,4 kB pour le filet, chargés ensuite, au repos. Au premier chargement,
Framer Motion occupe quatre fichiers (12,1, 3,8, 3,9 et 3,9 kB ; le dernier
contient aussi des icônes qui étaient déjà chargées avant).

Le tableau de `next build` sous-estime ce que reçoit le navigateur : le HTML de
chaque page référence aussi les fichiers de l'accueil. C'était déjà le cas
avant cette passe ; le noyau de Framer Motion voyage donc avec eux, y compris
sur `/mentions-legales`, où rien d'autre que le filet ne s'anime. Ce point
n'est pas traité ici.

## Limites

- **Aucun appareil réel.** Tout est mesuré dans Chromium sans interface, en
  rendu logiciel : la fluidité sur téléphone reste à vérifier à la main. Ni
  Lighthouse ni mesure de LCP.
- **Sans base de données**, `/aeroport`, la page chauffeur et les fiches
  véhicule répondent 500 en production locale (avant comme après) : elles
  n'ont été vérifiées qu'en mode démo, sur le serveur de développement.
- **Données structurées** : JSON valide et types attendus, mais non passées
  dans l'outil de test de Google (pas d'accès réseau).
- **Section « Votre voyage ».** Elle garde sa propre apparition, inchangée.
  Sur le build de production, à 390 px, sous un défilement scripté de
  ≈ 3 100 px/s, le titre n'était pas encore révélé en fin de course dans
  2 passages sur 8 et au moins une tuile dans 5 sur 8, contre 0 sur 8 avant.
  Rien de tel à ≈ 1 800 px/s ni à 1440 px. L'élément se révèle dès qu'il
  revient à l'écran, comme avant. Sensible au minutage ; cause non isolée.
- Les anciennes règles CSS `.reveal*` restent en place : le carrousel de la
  flotte s'en sert encore.
- `npm run lint` n'est pas configuré dans le dépôt : non exécuté.

## Constat hors périmètre

**Le hero de `/aeroport` n'a pas de styles de base.** Le dépôt ne contient
aucune règle pour `.airport-hero__media`, ni de règle de base pour
`.airport-hero` : `airport-arrival.css` n'en garde que des surcharges (palier
768 px, hauteur maximale). Sur le serveur de développement, la photo sort donc
de son cadre et s'étend derrière toute la page, et le titre se retrouve sous
l'en-tête. Rendu identique sur le commit de départ (même capture, mêmes
mesures) ; les fichiers concernés ne sont pas modifiés ici. À traiter à part.
