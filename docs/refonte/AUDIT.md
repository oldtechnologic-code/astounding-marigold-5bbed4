# Refonte Ahmed Red Cars — Phase 0 · Audit

**Date** : 30 octobre 2026 · **Périmètre** : site public `ahmed-red-cars`
(Next.js 15 App Router, React 19, Tailwind v4) · **Méthode** : lecture du code,
mesures sur le DOM réel (390 × 844 et 1440 × 900, `DEMO_MODE=true`), captures
d'écran, comptages automatisés.

Les captures « avant » sont dans `docs/refonte/avant/`.

---

## 1. Plan du site actuel

| URL | Contenu réel | État | Décision proposée |
| --- | --- | --- | --- |
| `/` | Accueil : **16 blocs**, 12 900 px de haut | Empilement, pas de composition | Recomposer (phase 2) |
| `/vehicules` | Liste + 5 filtres + tri + compteur global | Fonctionnel, très « tableau de bord » | Garder la logique, refaire surfaces (phase 3) |
| `/vehicules/[slug]` | Fiche : 1 bloc photo noir (aucune photo), specs, prix, CTA | Pas de galerie, pas de similaires, pas de barre mobile | Refaire (phase 3) |
| `/reservation/[slug]` | Assistant 3 étapes (Lieux · Dates · Coordonnées) + barre basse | Fonctionne ; pas de récapitulatif persistant | Refaire la mise en scène (phase 4) |
| `/reservation/confirme/[reference]` | Confirmation | Correct | Habillage léger |
| `/services` | Page services (chauffeur, aéroport, pro, longue durée…) | Générique, cartes répétées | Recomposer (phase 5) |
| `/aeroport` | Service aéroport RBA / CMN | Contenu réel | Conserver, réintégrer dans Services |
| `/location-avec-chauffeur` (fr, ar) · `/car-rental-with-driver` (en) | Mise à disposition, transfert, circuit + formulaire | Contenu réel | Conserver, réintégrer dans Services |
| `/contact` | Coordonnées + carte + formulaire | Correct mais froid | Fusion « Agence et contact » (phase 4) |
| `/a-propos` | Présentation de l'agence | Redondant avec l'accueil (« Ahmed Red Cars » + « Votre voyage, notre passion ») | **Fusion dans Agence et contact** → redirection 301 |
| `/faq` | 8 questions réelles | Bon contenu | Conserver, restyler |
| `/mentions-legales` | Mentions + ancres `#donnees`, `#cookies` | Obligatoire | Conserver tel quel |
| `/signature/[token]` | Signature électronique du contrat | Interne, hors refonte visuelle | Ne pas toucher |
| `/booking-test`, `/fleet-test` | 404 sauf variable d'environnement de test | Correct | Ne pas toucher |
| `[...rest]` | 404 | — | — |
| **— aucune route —** | **« Tarifs et conditions »** | **Manquant** | **À trancher (§ 7)** |

Trois services existent réellement et sont référencés dans le menu :
**aéroport**, **location avec chauffeur**, **offre entreprises**. Aucun autre
service ne doit être ajouté.

---

## 2. Mesures

### 2.1 Accueil — l'empilement

| # | Bloc (titre réel) | Hauteur 1440 | Photos | CTA |
| --- | --- | --- | --- | --- |
| 1 | Hero « L'élégance de choisir. » | 900 | 1 | 2 |
| 2 | Barre de réservation rapide | 170 | 0 | 2 |
| 3 | Parcourir par catégorie | 619 | 3 | 0 |
| 4 | Notre sélection | 1 016 | 0 | 1 |
| 5 | Faites tourner la flotte (showroom 3D) | 1 028 | 0 | 4 |
| 6 | Des repères concrets avant votre demande | 570 | 0 | 0 |
| 7 | Votre voyage, notre passion. | 1 687 | 3 | 0 |
| 8 | Une voiture. Une destination. | 962 | 0 | 0 |
| 9 | Décrivez votre trajet. | 1 132 | 1 | 1 |
| 10 | Une demande professionnelle | 809 | 1 | 0 |
| 11 | Une demande en 3 étapes | 661 | 0 | 0 |
| 12 | Prise en charge à l'aéroport | 820 | 8 | 1 |
| 13 | Contactez-nous | 604 | 0 | 2 |
| 14 | Ahmed Red Cars (marque) | 365 | 0 | 0 |
| 15 | Questions fréquentes | 657 | 0 | 0 |
| 16 | Recherchez votre véhicule (CTA final) | 380 | 0 | 0 |

**Total : 12 949 px desktop, 12 879 px mobile, 16 blocs, 18 titres de niveau 2,
1 seul H1, 9 blocs sans aucune photographie.**

### 2.2 Autres pages

| Page | Hauteur | Photos réelles | Constat |
| --- | --- | --- | --- |
| Flotte | 3 490 px | **0** | 14 cartes noires avec initiales « DL », « BS », « MC » |
| Fiche véhicule | 1 676 px | **0** | Un grand rectangle noir à la place de la galerie |
| Réservation | 1 552 px | 0 | Assistant correct, aucune photo, aucun récap persistant |
| Contact | 1 724 px | 0 | Carte + coordonnées + bouton WhatsApp vert |

### 2.3 Poids et dette CSS

- **18 feuilles de style**, **16 305 lignes** : `globals.css` 5 450,
  `booking-onboarding.css` 1 706, `home-layout.css` 1 376, `hero-cinema.css` 1 250,
  `legacy-layers.css` 1 044, `mobile-nav.css` 782, `fleet.css` 700, `atelier.css` 617…
- **`!important`** : 63 (atelier), 53 (globals), 44 (buttons), 27 (legacy) — signe
  de couches qui se combattent.
- Empilement d'itérations successives : `legacy-layers` → `luxury-redesign` →
  `cinematic-motion` → `campaign-experience` → `atelier` → `hero-cinema`.
- **Palette réelle ≠ palette de la refonte** :

  | Rôle | Valeur en place | Valeur cible |
  | --- | --- | --- |
  | Encre | `#17191B` | `#0A0B0D` |
  | Fond clair | `#F7F6F3` (crème) | `#F7F7F6` (neutre) |
  | Accent | `#B7A17D` | `#B9A27A` |
  | Rouge | `#D92332` | `#D4202F` |

  Le fond crème est exactement ce que le brief interdit : il teinte toutes les
  sections claires du site.

### 2.4 Performance (indicative, serveur de développement)

Mesure bridée (4G 1,6 Mb/s, RTT 150 ms, CPU ×4) sur l'accueil mobile :
**TTFB 0,85 s · LCP 4,1 s · CLS 0**. Le chiffre n'est pas représentatif d'un
build de production (le serveur de dev compile à la volée) ; il sert de base de
comparaison en phase 6, où la cible est LCP < 2 s en build réel.

---

## 3. Motifs répétitifs (le vrai problème)

1. **Le même en-tête de section, onze fois** : filet + surtitre en petites
   capitales + titre serif + sous-titre, centré, à l'identique. Rien ne distingue
   « La flotte » de « Fonctionnalités » ou de « Parcours de réservation ».
2. **La même grille de cartes pour des contenus de nature différente** :
   catégories, avantages, étapes, aéroports, FAQ — tous en 4 colonnes arrondies.
3. **La numérotation 01 → 04** pour des « fonctionnalités » qui ne sont pas un
   parcours : elle fabrique une fausse hiérarchie.
4. **Trois modules de service concurrents** sur l'accueil (Travel/Chauffeur,
   Pro, Aéroport) qui se ressemblent sans se distinguer.
5. **Deux carrousels de flotte** sur la même page (« Notre sélection » +
   « Showroom 3D ») plus une « Voiture du mois » — trois manières de montrer des
   voitures, aucune n'est la bonne.
6. **Trois appels à l'action rouges « Réserver » visibles dans le premier écran**
   (en-tête, hero, barre mobile).
7. **Six liens différents vers `/vehicules`** avec six libellés.
8. **Deux blocs « 3 étapes »** sur la même page.
9. **Quatre formulaires concurrents** (réservation, devis pro, demande
   chauffeur, contact) présentés comme équivalents.
10. **Le prix n'arrive qu'au troisième écran**, alors que l'objectif du site est
    la réservation.

---

## 4. Hiérarchie faible — preuves

- **Aucune zone** : chaque bloc a le même poids (même padding vertical ~96 px,
  même largeur, même surtitre). L'œil ne trouve pas d'entrée après le hero.
- **La photo ne porte pas la page** : 9 blocs sur 16 n'ont aucune image ; les
  3 blocs qui en ont en alignent 3 ou 8 en vignettes.
- **Un seul H1**, 18 H2 : le plan de titres décrit un catalogue, pas un récit.
- **Aucune respiration différenciée** : pas de séquence clair / sombre / clair
  qui structure la lecture ; le fond crème est continu du bloc 2 au bloc 16.
- **Redondances de sens** : « Une demande en 3 étapes » (bloc 11) répète le
  contenu du bloc 6 « Des repères concrets » et le parcours de réservation.

---

## 5. Éléments génériques (réflexes de site généré)

| Élément | Où | Sort |
| --- | --- | --- |
| Cartes numérotées 01–04 | Accueil bloc 6 | Supprimé |
| Pastilles d'icônes en cercle | Catégories (avant refonte), avantages, contact | Supprimé |
| Badges « Disponible » verts | Fiche véhicule, cartes | Remplacé par un état typographique sobre |
| Bouton WhatsApp vert `#25D366` | Contact, menu, pied de page | Remplacé par l'action secondaire de la palette |
| Dégradés radiaux décoratifs | Section « Ahmed Red Cars » | Supprimé |
| Effet verre hors barre de réservation | En-tête mobile, cartes | Limité à la seule barre de réservation |
| Placeholders à initiales | 14 véhicules (flotte, sélection, fiche) | Emplacement photo sobre, aucune invention |
| Témoignages en dur | `content.ts`, `messages.testimonials` | Retirés (contenu non vérifié) |
| Ombres portées multiples | Cartes, boutons, pilules | Une seule élévation autorisée |

---

## 6. Contenus à risque (honnêteté commerciale)

- **Avis clients fabriqués** : trois témoignages nommés (« Youssef El Amrani »,
  « Sophie Dubois », « Karim Berrada ») existent en dur dans `src/lib/content.ts`
  et dans les dictionnaires. Ils ne sont **pas** affichés aujourd'hui
  (`REVIEW_PROFILES` est à `null`, la bande d'avis est masquée — c'est correct),
  mais le code les contient. À retirer.
- **Aucun avis identifiable** n'est configuré : la section « Avis » restera
  masquée tant que le client n'aura pas fourni un profil Google/Trustpilot réel.
- **`selection-seltos.webp`** montre un Kia Seltos qui **n'existe pas dans la
  flotte** enregistrée. Utilisable en éditorial seulement avec la mention
  « photos non contractuelles » — ou pas du tout.
- **14 véhicules sur 14 sans photo** (`imageUrl: null` dans les données de
  démonstration). Le site affiche donc partout des blocs à initiales.
- Les prix affichés (`basePriceDay` par catégorie) sont réels et calculés : rien
  à inventer.

---

## 7. Architecture cible (adaptée au réel)

| Page cible | Route | Source | Action |
| --- | --- | --- | --- |
| Accueil | `/` | refonte complète | 8 sections au lieu de 16 (§ 8) |
| Flotte | `/vehicules` | logique existante | refonte visuelle + compteurs par catégorie |
| Fiche véhicule | `/vehicules/[slug]` | idem | galerie, bandeau specs, prix daté, barre mobile, similaires |
| Réservation | `/reservation/[slug]` | idem | 3 étapes, récapitulatif fixe |
| **Tarifs et conditions** | **`/tarifs` (à créer)** | catégories + `content.ts` (TVA, caution, âge, annulation, km) | **décision requise** |
| Services | `/services` | `services-page-client` | regrouper aéroport, chauffeur, pro, longue durée |
| Agence et contact | `/contact` | `contact` + `a-propos` | fusion, redirection `/a-propos` → `/contact` |
| FAQ | `/faq` | `content.ts` | restyle |
| Mentions légales | `/mentions-legales` | inchangé | — |

**Menu cible (5 entrées)** : Flotte · Tarifs · Services · Agence · Contact,
avec WhatsApp et Appeler toujours accessibles. Les entrées actuelles
« Aéroport », « Chauffeur », « Pro / Entreprises », « À propos » sortent du menu
et deviennent des liens de la page Services (et du pied de page).

> ⚠️ **« Tarifs » n'existe pas aujourd'hui.** Deux options :
> **(A)** créer `/tarifs` — grille par catégorie (prix réels TTC), conditions
> réelles (caution, âge, TVA, annulation, km) et « photos non contractuelles » ;
> **(B)** faire de « Tarifs » une section de `/services`.
> Recommandation : **(A)**, c'est une page attendue par les visiteurs et elle
> existe déjà en contenu (FAO + `content.ts`) — à confirmer.

---

## 8. Accueil cible — 8 sections (au lieu de 16)

| # | Section | Ce qui change | Ce qui reste |
| --- | --- | --- | --- |
| 1 | Hero 100svh | déjà refait (PR #556) | photo BMW, barre de réservation, CTA |
| 2 | Rangée d'outils | nouveau : Réserver · WhatsApp · Appeler · Notre agence | liens réels |
| 3 | Catégories 2,4:1 | déjà refait (PR #557) + compteur par catégorie | 3 photos client |
| 4 | Sélection éditoriale | remplace « Notre sélection » **et** « Showroom 3D » **et** « Voiture du mois » | véhicules réels + prix |
| 5 | Pourquoi nous | remplace 3 blocs (repères, voyage/passion, marque) — 1 grande photo + 3 faits | faits vérifiables |
| 6 | Réservation 3 étapes | remplace 2 blocs redondants | parcours réel |
| 7 | Avis | **masquée** tant qu'aucun avis vérifié | — |
| 8 | Agence | carte, horaires, WhatsApp | données agence |

Disparaissent : barre de recherche rapide en doublon du hero, « Des repères
concrets », « Une voiture. Une destination. », le module chauffeur de l'accueil,
le module pro de l'accueil, la FAQ de l'accueil (elle vit sur `/faq`), le CTA
final en doublon, la bande « musée de marque ».

**Gain estimé** : ~12 900 px → ~6 000 px, 9 blocs sans photo → 3, 18 H2 → 8.

---

## 9. Photos : ce qui existe, ce qui manque

### 9.1 Disponible et utilisable

| Fichier | Sujet | Usage |
| --- | --- | --- |
| `public/hero/cinema/*` | BMW rouge, coucher de soleil | hero accueil (déjà en place) |
| `public/images/categories/{citadine,premium,suv}.webp` | MINI, BMW M4, Jeep Compass | cartes catégories (déjà en place) |
| `public/images/categories/selection-seltos.webp` | Kia Seltos (hors flotte) | éditorial avec mention |
| `public/fleet-real/` (7 fichiers) | Peugeot 208 (×2), Peugeot 308, Seat Ateca (×2), Hyundai Tucson | **portraits 3/4 avant uniquement** |
| `public/images/atouts-flotte-4-voitures*` | quatre voitures | « Pourquoi nous » |
| `public/images/famille-route-1080.webp` | famille en route | éditorial |
| `public/airport/*`, `public/images/aeroports/*` | aéroports RBA / CMN | page Services |
| `public/images/chauffeur-banner.webp`, `espace-pro-interieur.jpg` | chauffeur, espace pro | Services |

### 9.2 Manquant par véhicule (5 vues demandées)

Légende : `3/4` = trois-quarts avant · `P` = profil · `A` = arrière ·
`I` = intérieur · `D` = détail. ✅ = fichier présent, ❓ = à vérifier auprès du
client, ✖ = à fournir.

| Véhicule | Catégorie | 3/4 | P | A | I | D |
| --- | --- | --- | --- | --- | --- | --- |
| Dacia Logan 2023 | Économique | ✖ | ✖ | ✖ | ✖ | ✖ |
| Dacia Sandero 2022 | Économique | ✖ | ✖ | ✖ | ✖ | ✖ |
| Volkswagen Polo 2023 | Économique | ✖ | ✖ | ✖ | ✖ | ✖ |
| Peugeot 208 2024 | Économique | ✅ | ✖ | ✖ | ✖ | ✖ |
| Renault Clio 5 2024 | Citadine | ✖ | ✖ | ✖ | ✖ | ✖ |
| Hyundai i10 2023 | Citadine | ✖ | ✖ | ✖ | ✖ | ✖ |
| Renault Mégane 2023 | Berline | ✖ | ✖ | ✖ | ✖ | ✖ |
| Peugeot 308 2024 | Berline | ✅ | ✖ | ✖ | ✖ | ✖ |
| Hyundai Tucson 2024 | SUV | ✅ | ✖ | ✖ | ✖ | ✖ |
| Kia Sportage 2023 | SUV | ✖ | ✖ | ✖ | ✖ | ✖ |
| Dacia Duster 2023 | SUV | ✖ | ✖ | ✖ | ✖ | ✖ |
| Mercedes Classe C 2024 | Premium | ✖ | ✖ | ✖ | ✖ | ✖ |
| BMW Série 3 2023 | Premium | ✖ | ✖ | ✖ | ✖ | ✖ |
| Renault Kangoo 2022 | Utilitaire | ✖ | ✖ | ✖ | ✖ | ✖ |

**Besoins : 67 photos (14 × 5 − 3 déjà là).** Priorité : SUV et Premium (ce sont
les cartes qui portent la page), puis Citadine, puis Utilitaire.

> Les 3 fichiers existants ne sont pas branchés en production (les données de
> démonstration n'ont pas d'`imageUrl`) et leur origine doit être confirmée
> avant usage : ce sont peut-être des visuels de test.

---

## 10. Risques techniques

| Risque | Détail | Traitement |
| --- | --- | --- |
| Palette globale | 16 000 lignes de CSS consomment `--brand-*` / `--ds-*` | phase 1 : re-ancrer les tokens, migrer section par section |
| Feuilles concurrentes | 18 fichiers, `!important` nombreux | nouvelle couche unique par page, suppression progressive |
| RTL | thème arabe par bascule de familles de polices | à vérifier section par section (phase 5) |
| i18n | `messages.ts` = 3 826 lignes (FR + AR) et `messages-en.ts` 1 329 ; ASYMÉTRIE | phases 1–5 : clés ajoutées dans les 3 dictionnaires |
| Réservation | assistant 3 étapes + API réelle | aucune régression tolérée (phase 4, QA) |
| Analytics | **aucun outil installé** | ajouter un émetteur `dataLayer`/`CustomEvent` neutre, sans dépendance |
| Données structurées | `AutoRental` (layout) ✓, `Product` sur la fiche (à passer en `Vehicle` + `Offer`) | phase 3 |
| Visuels | 67 photos manquantes | emplacements sobres, aucun visuel inventé |

---

## 11. Plan des phases

| Phase | Livrable | Validation |
| --- | --- | --- |
| **0** | Ce document + captures « avant » | **STOP — maintenant** |
| 1 | Tokens uniques (palette cible), typographie, échelle d'espacement, rayons, durées ; en-tête fin + menu plein écran ; pied de page | captures 390/1440 FR + AR |
| 2 | Accueil (8 sections) | captures + mesures de contraste |
| 3 | Flotte (compteurs, tri, formats alternés) + fiche (galerie, specs, prix daté, barre mobile, similaires) | captures + parcours clavier |
| 4 | Réservation (3 étapes, récap fixe, alternative WhatsApp) + Agence et contact | parcours complet testé |
| 5 | Tarifs, Services, FAQ + AR/EN/RTL complets | revue AR/RTL |
| 6 | QA : Lighthouse mobile ≥ 95, CLS, LCP < 2 s, avant/après 390/1440 FR/AR, aucune régression | rapport final |

---

## 12. Ce qu'il faut trancher avant la phase 1

1. **Page « Tarifs et conditions »** : créer `/tarifs` (recommandé) ou l'annexer
   à `/services` ?
2. **`/a-propos`** : fusionner dans « Agence et contact » (redirection 301) ou la
   garder comme page distincte ?
3. **Photos** : qui fournit les 67 vues ? En attendant, les cartes véhicules
   restent des emplacements sobres (pas d'initiales, pas d'image inventée).
4. **Avis** : confirmez-vous qu'aucun avis public n'est disponible (section
   masquée) ? Si un profil Google existe, l'URL et la note suffisent.
5. **Mention « Photos non contractuelles »** : à afficher sur la flotte et la
   fiche tant que les photos ne montrent pas les véhicules réels ?
6. **Analytics** : quel outil est prévu (GA4, Plausible, autre) ? À défaut,
   j'émets des événements neutres `arc:cta` prêts à être branchés.
