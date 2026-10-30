/**
 * Builds a neutral vehicle summary only from fields present in the public
 * vehicle record. It is used when the agency has not supplied a description.
 */
const FUEL_FR: Record<string, string> = {
  essence: "essence",
  diesel: "diesel",
  hybride: "hybride",
  électrique: "électrique",
  electric: "électrique",
};
const TRANS_FR: Record<string, string> = {
  manuelle: "manuelle",
  automatique: "automatique",
};

const FUEL_EN: Record<string, string> = {
  essence: "petrol",
  diesel: "diesel",
  hybride: "hybrid",
  électrique: "electric",
  electric: "electric",
};
const TRANS_EN: Record<string, string> = {
  manuelle: "manual",
  automatique: "automatic",
};
const CATEGORY_EN: Record<string, string> = {
  Économique: "Economy",
  Citadine: "City car",
  Berline: "Sedan",
  SUV: "SUV",
  Premium: "Premium",
  Utilitaire: "Utility",
};

const FUEL_AR: Record<string, string> = {
  essence: "بنزين",
  diesel: "ديزل",
  hybride: "هجين",
  électrique: "كهربائي",
  electric: "كهربائي",
};
const TRANS_AR: Record<string, string> = {
  manuelle: "يدوي",
  automatique: "أوتوماتيكي",
};
const CATEGORY_AR: Record<string, string> = {
  Économique: "اقتصادية",
  Citadine: "سيارة مدينة",
  Berline: "سيدان",
  SUV: "SUV",
  Premium: "فاخرة",
  Utilitaire: "نفعية",
};

const clean = (value: string) => value.replace(/\s+/g, " ").trim();

export type VehicleDescriptionInput = {
  brand: string;
  model: string;
  year: number;
  categoryName: string;
  fuelType: string;
  transmission: string;
  seats: number;
  mileage: number;
};

const GENERATED_PREFIX = "Fiche basée sur les informations publiées :";
const LEGACY_GENERATED_PREFIX = "Louez la ";

export function buildVehicleDescription(v: VehicleDescriptionInput): string {
  const fuel = FUEL_FR[v.fuelType] || clean(v.fuelType);
  const transmission = TRANS_FR[v.transmission] || clean(v.transmission);
  return `${GENERATED_PREFIX} ${clean(v.brand)} ${clean(v.model)} (${v.year}) · catégorie ${clean(v.categoryName)} · carburant ${fuel} · boîte ${transmission} · ${v.seats} places · ${v.mileage.toLocaleString("fr-FR")} km au compteur.`;
}

export function buildVehicleDescriptionEn(v: VehicleDescriptionInput): string {
  const fuel = FUEL_EN[v.fuelType] || clean(v.fuelType);
  const transmission = TRANS_EN[v.transmission] || clean(v.transmission);
  const category = CATEGORY_EN[clean(v.categoryName)] || clean(v.categoryName);
  return `Published vehicle details: ${clean(v.brand)} ${clean(v.model)} (${v.year}); category ${category}; fuel ${fuel}; ${transmission} transmission; ${v.seats} seats; displayed mileage ${v.mileage.toLocaleString("en-GB")} km.`;
}

export function buildVehicleDescriptionAr(v: VehicleDescriptionInput): string {
  const fuel = FUEL_AR[v.fuelType] || clean(v.fuelType);
  const transmission = TRANS_AR[v.transmission] || clean(v.transmission);
  const category = CATEGORY_AR[clean(v.categoryName)] || clean(v.categoryName);
  return `بيانات السيارة المنشورة: ${clean(v.brand)} ${clean(v.model)} (${v.year})؛ الفئة ${category}؛ الوقود ${fuel}؛ ناقل الحركة ${transmission}؛ عدد المقاعد ${v.seats}؛ عداد المسافة ${v.mileage.toLocaleString("en-GB")} كم.`;
}

/** Localize generated summaries while leaving agency-written descriptions intact. */
export function localizedVehicleDescription(
  v: Omit<VehicleDescriptionInput, "categoryName"> & {
    category: { name: string };
    description: string | null;
  },
  locale: "fr" | "ar" | "en",
): string | null {
  const text = v.description;
  if (!text) return text;
  const wasGenerated = text.startsWith(GENERATED_PREFIX) || text.startsWith(LEGACY_GENERATED_PREFIX);
  if (!wasGenerated) return text;

  const input: VehicleDescriptionInput = { ...v, categoryName: v.category.name };
  if (locale === "fr") return buildVehicleDescription(input);
  return locale === "en" ? buildVehicleDescriptionEn(input) : buildVehicleDescriptionAr(input);
}
