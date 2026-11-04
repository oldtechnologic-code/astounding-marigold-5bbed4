import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FleetShowroom } from "@/components/site/sections";
import { STATIC_FLEET_PHOTOS_BY_URL } from "@/lib/fleet-photo-meta";
import type { PublicVehicle } from "@/lib/types";

/**
 * PAGE DE VÉRIFICATION du carrousel « Notre flotte à la une » — jamais
 * servie hors développement : elle renvoie 404 sauf si le serveur tourne
 * avec FLEET_TEST=on (voir scripts/test/fleet-carousel-e2e.mjs).
 *
 *   DEMO_MODE=true FLEET_TEST=on npm run dev
 *   → http://localhost:3000/fleet-test?n=7   (n = véhicules disponibles)
 *
 * `?source=real` sert la FLOTTE RÉELLE rapatriée dans `fleet-real/` (mêmes
 * véhicules et mêmes photos que la base de production, que le bac à sable ne
 * joint pas) : c'est la seule façon de vérifier le cadrage des photos réelles
 * sur cette page, qui vit toujours hors production.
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
      icon: null,
    },
  };
}

/** Flotte réelle du dépôt (`fleet-real/`) + ses photos (`public/fleet-real/`). */
function realFleet(): PublicVehicle[] {
  const dir = join(process.cwd(), "fleet-real");
  const vehicles = JSON.parse(readFileSync(join(dir, "fleet.json"), "utf8")) as PublicVehicle[];
  const { photos } = JSON.parse(readFileSync(join(dir, "photos.json"), "utf8")) as {
    photos: Record<string, string>;
  };
  return vehicles.map((vehicle) => {
    const imageUrl = photos[vehicle.id] ?? null;
    const staticImg = imageUrl ? STATIC_FLEET_PHOTOS_BY_URL[imageUrl] : undefined;
    return {
      ...vehicle,
      imageUrl,
      imageWidth: staticImg?.width ?? vehicle.imageWidth ?? null,
      imageHeight: staticImg?.height ?? vehicle.imageHeight ?? null,
    };
  });
}

export default async function FleetTestPage({
  searchParams,
}: {
  searchParams: Promise<{ n?: string; source?: string }>;
}) {
  if (process.env.FLEET_TEST !== "on") notFound();

  const { n, source } = await searchParams;
  if (source === "real") {
    return (
      <main className="bg-background pb-16 pt-header">
        <FleetShowroom vehicles={realFleet()} />
      </main>
    );
  }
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
