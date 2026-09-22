import { getVehicles, getAgency } from "@/lib/repo";
import {
  Hero,
  StatsBar,
  QuickBooking,
  HeroTestimonial,
  FleetShowroom,
  PromoBanner,
  SignatureSection,
  AdvantagesSection,
  PickupSection,
  ProcessSection,
  TestimonialsSection,
  FaqSection,
  ContactSection,
} from "@/components/site/sections";

// Revalider toutes les 60s pour rester cohérent avec la base (les nouveaux
// véhicules / prix apparaissent sans redéploiement). En production le site
// lit la vraie base Supabase ; en préview hors-ligne il utilise le seed.
export const revalidate = 60;

/**
 * PAGE D'ACCUEIL — un récit, pas une succession de blocs.
 *
 * Composition pensée SUR LE TÉLÉPHONE d'abord :
 *   MARQUE + VOITURE       → l'émotion automobile, plein écran
 *   RÉSERVER               → l'action, avant tout argumentaire
 *   LA COLLECTION          → le showroom, en rail aimanté
 *   BANNIÈRE PROMO         → « Réservations en 2 minutes », le conversions
 *   SIGNATURE              → le moment cinématographique
 *   POURQUOI               → la raison, en registres à filets
 *   LIEU DE PRISE EN CHARGE→ le choix du point, compact et dynamique
 *   PROCESS / AVIS / FAQ   → la réassurance
 *   CONTACT + DERNIÈRE ACTION → la conclusion, sur l'encre
 *
 * Aucune donnée n'est inventée : véhicules, catégories, tarifs, statuts,
 * adresse et coordonnées viennent de la base (ou du repli réel exporté).
 */
export default async function HomePage() {
  const [vehicles, agency] = await Promise.all([
    getVehicles({ includeUnavailable: true }),
    getAgency(),
  ]);

  return (
    <>
      <Hero />
      <QuickBooking />
      <HeroTestimonial />
      <StatsBar vehicles={vehicles} />
      <FleetShowroom vehicles={vehicles} />
      {/* Bannière promo « Réservations en 2 minutes » — immédiatement
          après la flotte, avant la section signature (inchangée). */}
      <PromoBanner />
      <SignatureSection vehicles={vehicles} />
      <AdvantagesSection />
      <PickupSection />
      <ProcessSection />
      <TestimonialsSection />
      <FaqSection />
      <ContactSection agency={agency} />
    </>
  );
}
