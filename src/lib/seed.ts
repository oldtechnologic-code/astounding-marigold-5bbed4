import type {
  Agency,
  VehicleCategory,
  PublicVehicle,
  PublicReservation,
  PublicClient,
  BookingInput,
} from "./types";
import { buildVehicleDescription } from "./vehicle-description";
import { discountedDailyRate } from "./booking-pricing";

/**
 * DONNÉES DE REPLI (seed).
 * Ces enregistrements proviennent des données réelles exportées depuis la base
 * Supabase de l'application (db/export/*.json du projet de gestion).
 * Elles sont utilisées UNIQUEMENT quand la base est injoignable (ex: préview
 * hors-ligne). En production, le site lit la vraie base Supabase.
 *
 * NOTE sur les catégories : la base réelle place actuellement tous les véhicules
 * dans une seule catégorie. Pour un affichage public cohérent, chaque véhicule
 * est ici rattaché à une catégorie réaliste. En production, la catégorie réelle
 * de chaque véhicule est utilisée.
 */

export const categoriesSeed: VehicleCategory[] = [
  { id: "eco", name: "Économique", basePriceDay: 250, discountedDailyRate: discountedDailyRate(250), icon: "car" },
  { id: "citadine", name: "Citadine", basePriceDay: 320, discountedDailyRate: discountedDailyRate(320), icon: "car-front" },
  { id: "berline", name: "Berline", basePriceDay: 450, discountedDailyRate: discountedDailyRate(450), icon: "caravan" },
  { id: "suv", name: "SUV", basePriceDay: 600, discountedDailyRate: discountedDailyRate(600), icon: "truck" },
  { id: "premium", name: "Premium", basePriceDay: 900, discountedDailyRate: discountedDailyRate(900), icon: "crown" },
  { id: "utilitaire", name: "Utilitaire", basePriceDay: 400, discountedDailyRate: discountedDailyRate(400), icon: "package" },
];

const catByName = (name: string): VehicleCategory =>
  categoriesSeed.find((c) => c.name === name) ?? categoriesSeed[0];

interface SeedVehicle {
  brand: string;
  model: string;
  year: number;
  color?: string | null;
  fuelType: string;
  transmission: string;
  seats: number;
  doors: number;
  mileage: number;
  status: string;
  categoryName: string;
  plate: string;
  focal?: string;
}

const vehicles: SeedVehicle[] = [
  { brand: "Dacia", model: "Logan", year: 2023, color: "Blanc", fuelType: "diesel", transmission: "manuelle", seats: 5, doors: 4, mileage: 45230, status: "available", categoryName: "Économique", plate: "12345-A-6", focal: "60% 55%" },
  { brand: "Dacia", model: "Sandero", year: 2022, color: "Gris", fuelType: "essence", transmission: "manuelle", seats: 5, doors: 5, mileage: 38900, status: "rented", categoryName: "Économique", plate: "23456-B-6", focal: "60% 55%" },
  { brand: "Renault", model: "Clio 5", year: 2024, color: "Bleu", fuelType: "essence", transmission: "manuelle", seats: 5, doors: 5, mileage: 8200, status: "available", categoryName: "Citadine", plate: "34567-C-6", focal: "60% 55%" },
  { brand: "Hyundai", model: "i10", year: 2023, color: "Rouge", fuelType: "essence", transmission: "manuelle", seats: 5, doors: 5, mileage: 15840, status: "available", categoryName: "Citadine", plate: "45678-D-6", focal: "60% 55%" },
  { brand: "Volkswagen", model: "Polo", year: 2023, color: "Noir", fuelType: "essence", transmission: "automatique", seats: 5, doors: 5, mileage: 22100, status: "maintenance", categoryName: "Économique", plate: "56789-E-6", focal: "60% 55%" },
  { brand: "Peugeot", model: "208", year: 2024, color: "Blanc", fuelType: "essence", transmission: "manuelle", seats: 5, doors: 5, mileage: 6400, status: "available", categoryName: "Économique", plate: "67890-F-6", focal: "88% 55%" },
  { brand: "Renault", model: "Mégane", year: 2023, color: "Gris", fuelType: "diesel", transmission: "automatique", seats: 5, doors: 5, mileage: 19400, status: "available", categoryName: "Berline", plate: "78901-G-6", focal: "60% 55%" },
  { brand: "Peugeot", model: "308", year: 2024, color: "Noir", fuelType: "diesel", transmission: "automatique", seats: 5, doors: 5, mileage: 11800, status: "rented", categoryName: "Berline", plate: "89012-H-6", focal: "6% 55%" },
  { brand: "Hyundai", model: "Tucson", year: 2024, color: "Gris", fuelType: "diesel", transmission: "automatique", seats: 5, doors: 5, mileage: 9700, status: "available", categoryName: "SUV", plate: "90123-I-6", focal: "83% 55%" },
  { brand: "Kia", model: "Sportage", year: 2023, color: "Blanc", fuelType: "diesel", transmission: "automatique", seats: 5, doors: 5, mileage: 26100, status: "available", categoryName: "SUV", plate: "01234-J-6", focal: "60% 55%" },
  { brand: "Dacia", model: "Duster", year: 2023, color: "Orange", fuelType: "diesel", transmission: "manuelle", seats: 5, doors: 5, mileage: 31900, status: "rented", categoryName: "SUV", plate: "11234-K-6", focal: "60% 55%" },
  { brand: "Mercedes-Benz", model: "Classe C", year: 2024, color: "Noir", fuelType: "diesel", transmission: "automatique", seats: 5, doors: 4, mileage: 8800, status: "available", categoryName: "Premium", plate: "24680-L-8", focal: "60% 55%" },
  { brand: "BMW", model: "Série 3", year: 2023, color: "Bleu", fuelType: "essence", transmission: "automatique", seats: 5, doors: 4, mileage: 14300, status: "available", categoryName: "Premium", plate: "13579-M-8", focal: "60% 55%" },
  { brand: "Renault", model: "Kangoo", year: 2022, color: "Blanc", fuelType: "diesel", transmission: "manuelle", seats: 2, doors: 4, mileage: 46700, status: "available", categoryName: "Utilitaire", plate: "24681-N-6", focal: "60% 55%" },
];

export const vehiclesSeed: PublicVehicle[] = vehicles.map((v, i) => {
  const category = catByName(v.categoryName);
  return {
    id: `seed-vehicle-${i + 1}`,
    plate: v.plate,
    brand: v.brand,
    model: v.model,
    year: v.year,
    color: v.color ?? null,
    fuelType: v.fuelType,
    transmission: v.transmission,
    seats: v.seats,
    doors: v.doors,
    mileage: v.mileage,
    status: v.status,
    imageUrl: null,
    focal: v.focal,
    description: buildVehicleDescription({
      brand: v.brand,
      model: v.model,
      year: v.year,
      categoryName: category.name,
      fuelType: v.fuelType,
      transmission: v.transmission,
      seats: v.seats,
      mileage: v.mileage,
    }),
    category,
  };
});

export const agencySeed: Agency = {
  id: "singleton",
  name: "Ahmed Red Cars",
  address: "12 Bd Mohammed V",
  city: "Rabat-Salé",
  phone: "+212 661 412759",
  email: "contact@ahmed-red-cars.ma",
  ice: "00245789000047",
  ifNumber: "40245789",
  patente: "24578901",
  rc: "245789",
  logoUrl: null,
  tvaRate: 0.2,
};

/**
 * Store en mémoire pour les réservations de démonstration (hors-ligne).
 * Persisté sur globalThis pour survivre aux rechargements de modules en dev.
 */
const g = globalThis as unknown as {
  __demoStore?: {
    clients: Map<string, PublicClient>;
    reservations: Map<string, PublicReservation>;
    seq: number;
    clientSeq: number;
  };
};

if (!g.__demoStore) {
  g.__demoStore = {
    clients: new Map(),
    reservations: new Map(),
    seq: 100,
    clientSeq: 0,
  };
}

export const demoStore = g.__demoStore;

export function nextDemoReference(): string {
  g.__demoStore!.seq += 1;
  // Préfixe DEMO-RES- : une référence créée en mode démo ne peut jamais
  // être confondue avec une référence réelle (RES-…), où qu'elle s'affiche.
  return `DEMO-RES-${new Date().getFullYear()}-${String(g.__demoStore!.seq).padStart(4, "0")}`;
}

export function nextDemoClientId(): string {
  g.__demoStore!.clientSeq += 1;
  return `demo-client-${g.__demoStore!.clientSeq}`;
}
