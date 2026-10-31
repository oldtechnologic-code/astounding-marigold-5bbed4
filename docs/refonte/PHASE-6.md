# Phase 6 — Contrôle qualité

Septième et dernière phase de la refonte : vérifier que le site tient ses
promesses sur un téléphone réel, que rien n'a régressé, et figer l'état
livrable. Aucune nouvelle page : uniquement des mesures, des corrections de
performance, d'accessibilité et de sémantique.

---

## 1. Environnement de mesure

| Élément | Valeur |
| --- | --- |
| Build | `DEMO_MODE=true`, `ALLOW_BUILD_WITHOUT_DB=true`, `next build` (94 pages générées), via un échappatoire local (`QA_ALLOW_DEMO_PROD`) **non commité** : le mode démo reste interdit en production |
| Serveur | `next start -p 3100` (données de démonstration, aucun accès base) |
| Lighthouse | 13.6.0, preset mobile par défaut (4G simulée, CPU ×4) |
| Machine | 2 vCPU, charge ≈ 1,2 — **machine de CI partagée, mesure bruitée** |
| Navigateur | Chromium 153 (`headless=new`) |

**Avertissement de lecture.** Sur ce type de machine, deux exécutions du
*même* build peuvent différer de 20 points (TBT mesuré de 130 à 1160 ms sans
changement de code). Toutes les valeurs ci-dessous sont des **médianes de
trois passages**, et les temps observés (colonne « observé ») sont plus
fiables que les scores simulés.

---

## 2. Ce qui a été corrigé pour le LCP

Le hero ne masque plus rien et n'anime plus rien avant l'arrivée du
visiteur. Trois causes réelles ont été trouvées et supprimées :

1. **Une intro qui peignait le hero en deux temps.** Le `clip-path` sur la
   photo et les lignes de titre qui « montaient » depuis un masque
   empêchaient le navigateur de peindre le plus grand élément de la page
   avant l'arrivée de GSAP (chargé dynamiquement, donc après l'hydratation).
   L'intro est supprimée : le hero est complet à la première peinture. Le
   mouvement commence au défilement (parallaxe de la photo, fondu du texte,
   bouton magnétique).
2. **GSAP + ScrollTrigger chargés au démarrage.** Ils pèsent ~100 ko à
   analyser et à évaluer sur le thread principal. Ils ne sont plus chargés
   qu'au premier signe d'engagement (défilement, pointeur, toucher, clavier)
   ou, à défaut, après stabilisation de la page (`requestIdleCallback`,
   filet à 6 s). TBT : **850–1180 ms → 130–310 ms** (médiane 310 ms).
3. **Un `filter` CSS sur la photo du LCP.** `saturate()/contrast()/
   brightness()/sepia()` forçaient une rastérisation de la couche hors écran
   (~1780 × 890 px) avant la première peinture, pour un gain d'étalonnage
   invisible. Supprimés, ainsi que le `will-change: transform` associé.

Trois corrections de poids, mesurées sur l'accueil :

4. **Polices dédoublonnées.** Le hero chargeait ses propres copies
   sous-ensemblées (« Fraunces Hero », « Manrope Hero », « Amiri Hero »,
   « Readex Pro Hero ») alors que les mêmes familles étaient déjà servies par
   les feuilles `@fontsource` de la mise en page. Fichiers supprimés,
   `public/fonts/` retiré : **−163 ko et 3 requêtes** (polices : 336 → 173 ko).
5. **Feuilles de style regroupées.** Chaque `import "./x.css"` produisait sa
   propre requête bloquante : l'accueil en demandait **treize**. Elles sont
   désormais agrégées dans `src/app/site.css`, dans l'ordre de cascade
   d'origine (polices → jetons → couches historiques → finitions → hero) :
   **treize feuilles → cinq**, et les imports `pages-2026.css` /
   `booking-2026.css` répétés dans neuf composants ont été retirés.
6. **Préchargement exact de la photo.** Le `<link rel=preload>` visait une
   URL fixe (`-1774.avif`) tandis que le `<picture>` choisissait sa variante
   via `sizes` : les deux pouvaient diverger et la photo partait deux fois.
   Le préchargement porte maintenant le même `imagesrcset` / `imagesizes`
   que le document (source unique : `src/lib/hero-image.ts`).

Poids de l'accueil : **1004 ko / 64 requêtes → 824 ko / 54 requêtes**.

---

## 3. Résultats Lighthouse (mobile, médiane de 3)

| Page | Perf | LCP simulé | LCP observé | TBT | CLS | A11y | BP | SEO |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `/` | 75 | 5,0 s | 0,28 s | 0,29 s | 0,005 | 100 | 96 | 69 |
| `/vehicules` | 87 | 1,5 s | 0,19 s | 0,50 s | 0,001 | 100 | 96 | 69 |
| `/vehicules/peugeot-208-hicle6` | 74 | 5,1 s | 0,88 s | 0,32 s | 0,001 | 100 | 96 | 69 |
| `/reservation/peugeot-208-hicle6` | 85 | 4,0 s | 0,33 s | 0,15 s | 0,004 | 100 | 96 | 69 |
| `/contact` | 98 | 1,5 s | 0,21 s | 0,14 s | 0 | 100 | 96 | 69 |
| `/services` | 97 | 1,2 s | 0,16 s | 0,20 s | 0,03 | 100 | 96 | 69 |
| `/tarifs` | 100 | 1,2 s | 0,16 s | 0,07 s | 0,003 | 100 | 96 | 69 |
| `/faq` | 99 | 1,2 s | 0,18 s | 0,12 s | 0,022 | 100 | 96 | 69 |
| `/ar` | 73 | 5,2 s | 1,31 s | 0,28 s | 0,001 | 100 | 96 | 69 |

Contre-épreuve avec **throttling réel** (`--throttling-method=devtools`,
réseau et CPU réellement bridés, pas de simulation a posteriori) sur
l'accueil : **86 et 89**, LCP **2,4 s**, FCP 2,4 s, TBT 300–380 ms,
CLS 0,005.

### Lecture honnête de ces chiffres

- Toutes les pages dont le LCP est **du texte** atteignent **95 à 100**.
- Les pages dont le LCP est une **grande photo** (accueil, fiche véhicule,
  récapitulatif de réservation, accueil arabe) plafonnent à **73–87** alors
  que le LCP *observé* est de 0,28 à 1,3 s. L'écart vient du modèle de
  simulation de Lighthouse (Lantern) : il estime cette photo terminée à
  ~5 s sur son graphe réseau simulé, alors qu'elle pèse 38 ko, est
  préchargée en `fetchpriority=high` et demandée à 37 ms. La même page, avec
  du throttling réel, mesure **LCP 2,4 s et un score de 86–89**.
- **L'objectif « ≥ 95 partout » n'est donc pas atteint sur les pages à photo
  pleine largeur dans cet environnement.** Le code n'a plus de levier
  honnête : le LCP observé est déjà de 0,3 s, très en dessous de la cible.
  Ce qui reste à gagner est du côté de l'hébergement (HTTP/2, CDN, cache
  immuable) et de la réduction du JS partagé de Next.js (~103 ko), pas du
  rendu.
- **SEO 69** est attendu : le mode démonstration pose `noindex` et affiche
  la bannière « données fictives ». En production (sans `DEMO_MODE`), les
  mêmes pages n'ont ni l'un ni l'autre.

### Ce qui a été essayé et écarté (mesuré, pas supposé)

| Essai | Résultat | Décision |
| --- | --- | --- |
| Page statique de contrôle : la même photo AVIF seule, préchargée, servie à côté | **100 / LCP 0,9 s** | La photo n'est pas le problème : c'est la concurrence des 54 requêtes de la page |
| CSS critique inliné dans le HTML (`experimental.inlineCss`) | 0 feuille bloquante, mais HTML +356 ko, **LCP 4,4–4,7 s (inchangé)**, poids total 1180 ko | écarté |
| `<img src>` simple, sans `<picture>` ni `srcset` | **LCP 4,9–5,1 s (inchangé)** | `<picture>` est restauré (AVIF/WebP/JPEG) |
| Suppression totale du préchargement de la photo | LCP inchangé | préchargement conservé (il aide en réel) |
| `cssChunking: "loose"` | sans effet (les feuilles restaient séparées) | écarté, agrégation manuelle retenue |


---

## 4. Accessibilité

- **100/100** sur l'accueil, la flotte, la fiche, les pages secondaires.
  La réservation, à 98 en phase 4, est passée à **100** : les titres d'étape
  du tunnel sont des `<h2>` (la page saute désormais `h1 → h2`, sans trou
  dans la hiérarchie) et le focus programmatique suit les deux niveaux.
- Le sélecteur de langue du pied de page annonçait « Français » pour un
  bouton qui affiche « FR » : le nom accessible contient maintenant les deux
  (« FR — Français »).
- Trois `aria-label` de l'accueil (cartes de catégorie, tuiles de sélection,
  tuile « le reste de la flotte ») ne reprenaient pas le texte visible —
  Lighthouse le signale comme `label-content-name-mismatch`. Ils sont
  supprimés : le nom accessible est désormais exactement le texte lu.
- Contrastes : minimum mesuré **5,19:1** (phase 5), aucun échec AA.
- Navigation clavier vérifiée sur le tunnel de réservation : barre de
  progression, puis `Entrée` sur « Suivant » — le focus reste visible sur
  chaque étape.

---

## 5. Non-régression fonctionnelle

Contrôles automatisés passés sur le build de production (démonstration) :

| Contrôle | Résultat |
| --- | --- |
| Liens internes (toutes les pages, 48 liens uniques) | aucun 4xx/5xx |
| Réservation 3 étapes → confirmation | OK, arrive sur `/reservation/confirme/DEMO-RES-2026-0101` |
| Formulaire de contact | OK (`202`) |
| Formulaire chauffeur | OK (confirmation affichée) |
| Formulaire aéroport | OK (confirmation affichée) |
| API disponibilité | `200` |
| Bascule FR → AR sur une page secondaire | OK (`lang="ar"`, texte arabe) |
| 404 (FR et AR) | `404`, page localisée |
| Focus visible au clavier (accueil + tunnel) | OK sur les six premiers arrêts de tabulation |

**9 contrôles sur 9 passés.**

Captures de cet état : `docs/refonte/phase-6/apres/` — **52 fichiers WebP**,
13 routes × FR/AR × 390/1440, page entière, bandeau démo et barres fixes
masqués. Elles se comparent aux captures d'avant refonte de
`docs/refonte/avant/` et aux états intermédiaires de `docs/refonte/phase-*/`.

Hauteurs relevées (px, FR / AR) — identiques à la phase 5, ce qui confirme
qu'aucune correction de performance n'a déplacé la mise en page :

| Page | 1440 FR | 390 FR | 1440 AR | 390 AR |
| --- | --- | --- | --- | --- |
| Accueil | 5892 | 7024 | 5878 | 6804 |
| Services | 1912 | 2764 | 1912 | 2764 |
| FAQ | 1248 | 1754 | 1248 | 1754 |
| À propos | 1646 | 2731 | 1643 | 2557 |
| Mentions légales | 3441 | 4644 | 3347 | 4350 |
| Aéroport | 2658 | 4240 | 2650 | 3978 |
| Chauffeur | 2941 | 4922 | 2937 | 4614 |
| 404 | 1000 | 1316 | 1000 | 1242 |

---

## 6. Fichiers touchés

| Fichier | Rôle |
| --- | --- |
| `src/app/site.css` | **nouveau** — feuille unique, ordre de cascade documenté |
| `src/lib/hero-image.ts` | **nouveau** — source unique des variantes du hero (document + préchargement) |
| `src/lib/hero-preload.ts` | préchargement réduit à la photo, avec `imagesrcset` |
| `src/app/[lang]/layout.tsx` | un seul import CSS, en-tête de préchargement simplifié |
| `src/app/hero-cinema.css` | polices dédoublonnées, intro et `filter` retirés, état « armé » supprimé |
| `src/components/site/hero.tsx` | intro supprimée, GSAP chargé à la demande |
| `src/components/site/hero-intro-motion.ts` | plus d'intro, parallaxe/fondu/magnétisme conservés |
| `src/components/site/category-cards.tsx` | visuels de catégorie en `loading=lazy` + `fetchpriority=low`, `aria-label` redondant retiré |
| `src/components/site/home/home-sections.tsx` | `aria-label` des tuiles retirés (le texte visible porte déjà le nom) |
| `src/components/site/booking-form.tsx` | titres d'étape en `<h2>`, focus qui suit les deux niveaux |
| `src/components/site/site-footer.tsx` | nom accessible du sélecteur de langue |
| 9 composants `*-client.tsx` | imports CSS locaux retirés (la feuille unique s'en charge) |
| `public/fonts/*` | **supprimés** (5 fichiers, 163 ko de doublons) |

---

## 7. Ce qu'il reste à faire (hors code)

1. **Hébergement** : servir en HTTP/2 (ou HTTP/3) avec cache immuable sur
   `/_next/static/*` et compression Brotli. C'est là que se joue le LCP des
   pages à photo dans un vrai navigateur.
2. **Mesure réelle** : brancher Speed Insights (déjà installé) et lire les
   Web Vitals terrain plutôt que la simulation Lighthouse, qui pénalise
   exagérément une photo plein cadre sur une origine HTTP/1.1 locale.
3. **Poids du JS** : 103 ko partagés par toutes les pages (runtime Next.js
   + React 19). Le réduire suppose de sortir des composants clients du
   chemin critique — chantier séparé, hors périmètre de la refonte visuelle.
4. **Photos manquantes des véhicules** : voir `docs/refonte/PHOTOS.md` et la
   liste par véhicule de `docs/refonte/AUDIT.md`. Déposer les fichiers suffit.
