import { existsSync } from "node:fs";
import { join } from "node:path";
import { getVehicles, getAgency } from "@/lib/repo";
import { fallbackOnRepositoryUnavailable, publicAgencyFallback } from "@/lib/static-fallbacks";
import {
  Hero,
  QuickBooking,
  FleetShowroom,
  SignatureSection,
  BackSoonSection,
  ProSection,
  ProcessSection,
  AtoutsSection,
  BrandsStrip,
  TravelAdvisorSection,
  TestimonialsSection,
  FaqSection,
  ContactSection,
} from "@/components/site/sections";
import { ReassuranceStrip } from "@/components/site/reassurance-strip";
import { ComingSoonBand } from "@/components/site/coming-soon-band";
import { AirportHomeSection } from "@/components/site/airport-home-section";
import { ShowroomWheel } from "@/components/site/showroom-wheel";
import { MobileBookingBar } from "@/components/site/mobile-booking-bar";
import { CarOfMonthSection } from "@/components/site/car-of-month";

// Revalider toutes les 60s pour rester cohérent avec la base (les nouveaux
// véhicules / prix apparaissent sans redéploiement). En production le site
// lit la vraie base Supabase ; si la base est indisponible pendant un build
// statique, les listes échouent fermées (vides) au lieu d'inventer une dispo.
export const revalidate = 60;

/**
 * DISPONIBLES D'ABORD — tri STABLE : les véhicules louables passent en
 * tête, les autres gardent entre eux l'ordre du dépôt. Aucun véhicule
 * n'est retiré, aucun champ n'est modifié.
 */
function availableFirst<T extends { status: string }>(vehicles: T[]): T[] {
  return [...vehicles].sort((a, b) => Number(b.status === "available") - Number(a.status === "available"));
}

/**
 * PAGE D'ACCUEIL — un récit, pas une succession de blocs.
 */
export default async function HomePage() {
  const [rawVehicles, agency] = await Promise.all([
    getVehicles({ includeUnavailable: true }).catch(fallbackOnRepositoryUnavailable([], "home:vehicles")),
    getAgency().catch(fallbackOnRepositoryUnavailable(publicAgencyFallback, "home:agency")),
  ]);
  /* Une seule liste triée, passée à toutes les sections : la flotte
     réellement disponible en tête, partout sur la page. */
  const vehicles = availableFirst(rawVehicles);

  return (
    <>
      {/* ============================================================
          ORDRE DE L'ACCUEIL — du plus fort au plus discret.
          1. Héros
          2. Carte de réservation
          3. Réassurances (version DISCISCRÈTE) + bandeau
             « Bientôt dans notre flotte » — deux lignes fines, jamais
             des sections : rien ne concurrence les deux premiers blocs.
          4. Notre sélection            (majeure)
          5. Voiture du mois            (majeure)
          6. Arrivée aéroport           (standard)
          7. Showroom                   (majeure)
          8. Comment ça marche          (standard)
          9. Atouts                     (standard)
         10. Marques                    (mineure)
         11. Votre voyage              (majeure)
         12. Trouvez votre voiture      (majeure)
         13. Témoignages                (standard)
         14. Bientôt de retour          (mineure)
         15. FAQ                        (standard)
         16. Espace Pro                 (standard)
         17. Contact                    (standard)
          ============================================================ */}
      <Hero />
      <QuickBooking />
      {/* Réassurances en version discrète, puis annonce des arrivages :
          le contenu du visuel « Coming soon » vit désormais ici. */}
      <ReassuranceStrip />
      <ComingSoonBand />
      <FleetShowroom vehicles={vehicles} />
      <CarOfMonthSection vehicles={vehicles} phone={agency.phone} />
      <AirportHomeSection
        hasPhoto={existsSync(join(process.cwd(), "public", "images", "arrivee-aeroport.jpg"))}
        tilePhotos={{
          "rabat-sale": existsSync(join(process.cwd(), "public", "images", "aeroports", "rabat-sale.webp")),
          casablanca: existsSync(join(process.cwd(), "public", "images", "aeroports", "casablanca-mohammed-v.webp")),
        }}
      />
      <ShowroomWheel vehicles={vehicles} />
      <ProcessSection />
      <AtoutsSection agency={agency} vehicles={vehicles} />
      <BrandsStrip vehicles={vehicles} />
      <SignatureSection vehicles={vehicles} />
      <TravelAdvisorSection vehicles={vehicles} phone={agency.phone} />
      <TestimonialsSection />
      {/* « Bientôt de retour » : section mineure, après les avis. */}
      <BackSoonSection vehicles={vehicles} />
      <FaqSection />
      <ProSection vehicles={vehicles} agency={agency} />
      <ContactSection agency={agency} />
      {/* Barre fixe « Réserver » — téléphone uniquement (sm:hidden) ; porte le
          seul raccourci WhatsApp de l'accueil sur mobile. */}
      <MobileBookingBar phone={agency.phone} />
    </>
  );
}
