import { existsSync } from "node:fs";
import { join } from "node:path";
import { getVehicles, getAgency } from "@/lib/repo";
import { fallbackOnRepositoryUnavailable, publicAgencyFallback } from "@/lib/static-fallbacks";
import { isLocale } from "@/lib/i18n-routing";
import type { Locale } from "@/lib/messages";
import { isVehicleBookable } from "@/lib/vehicle-status";
import {
  Hero,
  QuickBooking,
  FleetShowroom,
  SignatureSection,
  ProcessSection,
  AtoutsSection,
  FaqSection,
  ContactSection,
} from "@/components/site/sections";
import { TravelAdvisorSection } from "@/components/site/travel-advisor-section";
import { ProSection } from "@/components/site/pro-section";
import { ReassuranceStrip } from "@/components/site/reassurance-strip";
import { AirportHomeSection } from "@/components/site/airport-home-section";
import { ShowroomWheel } from "@/components/site/showroom-wheel";
import { MobileBookingBar } from "@/components/site/mobile-booking-bar";
import { CarOfMonthSection } from "@/components/site/car-of-month";
import { ChauffeurSection } from "@/components/site/chauffeur-section";
import { CHAUFFEUR_MEDIA } from "@/data/chauffeur";
import { BookingSearchProvider } from "@/components/site/fleet-search";
import {
  HomeAboutSection,
  HomeCategoriesSection,
  HomeFinalCtaSection,
} from "@/components/site/home-narrative-sections";

// Keep the public fleet fresh without substituting demo data in production.
export const revalidate = 60;

function minimumAvailableDailyRate(vehicles: Awaited<ReturnType<typeof getVehicles>>): number | null {
  const prices = vehicles
    .filter((vehicle) => isVehicleBookable(vehicle.status))
    .map((vehicle) => vehicle.category?.basePriceDay)
    .filter((price): price is number => typeof price === "number" && Number.isFinite(price) && price > 0);
  return prices.length > 0 ? Math.min(...prices) : null;
}

/** Homepage: search first, verified fleet next, then service and story chapters. */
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
      {/* 1–2. Supplied static BMW Hero and the existing live search/booking flow. */}
      <BookingSearchProvider>
        <Hero />
        <QuickBooking />
      </BookingSearchProvider>

      {/* 3–4. Categories are derived from real fleet records; the fleet carousel
          keeps its original availability, pricing and booking destinations. */}
      <HomeCategoriesSection vehicles={vehicles} locale={locale} />
      <FleetShowroom vehicles={vehicles} />
      <CarOfMonthSection vehicles={vehicles} phone={agency.phone} />
      <ShowroomWheel vehicles={vehicles} />

      {/* 5–6. Existing brand advantages and editorial driving experience. */}
      <AtoutsSection />
      <SignatureSection vehicles={vehicles} />

      {/* 7. Existing, working service experiences and quote request. */}
      <TravelAdvisorSection locale={locale} vehicles={vehicles} />
      <ChauffeurSection
        locale={locale}
        phone={agency.phone}
        hasPhoto={existsSync(join(process.cwd(), "public", CHAUFFEUR_MEDIA.portrait.slice(1)))}
        hasInterior={existsSync(join(process.cwd(), "public", CHAUFFEUR_MEDIA.interior.slice(1)))}
      />
      <ProSection locale={locale} agency={agency} />

      {/* Existing reservation steps, then the airport zones already present in
          the public service data. */}
      <ProcessSection />
      <AirportHomeSection
        locale={locale}
        hasPhoto={existsSync(join(process.cwd(), "public", "images", "arrivee-aeroport.jpg"))}
        tilePhotos={{
          "rabat-sale": existsSync(join(process.cwd(), "public", "images", "aeroports", "rabat-sale.webp")),
          casablanca: existsSync(join(process.cwd(), "public", "images", "aeroports", "casablanca-mohammed-v.webp")),
        }}
      />
      <ContactSection agency={agency} />

      {/* Only verified review profiles render; none are configured, so no
          testimonial or rating is fabricated. */}
      <ReassuranceStrip />
      <HomeAboutSection locale={locale} />
      <FaqSection />
      <HomeFinalCtaSection locale={locale} />

      {/* Mobile shortcut stays connected to booking and shows only a real,
          currently available database rate (otherwise no price is shown). */}
      <MobileBookingBar phone={agency.phone} startingPrice={startingPrice} />
    </>
  );
}
