# Phase 3 — Mapping « section de référence → ma section »

Deux principes :
1. **Aucune section n'est ajoutée.** Si la référence a un bloc que le site n'a pas,
   il est signalé « sans équivalent » et n'est pas créé (règle 3).
2. Si j'ai une section que la référence n'a pas, elle est **réécrite dans le même
   langage visuel** (mêmes échelles, mêmes composants).

## 1. Accueil

| Référence (histrips.com) | Ma section / mon composant | Écart à traiter |
| --- | --- | --- |
| Bandeau d'annonce (bande encre + compte à rebours) | — | **Sans équivalent** : non ajouté (pas de compte à rebours, pas de bandeau promo) |
| En-tête collant : logo à gauche, liens au centre, icônes à droite, menus déroulants | `Navbar` (pilule mobile + barre desktop) | Barre pleine largeur, hauteur 72 px desktop / 64 px mobile, logo à gauche, liens 14 px 600, CTA pilule rouge à droite ; filet 1 px + ombre douce au défilement. **Pas de mega-menu** (mes liens sont de simples liens) |
| Hero plein cadre, titre massif, CTA pilule, badges de note | `Hero` (3 slides) | Typo gras grotesque (au lieu du serif/condensé), CTA pilule, pastilles en chips translucides, overlay plus bas, flèches/indicateurs discrets |
| Bandeau « as seen / athlètes » (avatars ronds) | `ReassuranceStrip` + `BrandsStrip` (atouts) | Bandeau déjà existant : restylé en rangée de preuves (icône ronde + libellé 12 px capitales) |
| « Shop HiStrips » : titre centré + onglets pilules + grille 4 colonnes | `FleetShowroom` (carrousel focus) + `FleetExplorer` (page flotte) | En-tête de section centré gras, onglets/filtres en pilules, cartes véhicules recadrées (média 4:3, badge « dès X MAD » en haut à gauche, CTA pleine largeur). Le carrousel est **conservé** (interaction existante) |
| Carte produit (média, badge −%, note ★, titre, prix barré, CTA) | `FleetVehicleCard`, `vehicle-card`, `ShowroomWheel` panels | Même anatomie : badge promo → « DÈS 250 MAD / JOUR », note → specs, prix barré → prix total en promotion si présent, CTA pleine largeur pilule |
| Bloc éditorial image + texte | `AirportHomeSection`, `ChauffeurSection`, `TravelAdvisorSection` | 2 colonnes 50/50, image plein bord arrondie, texte à gauche, CTA pilule |
| Carrousel d'avis | `TestimonialsSection`, `TestimonialSwitcher` | Cartes filet 1 px, étoiles rouges, flèches rondes 48 px, auteur en 13 px |
| FAQ accordéon séparé par filets | `FaqSection`, `FaqAccordion` | Filets 1 px pleine largeur, chevron rond 28 px qui pivote, titre 16 px 600 |
| Bande newsletter / CTA final | `ContactSection`, `ProSection` | Bande encre avec titre court et CTA pilule (contenu conservé, pas de champ newsletter inexistant) |
| Pied de page : 4 colonnes + mentions + réseaux | `Footer` (`arcf*`) | 4 colonnes + logo, titres 11 px capitales, liens 15 px, 2 pilules, zone légale sur un filet |
| — (pas dans la référence) | `QuickBooking`, `CarOfMonthSection`, `SignatureSection`, `ShowroomWheel`, `ProcessSection`, `AtoutsSection`, `TravelAdvisorSection`, `ChauffeurSection` | Adaptés au langage visuel : cartes filet 1 px sans ombre, pastilles pilules, titres gras serrés, images arrondies |

## 2. Pages secondaires

| Référence | Ma page | Écart à traiter |
| --- | --- | --- |
| Page collection : fil d'Ariane, H1, filtres pilules, grille | `/vehicules` (`ClientPageHeader` + `FleetExplorer`) | H1 à gauche, filtres en pilules, grille 3 colonnes desktop / 2 tablette / 1 mobile |
| Page produit : galerie, colonne d'achat collante, specs, avis, FAQ | `/vehicules/[slug]` (`VehicleDetailClient`) | Galerie arrondie, panneau de réservation collant (filet 1 px), specs en chips, CTA rouge pleine largeur |
| Tunnel de commande | `/reservation/[slug]` (`BookingForm`, `ReservationHero`) | Carte récap collante à droite, étapes en pilules, champs 52 px, CTA pleine largeur |
| Confirmation | `/reservation/confirme/[reference]` | Carte centrée, icône ronde, résumé espacé |
| Contact / support | `/contact`, `/faq`, `/services`, `/a-propos`, `/aeroport`, chauffeur | Même échelle : H1 gras, cartes filet 1 px, formulaires identiques |

## 3. Sans équivalent dans la référence (conservé tel quel, simplement habillé)

`ShowroomWheel` (roue 3D), `CarOfMonthSection`, `SignatureSection`,
`TravelAdvisorSection` (configurateur), `ProSection` (B2B), `MobileBookingBar`,
`SignaturePad` (signature électronique), `DemoBanner`.

## 4. Ce qui n'est **pas** repris de la référence

- Sa palette (bleu/noir boutique) → remplacée par nos jetons.
- Ses polices sous licence et son logo → remplacés par Inter / Manrope / Tajawal
  et le logo Ahmed Red Cars.
- Ses textes, photos, icônes, compte à rebours, newsletter, moteur de panier.
- Ses animations marketing (marquee infini, popups, scratch card).
