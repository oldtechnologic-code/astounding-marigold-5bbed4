import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getVehicleBySlug } from "@/lib/repo";
import { buildMetadata } from "@/lib/seo";
import { dictionaries, fill } from "@/lib/messages";
import { toRouteLocale } from "@/lib/i18n-routing";
import { BookingForm } from "@/components/site/booking-form";
import { ReservationHero } from "@/components/site/reservation-hero";
import { formatMAD } from "@/lib/format";

type Params = Promise<{ slug: string; lang: string }>;

// ISR 60 s : fiche synchronisée avec la base de gestion (photo, statut, prix).
export const revalidate = 60;
type Search = Promise<{ start?: string; end?: string; pickup?: string; dropoff?: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug, lang } = await params;
  const locale = toRouteLocale(lang);
  const seo = dictionaries[locale].seo.reservation;
  const vehicle = await getVehicleBySlug(slug);
  if (!vehicle) return buildMetadata({ title: seo.fallbackTitle, description: "", locale });
  const name = `${vehicle.brand} ${vehicle.model}`;
  return buildMetadata({
    title: fill(seo.title, { name }),
    description: fill(seo.description, { name, year: vehicle.year, price: formatMAD(vehicle.category.basePriceDay, locale) }),
    path: `/reservation/${slug}`,
    locale,
  });
}

export default async function ReservationPage({ params, searchParams }: { params: Params; searchParams: Search }) {
  const { slug } = await params;
  const sp = await searchParams;
  const vehicle = await getVehicleBySlug(slug);
  if (!vehicle) notFound();

  const preset = {
    start: sp.start,
    end: sp.end,
    pickup: sp.pickup,
    dropoff: sp.dropoff,
  };

  return (
    <>
      <ReservationHero vehicle={vehicle} />
      <div className="bg-background">
        <div className="mx-auto max-w-7xl px-4 pt-6 pb-[calc(8.5rem+env(safe-area-inset-bottom,0px))] sm:px-6 sm:pt-7 lg:px-8 lg:pt-8 xl:px-10 2xl:max-w-[90rem] 2xl:px-12">
          <BookingForm vehicle={vehicle} preset={preset} />
        </div>
      </div>
    </>
  );
}
