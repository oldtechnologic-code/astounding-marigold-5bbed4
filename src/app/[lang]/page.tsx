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
  HomeSteps,
  HomeWhySection,
  ToolsRow,
} from "@/components/site/home/home-sections";
import { HomeCarOfMonth } from "@/components/site/home/home-car-of-month";
import { HomeShowcase } from "@/components/site/home/home-showcase";
import { HomeUsages } from "@/components/site/home/home-usages";
import { HomeAirport } from "@/components/site/home/home-airport";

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
 * ACCUEIL — ONZE SECTIONS, UN ORDRE
 * ------------------------------------------------------------
 * 1.  Hero plein écran Genesis GV70 (signature de marque, réservation et accès flotte)
 * 2.  Rangée d'outils : Réserver · WhatsApp · Appeler · Notre agence
 * 3.  Catégories photo 2,4:1 (trois visuels client, utilitaire typographique)
 * 4.  Voiture du mois : curseur extérieur / intérieur
 * 5.  Showroom + Notre sélection : un seul carrousel de la flotte
 * 6.  Nos véhicules par usage : famille · affaires · plaisir
 * 7.  Pourquoi nous : une photo, trois faits vérifiables
 * 8.  Arrivée aéroport : choix de l'aéroport, 4 étapes, message WhatsApp
 * 9.  Réserver en trois étapes (ancre #reservation)
 * 10. Avis — masqués tant qu'aucun profil vérifié n'est configuré
 * 11. Agence : coordonnées réelles et carte
 *
 * Règle tenue ici : aucune section de l'accueil d'origine ne disparaît.
 * Si les données d'une section sont vides (avis non vérifiés), elle ne
 * rend rien — et c'est documenté dans docs/refonte/PHASE-ACCUEIL.md.
 */
export default async function HomePage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  const locale: Locale = isLocale(lang) ? lang : "fr";
  const [vehicles, agency] = await Promise.all([
    getVehicles({ includeUnavailable: true }).catch(fallbackOnRepositoryUnavailable([], "home:vehicles")),
    getAgency().catch(fallbackOnRepositoryUnavailable(publicAgencyFallback, "home:agency")),
  ]);
  const startingPrice = minimumAvailableDailyRate(vehicles);
  const homeCategories = [
    ...new Set(
      vehicles
        .map((vehicle) => vehicle.category?.name?.trim())
        .filter((name): name is string => Boolean(name && name !== "—")),
    ),
  ];
  const now = new Date().toISOString();

  return (
    <>
      {/* 1 · Hero : le texte et la barre sont rendus côté serveur. */}
      <BookingSearchProvider>
        <Hero categories={homeCategories} />
        {/* La feuille de réservation mobile (portail) ; la barre de bureau
            vit déjà dans le hero, aucune barre en double. */}
        <HeroBookingSheet />
      </BookingSearchProvider>

      {/* 2 · Outils */}
      <ToolsRow agency={agency} locale={locale} />

      {/* 3 · Catégories */}
      <HomeCategoriesSection vehicles={vehicles} locale={locale} />

      {/* 4 · Voiture du mois */}
      <HomeCarOfMonth vehicles={vehicles} phone={agency?.phone} updatedAt={now} />

      {/* 5 · Showroom + sélection */}
      <HomeShowcase vehicles={vehicles} />

      {/* 6 · Par usage */}
      <HomeUsages vehicles={vehicles} locale={locale} />

      {/* 7 · Pourquoi nous */}
      <HomeWhySection locale={locale} />

      {/* 8 · Arrivée aéroport */}
      <HomeAirport
        phone={agency?.phone}
        whatsappNumber={process.env.NEXT_PUBLIC_WHATSAPP}
        vehicles={vehicles.map((vehicle) => ({
          id: vehicle.id,
          brand: vehicle.brand,
          model: vehicle.model,
        }))}
      />

      {/* 9 · Réserver */}
      <HomeSteps locale={locale} startingPrice={startingPrice} />

      {/* 10 · Avis (masqués sans profil vérifié) */}
      <HomeReviews locale={locale} />

      {/* 11 · Agence */}
      <HomeAgency agency={agency} locale={locale} />

      {/* Raccourci mobile : réservation + tarif réel, ou rien. */}
      <MobileBookingBar phone={agency?.phone} startingPrice={startingPrice} />
    </>
  );
}
