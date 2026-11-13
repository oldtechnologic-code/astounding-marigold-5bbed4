import { existsSync } from "node:fs";
import { join } from "node:path";
import { getVehicles, getAgency } from "@/lib/repo";
import { fallbackOnRepositoryUnavailable, publicAgencyFallback } from "@/lib/static-fallbacks";
import { isLocale } from "@/lib/i18n-routing";
import type { Locale } from "@/lib/messages";
import {
  Hero,
  QuickBooking,
  FleetShowroom,
  SignatureSection,
  ProcessSection,
  AtoutsSection,
  TestimonialsSection,
  FaqSection,
  ContactSection,
} from "@/components/site/sections";
import { TravelAdvisorSection } from "@/components/site/travel-advisor-section";
import { RoadtripHome } from "@/components/site/roadtrip-guides";
import { ProSection } from "@/components/site/pro-section";
import { ReassuranceStrip } from "@/components/site/reassurance-strip";
import { AirportHomeSection } from "@/components/site/airport-home-section";
import { ShowroomWheel } from "@/components/site/showroom-wheel";
import { MobileBookingBar } from "@/components/site/mobile-booking-bar";
import { CarOfMonthSection } from "@/components/site/car-of-month";
import { ChauffeurSection } from "@/components/site/chauffeur-section";
import { CHAUFFEUR_MEDIA } from "@/data/chauffeur";
import { BookingSearchProvider } from "@/components/site/fleet-search";

// Revalider toutes les 60s pour rester cohérent avec la base (les nouveaux
// véhicules / prix apparaissent sans redéploiement). En production le site
// lit la vraie base Supabase ; si la base est indisponible pendant un build
// statique, les listes échouent fermées (vides) au lieu d'inventer une dispo.
export const revalidate = 60;

/**
 * PAGE D'ACCUEIL — un récit, pas une succession de blocs.
 */
export default async function HomePage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  const locale: Locale = isLocale(lang) ? lang : "fr";
  const [vehicles, agency] = await Promise.all([
    getVehicles({ includeUnavailable: true }).catch(fallbackOnRepositoryUnavailable([], "home:vehicles")),
    getAgency().catch(fallbackOnRepositoryUnavailable(publicAgencyFallback, "home:agency")),
  ]);

  return (
    <>
      {/* 1. Hero + réservation intégrée (#reservation) partageant le même état */}
      <BookingSearchProvider>
        <Hero />
        <QuickBooking />
      </BookingSearchProvider>
      {/* 2. Bande de réassurance unique */}
      <ReassuranceStrip />
      {/* 3. Flotte (carrousel) — « Notre sélection » PASSE AVANT l'arrivée
          aéroport : les deux sections sont posées côte à côte sur fond blanc,
          séparées par le seul filet 1 px 8 % du panneau aéroport (border-block,
          airport-arrival.css). Aucune marge inter-sections : chacune garde son
          propre padding vertical, aucune ne s'additionne. */}
      <FleetShowroom vehicles={vehicles} />
      {/* 3b. Arrivée aéroport (le déplacement ne change que l'ordre du récit :
          le contenu, les liens et les styles internes sont inchangés). */}
      <AirportHomeSection
        locale={locale}
        hasPhoto={existsSync(join(process.cwd(), "public", "images", "arrivee-aeroport.jpg"))}
        tilePhotos={{
          "rabat-sale": existsSync(join(process.cwd(), "public", "images", "aeroports", "rabat-sale.webp")),
          casablanca: existsSync(join(process.cwd(), "public", "images", "aeroports", "casablanca-mohammed-v.webp")),
        }}
      />
      {/* 3c. Voiture du mois (#voiture-du-mois) — pilotée par lib/car-of-month.ts */}
      <CarOfMonthSection vehicles={vehicles} phone={agency.phone} />
      {/* 4. « La route, c'est nous. » */}
      <SignatureSection vehicles={vehicles} />
      {/* 4b. Showroom — roue 3D des véhicules disponibles */}
      <ShowroomWheel vehicles={vehicles} />
      {/* 5. Comment ça marche (une seule version) */}
      <ProcessSection />
      {/* 5b. « Des atouts qui font la différence » (3 cartes-liens) */}
      <AtoutsSection agency={agency} vehicles={vehicles} />
      {/* 5c. « Une voiture. Une destination. Nous préparons le reste. » + Marques */}
      <TravelAdvisorSection locale={locale} vehicles={vehicles} />
      {/* Guides éditoriaux : brouillon isolé sur la branche de travail. */}
      <RoadtripHome locale={locale} />
      {/* 6. Avis clients */}
      <TestimonialsSection />
      {/* 6b. « Le Maroc, côté passager » — chapitre premium sur fond ink,
          placé entre les avis et la FAQ. Mobile : sheet qui chevauche la
          section précédente de 24 px (chauffeur.css). */}
      <ChauffeurSection
        locale={locale}
        phone={agency.phone}
        hasPhoto={existsSync(join(process.cwd(), "public", CHAUFFEUR_MEDIA.homeBanner.slice(1)))}
      />
      {/* 7. FAQ */}
      <FaqSection />
      {/* 8. Espace Pro (#pro) */}
      <ProSection locale={locale} vehicles={vehicles} agency={agency} />
      {/* 9. Contact + CTA final, puis footer (layout) */}
      <ContactSection agency={agency} />
      {/* Barre fixe « Réserver » — téléphone uniquement (sm:hidden) ; porte le
          seul raccourci WhatsApp de l'accueil sur mobile. */}
      <MobileBookingBar phone={agency.phone} />
    </>
  );
}
