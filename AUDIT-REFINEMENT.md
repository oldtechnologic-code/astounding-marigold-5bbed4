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
| Logique de réservation, API, base de données, ISR 60 s, repli hors-ligne | **Intacte.** Aucun changement de contrat. |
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
le logo, et la taille suit une échelle mobile maîtrisée (30 → 42 px).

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
