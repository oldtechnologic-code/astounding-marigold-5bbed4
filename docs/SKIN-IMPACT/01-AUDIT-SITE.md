# Phase 1 — Audit du site Ahmed Red Cars

## 1. Cartographie des pages

Toutes les pages vivent sous `src/app/[lang]/…` (une version par langue : `/` FR,
`/ar/` AR, `/en/` EN — réécriture par `src/middleware.ts`).

| Route | Fichier | Composants d'affichage |
| --- | --- | --- |
| `/` | `page.tsx` | `Hero`, `QuickBooking`, `ReassuranceStrip`, `FleetShowroom`, `AirportHomeSection`, `CarOfMonthSection`, `SignatureSection`, `ShowroomWheel`, `ProcessSection`, `AtoutsSection`, `TravelAdvisorSection`, `TestimonialsSection`, `ChauffeurSection`, `FaqSection`, `ProSection`, `ContactSection`, `MobileBookingBar` |
| `/vehicules` | `vehicules/page.tsx` | `ClientPageHeader`, `FleetExplorer` (recherche, filtres, grille) |
| `/vehicules/[slug]` | `vehicules/[slug]/page.tsx` | `ClientPageHeader`, `VehicleDetailClient` (galerie, specs, prix, CTA) |
| `/reservation/[slug]` | `reservation/[slug]/page.tsx` | `ReservationHero`, `BookingForm` → `BookingCard`, `BookingCustomerFields`, `BookingLocationSelect`, `PickupSelector` |
| `/reservation/confirme/[reference]` | … | `ConfirmationClient` |
| `/contact` | `contact/page.tsx` | `ClientPageHeader`, `ContactPageClient` → `ContactForm`, carte Google |
| `/services` | `services/page.tsx` | `ServicesPageClient` |
| `/a-propos` | `a-propos/page.tsx` | `AboutClient` |
| `/faq` | `faq/page.tsx` | `FaqPageClient` → `FaqAccordion` |
| `/aeroport` | `aeroport/page.tsx` | `AirportPageClient` → `AirportHero`, `AirportCarousel` |
| `/location-avec-chauffeur` + `/car-rental-with-driver` | … | `ChauffeurPage` / `ChauffeurPageClient` → `ChauffeurForm`, `TravelAdvisorAccordion` |
| `/mentions-legales` | … | `MentionsLegalesClient` |
| `/signature/[token]` | … | `SignaturePortalClient` → `SignaturePad` |
| `/booking-test`, `/fleet-test` | pages internes de test |
| 404 | `not-found.tsx`, `[lang]/not-found.tsx` |

## 2. Composants transverses

- **En-tête** `navbar.tsx` — pilule de verre dépoli mobile (transparente sur le hero,
  encre après 40 px de défilement, compacte à 50 px), menu burger plein écran
  (déploiement circulaire), navigation desktop, `LangSwitcher`, CTA réservation,
  WhatsApp, téléphone. États : `scrolled`, `compact`, `open`, `shine`.
- **Pied de page** `footer.tsx` (`arcf*`) — 4 colonnes de liens, logo, 2 pilules, copyright.
- **Primitives** `src/components/ui/*` : `Button` (cva + `buttons.css`), `Card`, `Badge`,
  `Input`, `DateTimeField`, `SectionHeading`, `Stepper`, `StickyPill`, `BrandLockup`,
  `BrandName`, `BrandSignature`.
- **Mouvement** `reveal.tsx`, `pro-reveal.tsx`, `chauffeur-reveal.tsx`,
  `route-transition.tsx` (respectent déjà `prefers-reduced-motion`).
- **Réservation** `fleet-search.tsx` (`BookingSearchProvider` + `useBookingSearch`),
  `booking-card.tsx` (prix, dates, options), `booking-form.tsx` (POST), `price-tag.tsx`.
- **Données** `use-live-vehicles.ts`, `getVehicles`/`getAgency` (`lib/repo.ts`),
  routes `/api/public/*`.

## 3. Sections de l'accueil (ordre réel)

1. `Hero` — carrousel 3 slides, H1, CTA, pastilles prix, montant de réservation mobile.
2. `QuickBooking` (`#reservation`) — barre de recherche partagée avec le hero.
3. `ReassuranceStrip` — 3-4 arguments.
4. `FleetShowroom` — carrousel de véhicules à focus central.
5. `AirportHomeSection` — arrivée aéroport + 2 tuiles photo.
6. `CarOfMonthSection` — véhicule du mois (piloté par `lib/car-of-month.ts`).
7. `SignatureSection` — « La route, c'est nous. »
8. `ShowroomWheel` — roue 3D de panneaux véhicules.
9. `ProcessSection` — 3 étapes.
10. `AtoutsSection` — 3 cartes-liens + bandeau marques.
11. `TravelAdvisorSection` — configurateur (intentions, sièges, résultats).
12. `TestimonialsSection` — avis.
13. `ChauffeurSection` — chapitre « Le Maroc, côté passager ».
14. `FaqSection` — accordéon.
15. `ProSection` — espace professionnel (`#pro`).
16. `ContactSection` — CTA final + coordonnées.
17. `MobileBookingBar` — barre fixe mobile.

## 4. Checklist de non-régression (à revérifier après la peau)

1. **Routes** : toutes les URL ci-dessus répondent 200 (FR/AR/EN), y compris
   les redirections `middleware.ts` et les slugs localisés.
2. **Langues** : changement FR ↔ AR ↔ EN, persistance, `<html lang dir>`, RTL,
   contenus des dictionnaires, slugs arabe/anglais (`CHAUFFEUR_SLUGS`).
3. **Réservation** : recherche (agence, dates) → véhicule → formulaire → POST
   `/api/public/reservations` → page de confirmation ; messages d'erreur ;
   reprise après erreur ; calcul de prix (`test:pricing`).
4. **Disponibilités** : `/api/public/availability` (dates bloquées, véhicule indisponible).
5. **Contact** : `/api/public/contact`, `/api/public/quote-pro`, validation Zod,
   anti-spam, messages de succès/erreur.
6. **Chauffeur / aéroport** : formulaires et liens WhatsApp (`wa.me` + message).
7. **Signature** : `/signature/[token]`, canvas, envoi.
8. **SEO** : `generateMetadata` par page, `alternates`, JSON-LD, `sitemap.ts`, `robots.txt`.
9. **Analytics** : `@vercel/analytics`, `@vercel/speed-insights`.
10. **Accessibilité** : skip-link, focus visible, `aria-*`, contrastes AA,
    cibles ≥ 44 px, `prefers-reduced-motion`.
11. **Performance** : images `next/image` (srcset, sizes), LCP du hero, CLS.
12. **RTL** : miroir des colonnes, flèches (`rtl-flip`), marges logiques.

## 5. Dettes constatées (utiles à la refonte)

- Sept feuilles d'habillage se surchargent ; plusieurs jetons sont redéfinis 2 à 3 fois.
- `--font-heading` pointe sur **Barlow Condensed**, jamais chargée : les titres
  tombent sur `Arial Narrow`/`sans-serif`. La peau corrige cela (Manrope auto-hébergée).
- `--font-sans` déclare `"Inter"` sans jamais la charger : le texte tombait sur
  la police système. La peau charge Inter (auto-hébergée).
- Les polices étaient récupérées chez Google **au build** (`next/font/google`) :
  build non reproductible hors ligne. Passage en auto-hébergement.
