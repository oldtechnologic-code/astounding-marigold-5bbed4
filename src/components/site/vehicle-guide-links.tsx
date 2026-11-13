import Link from "next/link";
import { roadtripGuides } from "@/data/roadtrip-guides";
import { localizedPath, type RouteLocale } from "@/lib/i18n-routing";

export function VehicleGuideLinks({ vehicleId, locale }: { vehicleId: string; locale: RouteLocale }) {
  const guides = roadtripGuides.filter((guide) => guide.vehicleId === vehicleId);
  if (!guides.length) return null;
  const heading = locale === "fr" ? "Guides adaptés à ce véhicule" : locale === "ar" ? "أدلة مناسبة لهذه السيارة" : "Guides for this vehicle";
  return <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8" aria-labelledby="vehicle-guides-heading"><h2 id="vehicle-guides-heading" className="font-heading text-2xl font-medium">{heading}</h2><ul className="mt-4 space-y-3">{guides.map((guide) => <li key={guide.slug}><Link className="underline underline-offset-4 focus-visible:outline focus-visible:outline-2" href={localizedPath(`/guides/${guide.slug}`, locale)}>{guide.translations[locale].title}</Link></li>)}</ul></section>;
}
