import { getVehicles, getAgency } from "@/lib/repo";
import { fallbackOnRepositoryUnavailable, publicAgencyFallback } from "@/lib/static-fallbacks";
import {
  Hero,
  TrustRow,
  QuickBooking,
  FleetShowroom,
  SignatureSection,
  AdvantagesSection,
  TravelAdvisorSection,
  PickupSection,
  ProSection,
  ProcessSection,
  TestimonialsSection,
  FaqSection,
  ContactSection,
} from "@/components/site/sections";
import { MoreThanARentalSection, Ride3StepsSection } from "@/components/site/mobile-sections";
import { MobileBookingBar } from "@/components/site/mobile-booking-bar";

// Revalider toutes les 60s pour rester cohérent avec la base (les nouveaux
// véhicules / prix apparaissent sans redéploiement). En production le site
// lit la vraie base Supabase ; si la base est indisponible pendant un build
// statique, les listes échouent fermées (vides) au lieu d'inventer une dispo.
export const revalidate = 60;

/**
 * PAGE D'ACCUEIL — un récit, pas une succession de blocs.
 */
export default async function HomePage() {
  const [vehicles, agency] = await Promise.all([
    getVehicles({ includeUnavailable: true }).catch(fallbackOnRepositoryUnavailable([], "home:vehicles")),
    getAgency().catch(fallbackOnRepositoryUnavailable(publicAgencyFallback, "home:agency")),
  ]);

  return (
    <>
      <Hero />
      <QuickBooking />
      <TrustRow vehicles={vehicles} />
      {/* Deux sections MOBILES uniquement (sm:hidden) : la promesse
          numérotée (« Plus qu'une location ») puis le parcours en
          cartes (« Roulez en 3 étapes »), juste avant la collection —
          le récit mène droit aux véhicules. */}
      <MoreThanARentalSection />
      <Ride3StepsSection />
      <FleetShowroom vehicles={vehicles} />
      {/* La carte sombre « Réservez en 3 étapes, en 2 minutes » vit DANS
          la section de prise en charge : elle ouvre le bloc en annonçant
          le parcours, et le sélecteur qui suit en est l'étape 1 (barre de
          progression + badge « Étape 1 sur 3 » au-dessus du titre
          « Votre arrivée, notre priorité »). */}
      <PickupSection />
      <SignatureSection />
      <AdvantagesSection />
      <TravelAdvisorSection vehicles={vehicles} />
      <ProSection vehicles={vehicles} agency={agency} />
      <ProcessSection />
      <TestimonialsSection />
      <FaqSection />
      <ContactSection agency={agency} />
      {/* Barre fixe « Réserver » — téléphone uniquement (sm:hidden). */}
      <MobileBookingBar phone={agency.phone} />
    </>
  );
}
