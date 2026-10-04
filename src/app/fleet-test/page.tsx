import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FleetShowroom } from "@/components/site/sections";
import type { PublicVehicle } from "@/lib/types";

/**
 * PAGE DE VÉRIFICATION du carrousel « Notre flotte à la une » — jamais
 * servie hors développement : elle renvoie 404 sauf si le serveur tourne
 * avec FLEET_TEST=on (voir scripts/test/fleet-carousel-e2e.mjs).
 *
 *   DEMO_MODE=true FLEET_TEST=on npm run dev
 *   → http://localhost:3000/fleet-test?n=7   (n = véhicules disponibles)
 *
 * Le véhicule « Zulu 99 » est volontairement EN LOCATION : il ne doit
 * JAMAIS apparaître dans le rail (la section n'affiche que les véhicules
 * disponibles). Les noms (Alpha 01, Bravo 02…) rendent chaque capture
 * immédiatement lisible : on voit quelle carte est à l'écran.
 */

export const metadata: Metadata = { robots: { index: false, follow: false } };

const NAMES = [
  "Alpha 01",
  "Bravo 02",
  "Charlie 03",
  "Delta 04",
  "Echo 05",
  "Foxtrot 06",
  "Golf 07",
  "Hôtel 08",
  "India 09",
  "Juliett 10",
  "Kilo 11",
  "Lima 12",
] as const;

function mockVehicle(name: string, index: number, status = "available"): PublicVehicle {
  const [brand, model] = name.split(" ");
  return {
    id: `fleet-test-${index}`,
    plate: `TEST-${index}`,
    brand,
    model,
    year: 2024,
    color: null,
    fuelType: "essence",
    transmission: "manuelle",
    seats: 5,
    doors: 5,
    mileage: 10_000 + index,
    status,
    imageUrl: null,
    description: null,
    category: {
      id: "fleet-test-category",
      name: "Citadine",
      basePriceDay: 250,
      price3to6Days: null,
      price7plusDays: null,
      icon: null,
    },
  };
}

export default async function FleetTestPage({
  searchParams,
}: {
  searchParams: Promise<{ n?: string }>;
}) {
  if (process.env.FLEET_TEST !== "on") notFound();

  const { n } = await searchParams;
  const count = Math.min(Math.max(Number.parseInt(n ?? "7", 10) || 7, 1), NAMES.length);
  const vehicles = [
    ...NAMES.slice(0, count).map((name, i) => mockVehicle(name, i)),
    mockVehicle("Zulu 99", 99, "rented"), // doit rester hors du rail
  ];

  return (
    <main className="bg-background pb-16 pt-header">
      <FleetShowroom vehicles={vehicles} />
    </main>
  );
}
