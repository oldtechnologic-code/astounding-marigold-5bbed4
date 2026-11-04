import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BookingForm } from "@/components/site/booking-form";
import type { PublicVehicle } from "@/lib/types";

/**
 * PAGE DE VÉRIFICATION du formulaire de réservation — jamais servie hors
 * développement : 404 sauf si le serveur tourne avec BOOKING_TEST=on, et
 * refus explicite en production. Aucune base de données requise : le
 * véhicule est fictif (les appels API échouent sans effet, rien n'est écrit).
 *
 *   BOOKING_TEST=on npm run dev
 *   → http://localhost:3000/booking-test
 */

export const metadata: Metadata = { robots: { index: false, follow: false } };

const vehicle: PublicVehicle = {
  id: "booking-test-1",
  plate: "TEST-1",
  brand: "Alpha",
  model: "01",
  year: 2024,
  color: null,
  fuelType: "essence",
  transmission: "manuelle",
  seats: 5,
  doors: 5,
  mileage: 10_000,
  status: "available",
  imageUrl: null,
  description: null,
  category: {
    id: "booking-test-category",
    name: "Citadine",
    basePriceDay: 250,
    discountedDailyRate: 225,
    icon: null,
  },
};

export default function BookingTestPage() {
  if (process.env.BOOKING_TEST !== "on" || process.env.NODE_ENV === "production") {
    notFound();
  }
  return (
    <main className="mx-auto max-w-7xl bg-background px-4 pb-[calc(8.5rem+env(safe-area-inset-bottom,0px))] pt-header sm:px-6 lg:px-8">
      <BookingForm vehicle={vehicle} />
    </main>
  );
}
