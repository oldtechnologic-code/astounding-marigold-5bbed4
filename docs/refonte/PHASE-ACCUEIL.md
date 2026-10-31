# Accueil — inventaire avant / après et restauration des sections

> Constat de départ : la refonte avait ramené l'accueil de 16 blocs à 8, en
> suivant l'architecture cible de l'audit de la phase 0. Sept blocs de
> l'accueil d'origine avaient ainsi disparu — dont trois que le client
> utilisait vraiment (voiture du mois, showroom, demande d'arrivée à
> l'aéroport). Ce document liste ce qui a été retiré, pourquoi, et ce qui a
> été restauré. **Règle appliquée à partir de maintenant : aucune section ni
> fonctionnalité existante n'est supprimée sans accord explicite.** Une
> section peut être recomposée, jamais supprimée. Seule exception : une
> section dont les données sont réellement vides (aucun avis vérifié) ne
> s'affiche pas — et elle est listée en fin de document.

Références de comparaison :

- accueil d'origine : `git show 1618587:src/app/[lang]/page.tsx` (avant la refonte) ;
- mesures et empilement d'origine : `docs/refonte/AUDIT.md`, § 2.1 (16 blocs) ;
- accueil actuel : `src/app/[lang]/page.tsx` (11 sections).

---

## 1. Inventaire — accueil d'origine → accueil actuel

| # | Section d'origine (titre réel) | Son sort pendant la refonte | Raison | Action |
| --- | --- | --- | --- | --- |
| 1 | Hero « L'élégance de choisir. » | **présente**, recomposée (phase 1 puis signature rouge) | refonte visuelle | conservée |
| 2 | Barre de réservation rapide (`QuickBooking`) | **fusionnée** dans le hero (barre de verre dépoli + feuille mobile) | doublon fonctionnel du hero | conservée sous forme fusionnée |
| 3 | Parcourir par catégorie | **présente**, refaite en cartes 2,4:1 (phase 1) | refonte visuelle | conservée |
| 4 | Notre sélection (grille) | **retirée** puis **fusionnée** avec le showroom | deux sections disaient la même chose | **restaurée** : fusionnée dans le carrousel § 5 |
| 5 | Faites tourner la flotte (showroom 3D) | **retirée** | jugée décorative dans l'audit | **restaurée** : carrousel de flotte, contrôles clavier + pause |
| 6 | Des repères concrets avant votre demande (`AtoutsSection`) | **retirée**, remplacée par « Pourquoi nous » | texte générique, remplacé par des faits vérifiables | **remplacée** — voir § 3 de ce document |
| 7 | Votre voyage, notre passion. (`SignatureSection` → `FamilyJourneys`) | **retirée** ; ses trois entrées d'usage **reviennent** | photos de personnes / banque d'images | **restaurée** sous forme « Nos véhicules par usage » |
| 8 | Une voiture. Une destination. (`TravelAdvisorSection`) | **retirée** de l'accueil, **toujours vivante** sur `/services` | configurateur redondant avec la flotte | déplacée (page existante) |
| 9 | Décrivez votre trajet. (`ChauffeurSection`) | **retirée** de l'accueil, **toujours vivante** sur `/location-avec-chauffeur` | module de service | déplacée (page existante) |
| 10 | Une demande professionnelle (`ProSection`) | **retirée** de l'accueil, **pas de page dédiée** | aucune route cible n'existait | **à décider** — voir § 5 |
| 11 | Une demande en 3 étapes (`ProcessSection`) | **présente**, recomposée (`HomeSteps`) | refonte visuelle | conservée |
| 12 | Prise en charge à l'aéroport (`AirportHomeSection`) | **retirée** de l'accueil, **toujours vivante** sur `/aeroport` | module de service | **restaurée** dans une version complète, voir § 2 |
| 13 | Contactez-nous (`ContactSection`) | **fusionnée** dans « Agence » (`HomeAgency`) | doublon avec le bloc agence | conservée sous forme fusionnée |
| 14 | Ahmed Red Cars (marque, bande « musée ») | **retirée** | décor sans information | retirée — voir § 5 |
| 15 | Questions fréquentes (accueil) | **retirée** de l'accueil, **toujours vivante** sur `/faq` | doublon d'une page existante | déplacée (page existante) |
| 16 | Recherchez votre véhicule (CTA final) | **retirée** | doublon des CTA du hero et de la sélection | retirée — voir § 5 |
| — | **Voiture du mois** (`CarOfMonthSection`) | **retirée** | absente de la liste des 16 blocs mesurés en phase 0, mais bien présente dans `page.tsx` d'origine | **restaurée** avec son curseur |
| — | **Bande d'avis** (`ReassuranceStrip`) | **retirée** puis remplacée par `HomeReviews` | aucun profil d'avis vérifié configuré | masquée tant que les données sont vides (§ 4) |

Deux sections n'apparaissaient pas dans le tableau des 16 blocs de l'audit
(« Voiture du mois », bande d'avis) : le tableau mesurait des blocs de plus
de 300 px, or la « Voiture du mois » n'était rendue qu'à condition qu'une
fiche de flotte corresponde **exactement** à la marque, au modèle et au
millésime déclarés — une condition qui échoue avec le parc actuel
(Peugeot 208 de 2024 en base, 2026 attendu). Sa logique est conservée et
assouplie : même marque + même modèle, le millésime devenant une
préférence. Voir `src/lib/car-of-month.ts`.

---

## 2. Restauration — ce qui est revenu, et dans quelle forme

### 2.1 Arrivée aéroport (`src/components/site/home/home-airport.tsx`)

| Élément d'origine | Restauré |
| --- | --- |
| Choix de l'aéroport (Rabat-Salé / Mohammed V) | onglets radio, navigation aux flèches, `aria-selected` |
| Quatre étapes | 4 étapes (aéroport · vol et heure · coordonnées · relecture), fil d'étapes numéroté, `aria-current="step"`, focus sur le titre à chaque étape |
| Message WhatsApp généré | même gabarit que `/aeroport` : une ligne par information, véhicule optionnel, siège bébé, ouverture de WhatsApp avec un brouillon — **aucun envoi automatique, aucun stockage** |
| Relecture | message affiché dans l'étape 4 **et** dans une marge collante, avec les boutons WhatsApp et « Appeler l'agence » |
| Repli | si le numéro n'est pas configuré : message d'erreur explicite, bouton désactivé |
| Lien vers la page complète | « Ouvrir la page Arrivée aéroport » → `/aeroport` |

Vérifié en pilotant réellement le formulaire (navigateur, 390 px) : blocage
des étapes incomplètes avec deux messages d'erreur, progression, génération
du message, lien `wa.me` complet, retour arrière.

### 2.2 Voiture du mois (`src/components/site/home/home-car-of-month.tsx`)

- curseur extérieur / intérieur réintroduit (souris, doigt, clavier ←→, Début/Fin), sur une image unique ;
- plaque « Intérieur » / « Extérieur », poignée visible, `role="slider"` avec `aria-valuenow` ;
- caractéristiques **lues dans la flotte** (5 places, Manuelle, Essence) — aucune valeur inventée ;
- tarif journalier TTC du véhicule correspondant (250 MAD / jour) et nom du véhicule ;
- mention **« Photos de modèle non contractuelles »** : les deux visuels sont des photos de modèle ;
- deux sorties : la fiche du véhicule et WhatsApp.

### 2.3 Showroom + Notre sélection (`src/components/site/home/home-showcase.tsx`)

Une seule section pour les deux blocs d'origine :

- un représentant **par catégorie** de la flotte disponible, du tarif le plus élevé au plus bas ;
- « dès X MAD / jour » + bouton « Réserver » sur chaque panneau ;
- compteur « 1 / 6 », flèches, **pause du défilement automatique**, arrêt au survol et au focus, clavier ← → Début Fin, `aria-live` sur le compteur ;
- `prefers-reduced-motion` : aucune rotation automatique ;
- les panneaux inactifs sont hors tabulation et hors arbre d'accessibilité ;
- photos de modèle + mention « non contractuelles » ; panneau typographique quand il n'y a pas de photo.

### 2.4 Nos véhicules par usage (`src/components/site/home/home-usages.tsx`)

Mêmes entrées et mêmes liens que la mosaïque d'origine (« En famille » →
`/vehicules?categorie=SUV`, « Affaires » et « Plaisir » →
`/vehicules?categorie=Premium`), **sans aucune photo de personne** : une
photo de flotte quand la catégorie en contient une, sinon un cartouche
typographique (numéro en filigrane, filet doré, catégorie et nombre réel de
véhicules).

> Note honnête : « Affaires » et « Plaisir » pointaient déjà tous les deux
> vers la même catégorie `Premium` avant la refonte (il n'existe pas de
> catégorie « Affaires » ni « Plaisir » en base). Le comportement est
> conservé à l'identique, il n'a pas été corrigé au passage.

---

## 3. « Des repères concrets » → « Ce qui compte, une fois sur la route. »

**Confirmé : oui, c'est un remplacement, pas un déplacement.**

| Avant | Après |
| --- | --- |
| `t.advantages` — surtitre « Fonctionnalités », titre « Des repères concrets avant votre demande », 4 cartes : flotte publiée, tarif calculé, disponibilité contrôlée, demande en ligne | `t.chrome.why` — surtitre « Pourquoi nous », titre « Ce qui compte, une fois sur la route. », une grande photo + 3 faits : prix TTC annoncé, sans carte de crédit, livré où vous êtes |

Ce qui a changé, et pourquoi c'était justifié : les quatre cartes décrivaient
le fonctionnement du logiciel (« le formulaire transmet les informations
saisies au système de réservation ») — un discours d'outil interne, pas une
promesse client. Les trois faits actuels sont vérifiables et engagent
l'agence. **Le contenu d'origine reste disponible** dans
`t.advantages.items` (dictionnaires FR/AR/EN) : rien n'a été effacé, la
section a été recomposée. Si tu préfères retrouver les quatre repères,
c'est une ligne de JSX à changer — dis-le-moi.

---

## 4. Catégorie « Utilitaire » — vérifiée

| Point | État |
| --- | --- |
| Carte d'accueil | présente, **sans photo** (catalogue `category-media.ts` : seules citadine, SUV et premium ont un visuel) — carte typographique sur encre, cohérente avec la règle actuelle |
| Compteur | « 1 véhicule » |
| Lien | `/vehicules?categorie=Utilitaire` → filtre correctement : **1 fiche** (Renault Kangoo 2022, 400 MAD / jour) |
| Fiche véhicule | accessible, réservable |
| Textes | FR « Utilitaire », AR « نفعية », EN « Van » |

Aucune catégorie de la flotte n'est donc perdue. « Utilitaire » n'a pas de
photo parce qu'aucun visuel n'a été fourni pour cette catégorie : c'est la
règle « Utilitaire reste sans image » tenue depuis la phase 1.

---

## 5. Sections retirées qui ne sont **pas** revenues — à trancher

Ces quatre blocs étaient soit des doublons, soit du décor. Ils sont listés
ici pour que la décision soit explicite, pas subie :

1. **Une demande professionnelle (`ProSection`)** — devis entreprises, avec
   formulaire e-mail/WhatsApp. Il n'existe **aucune page** qui le porte
   aujourd'hui : c'est la seule véritable perte fonctionnelle. Trois
   options : (a) le remettre sur l'accueil, (b) lui créer une route
   `/entreprises`, (c) le supprimer définitivement. **Rien n'a été fait
   sans ton accord.**
2. **FAQ de l'accueil** — vit sur `/faq`, liée depuis le menu et le pied de
   page. Doublon d'une page existante.
3. **CTA final « Recherchez votre véhicule »** — doublon des CTA du hero,
   du carrousel et du parcours.
4. **Bande « musée de la marque »** — décor sans information (365 px).

---

## 6. Ce qui reste masqué faute de données

| Section | Condition d'affichage | État actuel |
| --- | --- | --- |
| **Avis** (`HomeReviews`) | au moins un profil vérifié dans `lib/reviews.ts` | **masquée** — aucun profil Google / Trustpilot configuré |
| **Voiture du mois** | une fiche de flotte réservable de la même marque et du même modèle | affichée (Peugeot 208, 250 MAD / jour) |
| **Showroom** | au moins un véhicule réservable | affiché (6 panneaux) |
| **Par usage** | — | affiché (3 cartes) |
| **Arrivée aéroport** | un numéro WhatsApp configuré pour l'étape 4 | affichée ; sans numéro, le bouton final est désactivé et le dit |

---

## 7. Ordre final de l'accueil

```
1  Hero (photo BMW, barre de réservation en verre, CTA rouge)     #hero
2  Outils — Réserver · WhatsApp · Appeler · Notre agence
3  Parcourir par catégorie (2,4:1, utilitaire typographique)
4  Voiture du mois — curseur extérieur / intérieur
5  Showroom + Notre sélection — un carrousel de la flotte          #flotte
6  Nos véhicules par usage — famille · affaires · plaisir
7  Pourquoi nous — une photo, trois faits
8  Arrivée aéroport — 4 étapes + message WhatsApp                 #arrivee
9  Réserver en 3 étapes                                            #reservation
10 Avis (masquée sans profil vérifié)
11 Agence — coordonnées réelles + carte
```

Hauteurs mesurées à 390 px : **9 824 px** (FR), **9 467 px** (AR) — contre
12 879 px à l'origine, avec sept sections de plus qu'avant la
restauration (7 024 px).

---

## 8. Composition du hero sur téléphone

Constat (390 × 844) : la photo était cadrée sur la calandre et les optiques,
et le bloc de texte — sur-titre compris — venait s'asseoir dessus.

Correction (`src/app/hero-cinema.css`, bloc 9) : en portrait ≤ 1023 px, la
photographie occupe une **bande de 52 svh** en haut, cadrée pour montrer la
voiture entière, et le texte vit **sous la photo sur l'encre pleine**. Plus
aucun texte ne touche la carrosserie. La jonction photo → encre est un
dégradé court. Les règles de bureau (≥ 1024 px) sont inchangées.

---

## 9. Contrôles de non-régression de cette passe

| Contrôle | Résultat |
| --- | --- |
| `npx tsc --noEmit` | 0 erreur |
| `next build` (démo QA) | ✓ 94/94 pages |
| Lighthouse `/` et `/ar` (390, simulation) | perf 72 / 79, **a11y 100, 0 audit en échec**, BP 96 |
| Tunnel aéroport (4 étapes) | blocage, erreurs, progression, message, lien `wa.me`, retour : OK |
| Carrousel showroom | clavier ← → Début Fin, compteur et `aria-live`, pause/reprise, `tabindex` des panneaux inactifs : OK |
| Liens par usage | `/vehicules?categorie=SUV` → 3 ; `Premium` → 2 ; `Utilitaire` → 1 |
| FR / AR | textes complets, RTL, sens des flèches, pause et focus |

Captures 390 px, de haut en bas, FR et AR :
`docs/refonte/phase-accueil/apres/` (12 tranches par langue + la page
entière en un fichier).
