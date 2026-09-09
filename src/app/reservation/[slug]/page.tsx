import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { getVehicleBySlug } from "@/lib/repo";
import { vehicleSlug } from "@/lib/utils";
import { buildMetadata } from "@/lib/seo";
import { BookingForm } from "@/components/site/booking-form";
import { VehicleImage } from "@/components/site/vehicle-card";
import { formatMAD } from "@/lib/format";

type Params = Promise<{ slug: string }>;
type Search = Promise<{ start?: string; end?: string; pickup?: string; dropoff?: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const vehicle = await getVehicleBySlug(slug);
  if (!vehicle) return buildMetadata({ title: "Réserver", description: "" });
  return buildMetadata({
    title: `Réserver ${vehicle.brand} ${vehicle.model}`,
    description: `Réservez en ligne votre ${vehicle.brand} ${vehicle.model} (${vehicle.year}) chez AHMED-RED-CARS. ${formatMAD(vehicle.category.basePriceDay)}/jour HT.`,
    path: `/reservation/${slug}`,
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
      <div className="bg-hero">
        <div className="mx-auto max-w-7xl px-4 pb-10 pt-36 sm:px-6 lg:px-8">
          <Link href={`/vehicules/${vehicleSlug(vehicle)}`} className="mb-6 inline-flex items-center gap-1.5 text-sm text-white/70 transition-colors hover:text-white">
            <ChevronLeft className="h-4 w-4" /> Retour au véhicule
          </Link>
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-gold">Réservation en ligne</p>
              <h1 className="font-display text-3xl font-extrabold text-white sm:text-4xl">
                Réserver · {vehicle.brand} {vehicle.model}
              </h1>
              <p className="mt-2 text-white/70">{vehicle.category.name} · {vehicle.year} · {formatMAD(vehicle.category.basePriceDay)}/jour HT</p>
            </div>
            <div className="hidden w-56 shrink-0 overflow-hidden rounded-2xl border border-white/10 sm:block">
              <VehicleImage vehicle={vehicle} className="aspect-[16/10] w-full" sizes="224px" />
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
        <BookingForm vehicle={vehicle} preset={preset} />
      </div>
    </>
  );
}
