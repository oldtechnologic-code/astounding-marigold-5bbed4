import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getVehicleBySlug } from "@/lib/repo";
import { buildMetadata } from "@/lib/seo";
import { dictionaries, fill } from "@/lib/messages";
import { toRouteLocale } from "@/lib/i18n-routing";
import { BookingForm } from "@/components/site/booking-form";
import { getAgency } from "@/lib/repo";
import { fallbackOnRepositoryUnavailable, publicAgencyFallback } from "@/lib/static-fallbacks";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { localizedPath } from "@/lib/i18n-routing";
import { formatMAD } from "@/lib/format";
import { specLabels } from "@/lib/vehicle-labels";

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
  const { slug, lang } = await params;
  const locale = toRouteLocale(lang);
  const sp = await searchParams;
  const vehicle = await getVehicleBySlug(slug);
  if (!vehicle) notFound();
  const agency = await getAgency().catch(
    fallbackOnRepositoryUnavailable(publicAgencyFallback, "reservation:agency"),
  );

  const preset = {
    start: sp.start,
    end: sp.end,
    pickup: sp.pickup,
    dropoff: sp.dropoff,
  };

  return (
    <>
      <div className="bk bk--header">
        <div className="bk__inner">
          <header className="bk__head">
            <Link className="bk__back" href={localizedPath(`/vehicules/${slug}`, locale)}>
              <ArrowLeft className="rtl-flip" size={14} aria-hidden="true" />
              {dictionaries[locale].booking.eyebrow}
            </Link>
            <h1 className="bk__title">
              {dictionaries[locale].booking.title}
              <span>
                {vehicle.brand} {vehicle.model} ·{" "}
                {specLabels(locale).category(vehicle.category.name)} · {vehicle.year}
              </span>
            </h1>
          </header>
        </div>
      </div>
      <BookingForm vehicle={vehicle} preset={preset} whatsappNumber={agency.phone} />
    </>
  );
}
