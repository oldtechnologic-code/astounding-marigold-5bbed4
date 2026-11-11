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

Chromium sans interface, en rendu logiciel ; fenêtres 1440 × 900 et 390 × 844.
« Avant » désigne le commit de départ (`5e21bca`), construit et servi de la
même façon.

### A. Build de production du commit final

`npm ci` puis `next build` depuis un export propre du commit, servi par
`next start`, sans base de données.

| Critère | Mesuré |
| --- | --- |
| Accueil 1440 × 900 (`/`, `/ar`) | 19 blocs armés, aucun à l'écran → 19 au repos, `transform: none` |
| Accueil 390 × 844 (`/`, `/ar`) | 15 armés → 15 au repos ; aucun débordement horizontal |
| Mouvement réduit | 20 blocs statiques ; ni filet, ni frise, ni dépliage ; moteur non téléchargé |
| Souris, 1440 px | filet, 6 inclinaisons et 6 reflets, frise, dépliage |
| Tactile, 390 px | aucune inclinaison ; frise, dépliage et filet actifs |
| Filet | 2 px ; `scaleX(0,5)` à mi-page ; origine à gauche, à droite en arabe |
| Saut au milieu de la page | aucun bloc passé resté armé ; ceux sous l'écran le restent (12 à 1440, 11 à 390) |
| Saut en bas de page | tous les blocs au repos en ≈ 1,1 s ; en remontant écran par écran, aucun bloc masqué |
| Délai « ligne franchie → début d'apparition », défilement rapide | médiane 17–18 ms (une image) ; maximum 36 ms à 1440 px, 27 ms à 390 px |
| `/faq`, `/services`, `/a-propos`, `/contact`, `/vehicules` | aucun bloc armé à l'écran, aucun resté armé |
| SEO, 9 pages (dont `/ar/faq`, `/en/faq`) | 200, un seul `h1`, canonique et hreflang corrects, JSON-LD valide |
| `/robots.txt`, `/sitemap.xml` | `Sitemap: https://ahmed-red-cars.ma/sitemap.xml` quand `NEXT_PUBLIC_SITE_URL` est renseignée ; 27 URL, sans `lastmod` |
| Console | rien de propre à cette passe : scripts de mesure Vercel absents en local (404) et `/api/public/vehicles` sans base (503) |

**Avant / après, mêmes sondes sur les deux builds**

| Mesure | Avant | Après |
| --- | --- | --- |
| CLS `/`, 1440 × 900 | 0,003 ; 0,026 | 0,003 ; 0,003 |
| CLS `/ar`, 1440 × 900 | 0,005 ; 0,021 ; 0,021 | 0,021 ; 0,021 ; 0,023 |
| CLS `/faq`, 1440 × 900 | 0,002 | 0,002 |
| CLS `/mentions-legales`, 1440 × 900 | 0,046 | 0,046 |
| CLS `/` et `/ar`, 390 × 844 | 0 ; 0,00002 | 0 ; 0,00006 |
| Défilement scripté, 1440 × 900, souris (3 passages) | 57–60 images/s ; pire image 47–172 ms | 56–58 images/s ; pire image 174–302 ms |
| Défilement scripté, 390 × 844 (3 passages) | 58–59 images/s ; pire image 39–67 ms | 58 images/s ; pire image 56–71 ms |
| Temps de script pour un défilement de page entière | 87–122 ms | 101–166 ms |
| « Votre voyage » : titre ou tuile non révélés après un défilement rapide (390 × 844) | 0 passage sur 38 | 0 sur 40 |

- **Décalages de mise en page : mêmes valeurs avant et après.** Leurs sources
  sont le titre du hero, qui se recompose dans les 0,6 s suivant le chargement
  (surtout en arabe), et le bandeau de titre des pages intérieures. Aucun bloc
  animé n'en fait partie ; ils sont aussi présents en mouvement réduit.
- **Cadence : un à deux points de moins**, et une image longue (0,17 à 0,30 s)
  à l'arrivée en bas de page à 1440 px, vue une fois sur trois avant. Aucune
  tâche JavaScript longue à 1440 px ; à 390 px, une de 56 à 65 ms dans deux
  passages sur trois.
- **« Votre voyage »** garde son propre observateur, inchangé. Vitesses réelles
  de ≈ 1 900 à ≈ 4 900 px/s (mesurées sur la moitié des passages ; ≈ 3 100 px/s
  demandés sur les autres). Une série précédente, sur le même code, avait
  relevé des manques à ≈ 3 100 px/s (titre : 2 passages sur 8 ; au moins une
  tuile : 5 sur 8 ; aucun avant) : non reproduit ici. Dans tous les cas, un
  élément manqué se révèle dès qu'il revient à l'écran.

### B. Serveur de développement (mode démo)

Pour les pages qui exigent des données, et pour compter les requêtes vers le
moteur. Le mode démo ajoute un bandeau en haut de page.

| Critère | Mesuré |
| --- | --- |
| `/vehicules` avec véhicules | 11 blocs armés à 1440, 12 à 390 → tous au repos |
| `/aeroport` | 6 et 6 → au repos ; CLS 0,027 et 0,040, identiques avant (voir « Constat hors périmètre ») |
| `/services`, `/contact` | 3 et 3 ; 0 et 1 → au repos |
| `/faq` | rien d'armé : les six lignes tiennent dans le premier écran |
| Fiche véhicule, page chauffeur (fr, en), `/a-propos`, `/mentions-legales` | pas de bloc `Reveal` ; filet présent |
| `/reservation/<slug>` | ni filet, ni requête vers le moteur |
| Accueil, mouvement réduit | aucune requête vers le moteur |
| Accueil `/`, `/ar`, `/en` | comme en A : tous les blocs armés finissent au repos (20 à 1440, 15 à 390) |
| Toutes ces pages | aucune erreur console ; aucun débordement horizontal |

Sur ce serveur, le défilement scripté à 1440 px produit des images de plus
d'une seconde, avant comme après (1 à 4 par passage). Elles n'apparaissent pas
sur le build de production.

### Contrôles du dépôt

`tsc --noEmit` ; clés i18n (0 manquante) ; contraste (88/88 AA) ;
`test:pricing` ; `test:vehicle-image-fallback` (10/10) ; `next build`
(« Compiled successfully »). Le commit `feat(motion)` passe aussi `tsc` seul.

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
- **Aucune intégration continue n'a construit cette branche** : les contrôles
  Netlify de la PR échouent en 30 s, comme sur les PR précédentes ; le
  déploiement Vercel n'a lieu qu'à la fusion. Le build a été fait en local.
- **Sans base de données**, `/aeroport`, la page chauffeur et les fiches
  véhicule répondent 500 en production locale (avant comme après) : elles
  n'ont été vérifiées qu'en mode démo, sur le serveur de développement.
- **Données structurées** : JSON valide et types attendus, mais non passées
  dans l'outil de test de Google (pas d'accès réseau).
- **Section « Votre voyage ».** Des manques sous défilement très rapide ont été
  relevés une fois, puis non reproduits sur 40 passages (voir « Mesures »). À
  surveiller sur un vrai téléphone.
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
