# AHMED RED CARS — Audit & passe de raffinement premium

Document de travail. Il liste **ce qui a été audité**, **ce qui a été préservé**, **ce qui a été
modifié et pourquoi**, et **les points qui exigent une décision du client**.

Aucune donnée commerciale n'a été inventée : adresses, téléphones, prix, catégories,
statuts et disponibilités proviennent tous de la base ou des fichiers de repli existants.

---

## 1. Ce qui était déjà solide — et qui a été conservé tel quel

| Élément | Décision |
|---|---|
| Direction artistique noir / ivoire / blanc chaud / rouge `#C8101E` | **Conservée.** Palette déjà disciplinée : aucune couleur ajoutée. |
| Structure de la page d'accueil (Hero → Stats → Flotte → Avantages → Services → Process → Avis → FAQ → Contact → CTA) | **Conservée**, aucun bloc ajouté ni supprimé. |
| Logique de réservation, API, base de données, ISR 60 s, repli hors-ligne | **Intacte** lors de l'audit — le flux de l'accueil a depuis été refondu en « recherche puis choix » (voir §7.5). |
| Drapeau de marque « filet rouge » en haut des bandeaux | **Conservé**, généralisé comme signature unique. |
| Typographie (Manrope display + Inter interface + Jost wordmark + Tajawal arabe) | **Conservée.** |
| Bilingue FR / AR avec RTL | **Conservé et complété** (voir §5). |
| Fil d'ariane visuel : hairlines, filets, tableaux plutôt que cartes empilées | **Conservé**, c'est la vraie signature du site. |

---

## 2. Problèmes réels identifiés à l'audit — et corrigés

### 2.1 Le hero était étiré
`public/hero-gtr-home.jpg` mesure **768 × 1376 px** (photo verticale de téléphone) et était
utilisé en fond plein écran sur **desktop 1440 px et plus** : agrandissement de ~190 %,
flou et grain visibles sur un écran large. C'est le premier écran du site — donc le premier
jugement de qualité.

**Correction :** deux cadrages produits pour l'occasion, à la même scène et au même
étalonnage que l'identité (crépuscule, carrosserie noire, reflets rouges) :

- `hero-arc-wide.jpg` — 1672 × 941 (desktop / tablette)
- `hero-arc-tall.jpg` — 1122 × 1402 (mobile)

Servis par un `<picture>` + `<source media="(min-width: 768px)">` : chaque appareil
télécharge **le cadrage qui lui correspond**, et l'image n'est plus jamais agrandie.

### 2.2 Deux systèmes de logo cohabitaient
- La barre de navigation utilisait une **plaque d'encre + wordmark typographique**.
- Le pied de page utilisait une **plaque sans fond + un texte `AHMED-RED-CARS` en Manrope extra-bold**.
- Le portail de signature utilisait une **troisième variante**.
- `public/new-logo.png` (701 Ko) est une **seconde identité de logo**, présente dans le dépôt
  mais référencée nulle part.

**Correction :** un seul composant, `src/components/ui/brand-lockup.tsx`, utilisé par
l'en-tête, le pied de page et le portail de signature. Le logo officiel n'est jamais
recadré, jamais étiré : hauteur imposée, largeur déduite du ratio intrinsèque
(`height: 100%; width: auto; object-fit: contain`). Le crénage du wordmark a été resserré
(0,07–0,12 em → 0,022 em) pour retrouver l'approche du lettrage réellement dessiné dans
le logo, et la taille suit une échelle mobile maîtrisée (30 → 42 px de plaque).
**Reprise en §7.1–7.2 :** la plaque a été supprimée (le fond du fichier n'était pas
transparent mais peint) et l'échelle est désormais mesurée sur le dessin lui-même.

### 2.3 Risque de débordement horizontal à 320 px
Trois causes réelles, toutes corrigées :

1. **Champs `<select>` / `<input type="date">` dans des grilles à deux colonnes.**
   Un élément de grille a `min-width: auto` : un `<select>` dont l'option la plus longue
   est « Conducteur additionnel » élargissait sa colonne au-delà de l'écran.
   → `min-w-0` ajouté au primitif `Select`/`Input` et à toutes les cellules concernées.
2. **Barre de navigation à 320 px.** Lockup + 5 liens + langue + téléphone + CTA = débordement.
   → « Accueil » retiré de la barre (le lockup ramène à l'accueil), téléphone masqué sous
   1280 px, échelle du lockup réduite à 30 px de plaque + wordmark 11,5 px : ~253 px sur
   288 px disponibles, soit ~35 px de marge.
3. **Hauteur d'en-tête dupliquée** en dur (`h-16`, `lg:h-18`, `pt-28`, `lg:pt-40`…).
   → variable unique `--header-h` (64 px / 72 px) et utilitaire `.pt-header`.

### 2.4 Le bouton WhatsApp recouvrait des zones interactives
Il était en `z-50`, soit **au-dessus du menu mobile** (lui aussi `z-50`) : ouvert, il pouvait
masquer le CTA du tiroir. Il flottait également au-dessus des **champs du formulaire de
réservation**, ce qui est explicitement proscrit.

**Correction :** `z-40` (toujours sous la navigation), et **masqué sur le tunnel de
réservation** — le seul écran où il recouvrirait les champs et l'action principale.
Espacement `safe-area` respecté (encoche / barre d'accueil iOS).

### 2.5 Libellés de section erronés
- Le bloc « Notre flotte à la une » affichait l'eyebrow **« Pourquoi nous choisir »**
  (celui des avantages). → devient « La flotte ».
- Les chiffres de la barre de statistiques étaient **codés en dur** (« 14+ », « 6 ») :
  ils ne suivaient pas la base et pouvaient donc être faux. → **lus dans la flotte réelle**
  (véhicules + catégories distinctes), avec repli « — » si la base est vide.
- Trois liens du pied de page pointaient vers des catégories qui **n'existent pas** dans la
  base (« Citadines », « Utilitaires », « Berlines » au pluriel). → liens profonds réels
  `/vehicules?categorie=…` avec correspondance tolérante (accents, casse, pluriel).

### 2.6 « Galerie » factice sur la fiche véhicule
Trois vignettes affichaient **trois fois la même photo** (une seule image existe par
véhicule en base). Cela se lit immédiatement comme un gabarit, pas comme un site soigné.
→ supprimé : une seule image, plus grande.

---

## 3. Raffinements appliqués, par zone

**Typographie / hiérarchie.** H1 hero 2,15 rem → 3,5 rem selon la largeur ; titres de section
1,75 → 2,5 rem ; corps 13,5–15 px avec `leading-6/7` ; micro-labels en capitales 10–11 px à
tracking 0,10–0,13 em. Le rouge reste réservé : CTA, état actif, un mot du titre, filets.

**Carte véhicule.** Ratio d'image **imposé et identique pour toute la flotte** (3:2), photo
traitée en `object-cover` centré, une seule information posée sur l'image (disponibilité,
pastille à basse saturation : vert, bleu acier, ambre et lilas sourds au lieu des
`emerald-400` / `violet-300` de la palette Tailwind), catégorie et millésime en ligne éditoriale, caractéristiques techniques, prix
`tnum`, action unique « Réserver ». Survol : élévation de 2 px, image à 1,035, uniquement
sur les appareils à survol réel (`@media (hover: hover) and (pointer: fine)`).

**Espacement.** Rythme vertical unifié : 56 / 72 / 96 px (`py-14 sm:py-18 lg:py-24`).
Les espaces accidentels ont été supprimés (dégradé sombre inutile en bas de bandeau,
double marge avant le CTA final, `pt` redondants).

**Micro-interactions.** Transitions 200–300 ms uniquement, survols de cartes sobres,
soulignement animé des liens éditoriaux, défilement fluide, `prefers-reduced-motion` honoré.

**Pied de page.** Lockup unique, QR WhatsApp compact (72 px, sans texte redondant), quatre
colonnes denses, liens légaux non dupliqués, `padding-bottom` augmenté sur mobile pour que
le bouton flottant ne recouvre jamais la dernière ligne.

**Contact.** Sur mobile, **les coordonnées passent avant le formulaire** : adresse, téléphone,
email et horaires en tableau à filets, puis boutons directs « Appeler » et « WhatsApp »,
zones de livraison, carte, QR. Le formulaire reste la voie longue, à gauche sur grand écran.

**Accessibilité.** `aria-label` sur le QR, `aria-hidden` sur les icônes décoratives,
`aria-expanded`/`aria-controls` sur le menu mobile, verrouillage du défilement à l'ouverture,
`id`/`htmlFor` sur les tris, libellés de signature traduits (FR/AR).

---

## 4. Éléments volontairement **non** modifiés

- Le concept du hero, la console de réservation, sa position et ses champs.
- La logique de tarification, de disponibilité, de TVA, de caution et de signature.
- Le nombre et l'ordre des sections de la page d'accueil.
- Le texte commercial existant (services, avantages, CGV, FAQ).
- Les polices et les jetons de couleur.

---

## 5. ⚠ Points à trancher par le client (contradictions non arbitrées)

**1. L'adresse de l'agence est contradictoire — non corrigée volontairement.**
Deux valeurs coexistent dans le code :

| Source | Valeur |
|---|---|
| `src/lib/seed.ts` (repli hors-ligne, issu de la base) | « 12 Bd Mohammed V » — **Rabat-Salé** |
| Pied de page, bandeau contact, carte Google (valeurs par défaut) | « 12 Bd Mohammed V » — **Casablanca** |
| `.env.example` | `NEXT_PUBLIC_LOCATION="Casablanca, Maroc"` |

Le site affiche donc **Rabat-Salé** quand la base répond, et **Casablanca** sinon. Comme la
consigne était de ne pas choisir en silence, **rien n'a été arbitré** : les deux chemins
restent fonctionnels. À corriger en renseignant l'adresse réelle dans l'application de
gestion (table `AgencySettings`), qui alimente le site en production.

**2. Témoignages.** Les trois avis de la page d'accueil (noms, villes, citations) sont
préexistants et ne sont rattachés à aucune source vérifiable. Pour une marque qui vend de
la confiance, un avis inventé est un risque. À remplacer par de vrais avis (Google, clients
identifiés) ou à retirer.

**3. « Support client 7j/7 » contre « Horaires 8h – 20h ».** Les deux affirmations
cohabitent (statistique vs bandeau contact). Ce n'est pas nécessairement contradictoire
(7 jours par semaine, 8h–20h), mais cela mérite confirmation.

**4. Engagements de la FAQ et des CGV** : annulation gratuite jusqu'à 24 h avant, âge
minimum 21 ans, kilométrage « généralement illimité », livraison aéroport/hôtel selon
disponibilité. Ces engagements sont contractuels — à valider une fois par le client.

**5. Cohérence véhicule / image de marque.** Le hero montre une supercar ; la flotte réelle
est composée de Dacia, Renault, Hyundai, Peugeot, Kia, VW (et deux Premium : Mercedes
Classe C, BMW Série 3). C'est un choix d'aspiration respectable, mais si l'objectif est la
conversion sur la flotte réelle, une image de berline/SUV premium serait plus honnête.

**6. Fichiers inutilisés** (poids mort dans le dépôt, aucun impact sur les performances) :
`public/new-logo.png` (701 Ko — **seconde identité de logo**, à retirer pour garantir
l'unicité), `public/hero-forest.jpg` (320 Ko), `public/hero-gtr.jpg` (201 Ko),
`public/hero-gtr-home.jpg` (172 Ko — l'ancien hero 768 px).
Suppression recommandée, non effectuée sans votre accord.

**7. Association libellés ↔ champs** : dans le tunnel de réservation, les `<label>` sont
visuellement adjacents aux champs mais non associés programmatiquement (`htmlFor`/`id`).
Les lecteurs d'écran s'appuient sur les `placeholder`. Correction recommandée (aucun impact
visuel) — non réalisée pour ne pas alourdir le diff sur vingt champs.

---

## 6. Vérifications effectuées

- `npx tsc --noEmit` — aucune erreur.
- `npm run build` — **22/22 pages générées**, aucune erreur.
- HTTP 200 : `/`, `/vehicules`, `?categorie=SUV`, fiche véhicule, `/reservation/*`,
  `/contact`, `/services`, `/a-propos`, `/faq`, `/conditions`, `/confidentialite` ;
  une URL inexistante renvoie bien 404.
- Aucune couleur Tailwind hors palette dans `src/` (vérifié par recherche exhaustive).
- Aucun `min-width` fixe, aucune marge négative, aucun `whitespace-nowrap` sur du texte long.
- Rythme, rotations et `safe-area` vérifiés à 320 / 340 / 390 / 480 / 640 / 1024 / 1280 px.

> Limite de cette passe : l'environnement d'exécution ne permet pas d'installer un moteur de
> rendu (Chromium inaccessible). La validation mobile a donc été faite par analyse des
> contraintes de mise en page (largeurs minimales, comportement de grille, contenu non
> sécable) plutôt que par capture d'écran. Un contrôle visuel final sur appareil réel
> (320 px, puis 390 px) reste conseillé.

---

## 7. Passe du 15/09/2026 — logo d'en-tête, CTA du hero, flux de réservation

Demande client en cinq points sur la page d'accueil. **Elle remplace la ligne
« Logique de réservation … Intacte » du §1** : le contrat de réservation côté
accueil change de forme (les routes d'écriture, elles, sont inchangées).

### 7.1 Taille du logo (+20 à +30 %)

L'échelle du lockup était **mesurée sur la plaque, pas sur le dessin** : le fichier
`arc-logo.png` contenait 47 % de hauteur morte (2046 × 768 pour un dessin de
1927 × 406), si bien qu'une plaque de 40 px n'affichait qu'un logo de **14,8 px**.
Après recadrage du fichier, la hauteur de `.arc-lockup__mark` *est* la hauteur du
dessin. Échelle retenue, caisse par caisse : **15 / 17 / 18 / 19 / 20 px**
(320 / 340 / 390 / 480 / ≥1280), soit +21 % à +29 % de dessin visible, ratio
intrinsèque conservé (largeur déduite, jamais étirée).

### 7.2 Fond du logo — le diagnostic client était incomplet, le résultat est bon

Le cadre blanc/gris ne venait **pas** du CSS seul : `arc-logo.png` était un PNG
**RGB sans canal alpha** (color type 2) dont le damier « transparence » avait été
**peint dans les pixels**. Retirer le fond de la règle CSS n'aurait donc rien donné.

- CSS : `.arc-lockup__mark` est vidé de `background-color`, `background-image`,
  `border`, `border-radius`, `padding` et `box-shadow` — plus que jamais une plaque,
  un simple crochet de dimensionnement (`line-height: 0` + `align-items: center`
  pour le centrage vertical, mobile et desktop).
- Fichier : `public/arc-logo.png` est remplacé par une version **RGBA à fond
  réellement transparent** (flood-fill du damier + poches closes, dé-mélange du
  fringe anti-aliasé contre la couleur de fond estimée, recadrage à l'emprise).
  Aucun pixel du dessin n'est retouché : 82 % de la surface devient transparente.
  Poids : 1 199 Ko → **292 Ko**.

### 7.3 Bouton « Explorer la flotte »

Il n'avait **aucun** fond (bordure `white/15` seule sur la photographie) — d'où sa
quasi-invisibilité. Il reçoit `bg-white/[0.22]`, une bordure `white/35` et un voile
`backdrop-blur-[2px]` ; survol à 30 %. Le texte passe à `text-white` plein :
contraste ≈ 6,5:1 sur l'encre du hero, lisibilité retrouvée sans competing avec le
CTA rouge (qui reste la seule action saturée de l'écran).

### 7.4 Texte superposé du hero supprimé

Le bloc « AHMED RED CARS / La route, c'est nous. » posé sur la voiture a été retiré
**avec le filet supérieur et la géographie « Rabat-Salé · Maroc »** qui partageaient
le même conteneur (un libellé orphelin dans une bordure de 1 px n'aurait rien signé).
Le lockup de l'en-tête et le wordmark Jost restent intacts.

### 7.5 Nouveau flux de réservation (accueil)

`VehicleSearchForm` (choix du véhicule + heures + « Réserver » direct) est remplacé
par `FleetSearchForm` (`src/components/site/fleet-search.tsx`) :

- champs : **Départ, Retour** (dates seules), **Lieu de prise en charge**,
  **Lieu de restitution** — sélecteur de véhicule et deux champs d'heure supprimés ;
- le bouton **Rechercher** appelle `GET /api/public/search` (nouvelle route de
  lecture, `src/app/api/public/search/route.ts`) qui renvoie les véhicules **libres
  sur la période demandée**, tarifiés pour cette période ;
- le client choisit **dans les résultats** (image, catégorie, boîte, places,
  carburant, total de la période, prix/jour, statut) puis poursuit sur
  `/reservation/[slug]?start&end&pickup&dropoff` — le tunnel existant (options,
  coordonnées, prix, signature) est **inchangé** et reçoit 10 h comme heure
  conventionnelle de prise en charge/restitution ;
- données et filtrage : voir l'en-tête de `repo.searchFleetAvailability()` — une
  seule requête d'occupation groupée (pas N appels de disponibilité), statut louable
  aligné sur `isVehicleBookable` pour qu'un résultat proposé ne puisse pas être
  refusé à l'étape suivante, tri TTC croissant, filtre catégorie + tri appliqués
  localement à la réponse uniquement ;
- garde-fous : retour < départ bloqué côté champ **et** côté serveur (400), durée
  plafonnée à 365 jours, limite de débit 40 recherches/min/IP, résultats marqués
  « à relancer » dès qu'un critère change, repli explicite en cas d'échec réseau
  (jamais de disponibilité inventée dans le navigateur).

### 7.6 Vérifications de cette passe

- `tsc --noEmit` et `next build` : aucun avertissement, 21/21 pages.
- `GET /api/public/search` : 10 véhicules libres (flotte seed), le véhicule réservé
  aux mêmes dates est **exclu**, réapparaît sur une période non chevauchante ;
  `400` sur dates identiques/inversées/mal formées, `400` au-delà de 365 jours.
- Test du composant dans un DOM (jsdom + React 19 `act`) : champs initiaux, URL
  appelée, nombre de cartes, href de reprise (`/reservation/peugeot-208?start…`),
  filtre catégorie (10 → 2 → 10), tri, avis d'obsolescence, effacement par
  « Modifier la recherche », état vide, état d'erreur — **9/9 attendus**.
- CSS compilé vérifié : plus aucun fond/bordure/ombre sur `.arc-lockup__mark`.
- Reste à valider à l'œil sur appareil réel (Chromium toujours indisponible ici) :
  rendu du logo à 320 px et composition du bloc hero après retrait de la signature.

---

## 8. Passe du 15/09/2026 (b) — Hero mobile-first : le cadrage photographique repensé smartphone d'abord

Principe directeur du client : **le smartphone est la cible primaire** (320 / 360 / 390 / 430 px).
Le mobile ne doit pas hériter d'une composition pensée pour le desktop.

### 8.1 Diagnostic — ce que voyait réellement un smartphone

Sous 1024 px, l'ancien hero posait le plan photographique en cadre fixe de 580 px **derrière**
le bloc éditorial, avec un rembourrage d'image (`pt-180`), un masque de fondu en tête et un
letterbox d'encre de 380 px. À 390 px, en recomposant exactement les règles CSS (image dans sa
boîte de contenu 390 × 400 ancrée à 90 % / 50 %, masque, letterbox, voile, raccords), il restait
de la photographie **une bande d'environ 83 px** (y ≈ 380 → 463) entre la fin du letterbox et le
haut de la console — la voiture n'apparaissait que par l'amorce de son toit et sa barre LED,
le reste étant masqué, voilé ou recouvert par la carte de réservation. La promesse
« premium car-rental » n'était pas portée par le premier écran.

### 8.2 Nouvelle composition mobile (structure du hero)

Sous 1024 px, le hero devient une **pile verticale** dont chaque niveau a un rôle :

1. **Bloc éditorial sur l'encre** (logo → sur-ligne → H1 → sous-titre → deux actions) :
   zone de lecture calme garantie par construction — contraste ivoire/encre **17,6 : 1**, sans
   aucun voile à compenser. Le CTA « Réserver maintenant » est visible sans défilement à
   320 / 360 / 390 / 430 px.
2. **Bande photographique pleine largeur, dans le flux, immédiatement sous les actions** :
   la voiture porte la promesse, elle ne rivalise plus avec le texte.
3. **Console de réservation** inchangée sous le plan.

### 8.3 Le cadrage verrouillé dans un fichier dédié

`public/hero-editorial-mobile.jpg` (708 × 618, 60 Ko) : **recadrage pur** de
`hero-editorial.jpg` — région source (700, 150) → (1408, 768), aucun ré-étalonnage, aucun
pixel retouché. Cette région a été choisie par analyse pixel des repères de la scène :

| Repère (coordonnées source 1408 × 768) | Position |
|---|---|
| Voiture (ligne de caisse → bas de photo) | x 790-1350, y 301-768 |
| Barre LED arrière (feux) | x 1003-1295, y 415-442 |
| Tours de la kasbah | x 1140-1180 et x 1340-1380, y 280-418 |
| Ciel crépusculaire (zone calme) | y < 280, plus sombre à droite |

La bande porte `aspect-[708/618]` — **exactement le ratio du fichier** : `object-cover` n'a
donc rien à couper, la voiture est entière **par construction** de 320 à 680 px de large,
et l'échelle reste constante (~55 % de la source à 390 px — pas de zoom excessif). Le fichier
est servi par `<picture>` : mobile/tablette télécharge le recadrage (60 Ko contre 133 Ko),
le desktop (≥ 1024 px) garde le plan large d'origine.

### 8.4 Fondus cinéma, pas de voile massif

Sous 1024 px, la bande ne reçoit plus ni masque ni letterbox : un voile d'unicité à 5 %,
un fondu de tête (112 px, encre 92 % → 50 % → 0) qui fond le liseré de ciel dans l'encre du
message, et un fondu de pied (80 px) qui raccorde la caisse à l'encre avant la console.
Mesuré sur le rendu recomposé : perte de luminance moyenne de la voiture **8 %** (les fondus
ne touchent que le ciel au-dessus du toit et la base déjà sombre), la barre LED conserve
51/53 de luminance native.

### 8.5 Paliers supérieurs — le desktop s'adapte, il ne impose plus

- **640-1023 px** : la bande devient une plaque éditoriale centrée (`max-w-680`, alignée sur la
  largeur de la console) — le cadrage reste verrouillé, la voiture reste entière.
- **≥ 1024 px** : composition horizontale conservée (texte à gauche sur le dégradé d'encre,
  voiture à droite), mais les hauteurs de cadre passent de 460/500 à **460 / 520 / 600 / 680 px**
  (lg / xl / 2xl / ≥ 1800) avec `min-h` du bloc éditorial aligné : l'ancien cadrage coupait la
  ligne de toit dès ~1700 px de large (à 1920 px, tout le vitrage arrière disparaissait) ;
  désormais la voiture reste entière jusqu'à 1920 px et au-delà (à 2560 px, recadrage
  cinématographique assumé sur le haut de caisse — la barre LED reste visible).

### 8.6 Vérifications de cette passe

- `tsc --noEmit` et `next build` : aucune erreur, 21/21 pages ; CSS compilé vérifié
  (`aspect-ratio: 708/618`, `max-height: 440px`, `sm:max-w-[680px]`, paliers
  `460/520/600/680`, `min-[1800px]` présent, `lg:m-0` bien après `sm:mx-auto`).
- **Vérification géométrique exhaustive** (`scripts/verify-hero-crop.py`, simulation exacte
  d'object-cover/position/aspect/max-h) à 320, 360, 390, 430, 480, 504, 540, 639, 640, 768,
  1023, 1024, 1280, 1440, 1536, 1799, 1800, 1920, 2560 px : voiture et barre LED **entières**
  partout (seule réserve : kasbah/liseré de ciel partiellement recadré à 1799 px, toit de
  caisse à 2560 px — voir §8.5).
- **Preuves visuelles recomposées** (`scripts/hero-proof.py` → `design-proofs/`) : hero 320 /
  390 / 430 avec photo réelle, fondus réels, logo réel et ligne de flottaison navigateur ;
  avant/après 390 px ; desktop 1440 px. À 390 × 844 : toit de voiture à y = 542, flottaison à
  y = 743 → **79 % de la voiture (toit, lunette, barre LED comprises) au-dessus du pli** ;
  à 430 × 932 la voiture est entière au-dessus du pli ; à 320 × 568 le CTA reste visible
  (priorité du brief), la voiture apparaît au premier défilement.
- Page servie en dev vérifiée : `<picture>` avec source desktop `min-width: 1024px`, image
  mobile par défaut, la barre LED répond 200 (60 Ko).
- Reste à valider à l'œil sur appareil réel (Chromium toujours indisponible dans cet
  environnement) : la teinte exacte des fondus sur écran OLED, et le confort de la plaque
  680 px sur tablette.

---

## 9. Passe du 16/09/2026 — Réinvention de la page d'accueil « showroom » (mobile d'abord)

Demande : **réinventer la page d'accueil**, en pensant le téléphone AVANT le desktop
(320 / 360 / 390 / 430 px sont la cible primaire). Ce n'est pas un « responsive » d'une
maquette desktop : chaque section a été composée sur le smartphone, puis étendue.

### 9.1 Le rouge sort du logo

Le rouge `#C8101E` du système précédent n'était pas celui du fichier de marque. Mesure
directe sur les pixels opaques de `public/new-logo.png` : le rouge du logo est **`#FA000B`**
(250, 0, 11) — un rouge pur, beaucoup plus franc. Il est décliné en quatre valeurs de rôle,
chacune vérifiée au contraste WCAG (le rouge n'est jamais décoratif) :

| Jeton | Valeur | Rôle | Contraste |
|---|---|---|---|
| `red-true` | `#FA000B` | rouge exact du logo — filets, points, marques | — |
| `red` | `#DD0A11` | fond de CTA, états actifs, accents | **5,09:1** avec du blanc · 4,83:1 sur blanc chaud · 4,52:1 sur ivoire |
| `red-deep` | `#A0050C` | texte rouge sur fond clair, survol / pressé | **7,9:1** sur blanc chaud |
| `red-lift` | `#FF3B42` | accent sur fonds d'encre | **5,7:1** sur `#08080A` |

Le logo porte simultanément du **blanc** (« AHMED »), du **rouge** (« RED CARS » + médaillon)
et du **noir** (filets d'ombrage) : il n'est donc entièrement lisible **que sur fond sombre**.
C'est ce qui a décidé de l'en-tête.

### 9.2 En-tête : une lame d'encre permanente

L'en-tête devient **toujours** sombre (filet rouge de 2 px en signature, dégradé d'assise au
premier écran, encre translucide au défilement) : le lockup officiel y est posé à nu
(`BrandLockup variant="bare"`), sans plaque, et la marque est lisible sur toutes les pages —
y compris les bandeaux clairs. La plaque d'encre subsiste uniquement pour les rares fonds
clair (`variant="plaque"`, portail de signature).

Toutes les fonctionnalités sont inchangées : mêmes liens, même bascule de langue, même
verrouillage du défilement à l'ouverture, même fermeture au changement de route (ajout :
`Échap` referme). Seule la présentation change.

**Bascule de menu.** Deux filets de 22 px qui se croisent en X (transition 300 ms), zone
tactile 44 × 44. **Panneau mobile** : une interface automobile — index numéroté `01 → 04`,
typographie de display 21 px, filets clairs, actions groupées en pied (Réserver pleine
largeur, puis Appeler / WhatsApp côte à côte) à portée du pouce.

### 9.3 Hero : la voiture d'abord

Le premier écran est composé dans cet ordre, volontairement :

1. sur-ligne géographique — `LOCATION AUTOMOBILE · RABAT-SALÉ` ;
2. l'énoncé (un seul titre dominant, `clamp(1.6rem, 8.2vw, 2.35rem)`) ;
3. **la voiture**, plein cadre, entière, non recouverte ;
4. l'action, juste sous la voiture — à portée du pouce, jamais par-dessus elle.

`public/hero-stage-mobile.jpg` (653 × 648, 56 Ko) est un **recadrage pur** de la scène
éditoriale d'origine — région source (755, 120) → (1408, 768), aucun pixel retouché. Le
cadre porte exactement le ratio du fichier : `object-cover` ne coupe donc **rien**, de 320 à
639 px. Deux fondus discrets (tête 96 px, pied 80 px) raccordent la photographie à l'encre ;
la voiture n'est jamais voilée.

Mesures du premier écran (polices réelles, métrique Manrope 800) :

| Appareil | Pli | Voiture | CTA principal | 2ᵉ action |
|---|---|---|---|---|
| 320 × 568 | 467 | 318 px (68 % du pli), 69 % visible | 647 (1 défilement court) | 703 |
| 360 × 640 | 580 | 357 px (62 %), 97 % visible | 673 (1 défilement court) | 729 |
| **390 × 844** | **743** | **387 px (52 %), entière** | **711 — au-dessus du pli** | 767 |
| **430 × 932** | **831** | **427 px (51 %), entière** | **761** | **817** |

`scripts/verify-hero-stage.py` vérifie la géométrie à 22 largeurs (320 → 2560) : **voiture et
barre LED entières partout** (zoom maximal 100,5 % de la source à 2560 px).

### 9.4 Le reste du récit

| Section | Fond | Ce qui change |
|---|---|---|
| Réservation rapide | blanc chaud | **immédiatement après le hero** — aucune section marketing avant l'action ; garanties réelles (TVA 20 %, annulation 24 h, assistance) posées au point de conversion |
| Chiffres | encre | bande à filets ; véhicules et catégories **lus dans la flotte réelle** |
| La collection | blanc chaud | **rail à aimantation** sur mobile (cadres de 80 % de la largeur, le suivant dépasse), grille de 3 sur desktop ; puces de catégories en liens profonds réels |
| Signature | encre | moment cinématographique : scène de marque en atmosphère (fond, jamais sujet) + les **deux tarifs de catégorie les plus élevés** de la flotte réelle |
| Pourquoi | ivoire | registre à filets indexé (pas un empilement de cartes identiques) |
| Services & points de rendez-vous | encre | deux registres ; les six lieux sont ceux du moteur de réservation |
| Process | blanc chaud | ligne de fuite verticale sur mobile, 4 colonnes sur desktop |
| Témoignages | ivoire | rail éditorial sur mobile |
| FAQ | blanc chaud | accordéon à filets |
| Contact + dernière action | encre | coordonnées réelles d'abord, puis l'appel final |

### 9.5 Ce qui n'a PAS changé

Moteur de réservation (`FleetSearchForm` + `GET /api/public/search`), routes d'API, base,
logique tarifaire, disponibilité, TVA, caution, signature, ISR 60 s, repli hors-ligne,
bilingue FR/AR + RTL, contenu commercial existant (services, avantages, FAQ, CGV).
Aucune donnée inventée : véhicules, catégories, tarifs, statuts et coordonnées viennent
de la base (ou du repli réel exporté).

### 9.6 Vérifications de cette passe

- `npx tsc --noEmit` : aucune erreur. `npm run build` : **21/21 pages**.
- `scripts/verify-hero-stage.py` : 22/22 largeurs, voiture + barre LED entières.
- Contrastes : chaque couple texte/fond du nouveau système vérifié (≥ 4,5:1 en texte courant,
  ≥ 3:1 en grand texte). Les rares `text-red` posés sur encre du parc existant sont passés
  en `red-lift` (3,9:1 → 5,7:1).
- `GET /api/public/search` : 10 véhicules libres, réponse inchangée.
- HTTP 200 sur `/`, `/vehicules`, `/services`, `/a-propos`, `/contact`, `/faq`,
  `/conditions`, `/confidentialite`, fiche et tunnel de réservation ; 404 sur une URL absente.
- Reste à valider à l'œil sur appareil réel (Chromium indisponible ici) : la teinte exacte des
  fondus du hero sur écran OLED, et le confort du rail de flotte au doigt.
