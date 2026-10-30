import { getVehicles, getAgency } from "@/lib/repo";
import { fallbackOnRepositoryUnavailable, publicAgencyFallback } from "@/lib/static-fallbacks";
import { isLocale } from "@/lib/i18n-routing";
import type { Locale } from "@/lib/messages";
import { isVehicleBookable } from "@/lib/vehicle-status";
import { Hero } from "@/components/site/sections";
import { HeroBookingSheet } from "@/components/site/hero-booking-bar";
import { BookingSearchProvider } from "@/components/site/fleet-search";
import { MobileBookingBar } from "@/components/site/mobile-booking-bar";
import { HomeCategoriesSection } from "@/components/site/home-narrative-sections";
import {
  HomeAgency,
  HomeReviews,
  HomeSelection,
  HomeSteps,
  HomeWhySection,
  ToolsRow,
} from "@/components/site/home/home-sections";

// Keep the public fleet fresh without substituting demo data in production.
export const revalidate = 60;

function minimumAvailableDailyRate(vehicles: Awaited<ReturnType<typeof getVehicles>>): number | null {
  const prices = vehicles
    .filter((vehicle) => isVehicleBookable(vehicle.status))
    .map((vehicle) => vehicle.category?.basePriceDay)
    .filter((price): price is number => typeof price === "number" && Number.isFinite(price) && price > 0);
  return prices.length > 0 ? Math.min(...prices) : null;
}

/**
 * ACCUEIL — HUIT SECTIONS, UN SEUL OBJECTIF
 * ------------------------------------------------------------
 * 1. Hero plein écran (photo BMW, barre de réservation, un seul CTA rouge)
 * 2. Rangée d'outils : Réserver · WhatsApp · Appeler · Notre agence
 * 3. Catégories photo 2,4:1 (trois visuels client, utilitaire en attente)
 * 4. Sélection éditoriale aux formats alternés
 * 5. Pourquoi nous : une photo, trois faits vérifiables
 * 6. Le parcours de réservation réel, en trois étapes
 * 7. Avis — masqués tant qu'aucun profil vérifié n'est configuré
 * 8. Agence : coordonnées réelles et carte
 *
 * Les expériences de service (aéroport, chauffeur, entreprises) ne
 * disparaissent pas : elles vivent sur /services, /aeroport et
 * /location-avec-chauffeur, et sont liées depuis le menu et le pied de page.
 */
export default async function HomePage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  const locale: Locale = isLocale(lang) ? lang : "fr";
  const [vehicles, agency] = await Promise.all([
    getVehicles({ includeUnavailable: true }).catch(fallbackOnRepositoryUnavailable([], "home:vehicles")),
    getAgency().catch(fallbackOnRepositoryUnavailable(publicAgencyFallback, "home:agency")),
  ]);
  const startingPrice = minimumAvailableDailyRate(vehicles);

  return (
    <>
      {/* 1 · Hero : le texte et la barre sont rendus côté serveur. */}
      <BookingSearchProvider>
        <Hero />
        {/* La feuille de réservation mobile (portail) ; la barre de bureau
            vit déjà dans le hero, aucune barre en double. */}
        <HeroBookingSheet />
      </BookingSearchProvider>

      {/* 2 · Outils */}
      <ToolsRow agency={agency} locale={locale} />

      {/* 3 · Catégories */}
      <HomeCategoriesSection vehicles={vehicles} locale={locale} />

      {/* 4 · Sélection */}
      <HomeSelection vehicles={vehicles} locale={locale} />

      {/* 5 · Pourquoi nous */}
      <HomeWhySection locale={locale} />

      {/* 6 · Réserver */}
      <HomeSteps locale={locale} startingPrice={startingPrice} />

      {/* 7 · Avis (masqués sans profil vérifié) */}
      <HomeReviews locale={locale} />

      {/* 8 · Agence */}
      <HomeAgency agency={agency} locale={locale} />

      {/* Raccourci mobile : réservation + tarif réel, ou rien. */}
      <MobileBookingBar phone={agency.phone} startingPrice={startingPrice} />
    </>
  );
}
