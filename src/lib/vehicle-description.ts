/**
 * Génère une description de véhicule à partir de ses données réelles.
 * Utilisée quand la base ne fournit pas de champ `description`.
 * (Le contenu dérive des attributs réels : marque, modèle, année, carburant, boîte, places.)
 */

const FUEL: Record<string, string> = {
  essence: "essence",
  diesel: "diesel",
  hybride: "hybride",
  électrique: "électrique",
  electric: "électrique",
};
const TRANS: Record<string, string> = {
  manuelle: "manuelle",
  automatique: "automatique",
};

export function buildVehicleDescription(v: {
  brand: string;
  model: string;
  year: number;
  categoryName: string;
  fuelType: string;
  transmission: string;
  seats: number;
  mileage: number;
}): string {
  const fuel = FUEL[v.fuelType] || v.fuelType;
  const trans = TRANS[v.transmission] || v.transmission;
  return [
    `Louez la ${v.brand} ${v.model} (${v.year}), un véhicule ${resultCategory(v.categoryName)} idéal pour vos trajets au Maroc.`,
    `Proposée en motorisation ${fuel} avec boîte ${trans}, elle offre ${v.seats} places pour un confort optimal.`,
    `Entretien régulier, kilométrage contrôlé (${v.mileage.toLocaleString("fr-FR")} km) et prête pour la route.`,
    `Réservez-la en ligne chez Ahmed Red Cars à un tarif transparent, TVA 20 % incluse.`,
  ].join(" ");
}

function resultCategory(cat: string): string {
  const map: Record<string, string> = {
    Économique: "économique et fiable",
    Citadine: "agile et pratique en ville",
    Berline: "spacieux et élégant",
    SUV: "robuste et polyvalent",
    Premium: "premium alliant confort et prestige",
    Utilitaire: "utilitaire polyvalent",
  };
  return map[cat] || cat.toLowerCase();
}

// ------------------------------------------------------------
// Versions anglaise et arabe de la description générée.
// La base ne contient qu'une description (en français) : quand elle a été
// générée par `buildVehicleDescription` (« Louez la … »), on la régénère
// dans la langue du visiteur à partir des mêmes données réelles. Un texte
// rédigé à la main par l'agence reste affiché tel quel (repli français).
// ------------------------------------------------------------
type DescriptionInput = {
  brand: string;
  model: string;
  year: number;
  categoryName: string;
  fuelType: string;
  transmission: string;
  seats: number;
  mileage: number;
};

const clean = (s: string) => s.replace(/\s+/g, " ").trim();

const FUEL_EN: Record<string, string> = { essence: "petrol", diesel: "diesel", hybride: "hybrid", électrique: "electric", electric: "electric" };
const TRANS_EN: Record<string, string> = { manuelle: "manual", automatique: "automatic" };
const CATEGORY_EN: Record<string, string> = {
  Économique: "an economical, reliable vehicle",
  Citadine: "a nimble vehicle that is practical in town",
  Berline: "a spacious, elegant vehicle",
  SUV: "a robust, versatile vehicle",
  Premium: "a premium vehicle combining comfort and prestige",
  Utilitaire: "a versatile utility vehicle",
};

export function buildVehicleDescriptionEn(v: DescriptionInput): string {
  const fuel = FUEL_EN[v.fuelType] || v.fuelType;
  const trans = TRANS_EN[v.transmission] || v.transmission;
  return [
    `Rent the ${clean(v.brand)} ${clean(v.model)} (${v.year}), ${CATEGORY_EN[clean(v.categoryName)] || "a vehicle"} ideal for your journeys in Morocco.`,
    `With its ${fuel} engine and ${trans} gearbox, it offers ${v.seats} seats for optimal comfort.`,
    `Regularly serviced, with checked mileage (${v.mileage.toLocaleString("en-GB")} km), it is ready for the road.`,
    `Book it online with Ahmed Red Cars at a transparent rate, with 20% VAT included in the displayed price.`,
  ].join(" ");
}

const FUEL_AR: Record<string, string> = { essence: "بنزين", diesel: "ديزل", hybride: "هجين", électrique: "كهربائي", electric: "كهربائي" };
const TRANS_AR: Record<string, string> = { manuelle: "يدوي", automatique: "أوتوماتيكي" };
const CATEGORY_AR: Record<string, string> = {
  Économique: "سيارة اقتصادية وموثوقة",
  Citadine: "سيارة رشيقة وعملية داخل المدينة",
  Berline: "سيارة فسيحة وأنيقة",
  SUV: "سيارة قوية ومتعددة الاستعمالات",
  Premium: "سيارة فاخرة تجمع بين الراحة والأناقة",
  Utilitaire: "سيارة نفعية متعددة الاستعمالات",
};

export function buildVehicleDescriptionAr(v: DescriptionInput): string {
  const fuel = FUEL_AR[v.fuelType] || v.fuelType;
  const trans = TRANS_AR[v.transmission] || v.transmission;
  return [
    `استأجروا ${clean(v.brand)} ${clean(v.model)} (${v.year})، ${CATEGORY_AR[clean(v.categoryName)] || "سيارة"} مثالية لتنقلاتكم في المغرب.`,
    `بمحرك ${fuel} وناقل حركة ${trans}، توفر ${v.seats} مقاعد لراحة مثالية.`,
    `صيانة منتظمة وعدّاد مسافات مراقَب (${v.mileage.toLocaleString("en-GB")} كلم)، وهي جاهزة للطريق.`,
    `احجزوها عبر الإنترنت لدى Ahmed Red Cars بسعر شفاف شامل ضريبة القيمة المضافة 20%.`,
  ].join(" ");
}

/** Description à afficher dans la langue active (repli : texte d'origine). */
export function localizedVehicleDescription(
  v: Omit<DescriptionInput, "categoryName"> & { description: string | null; category: { name: string } },
  locale: "fr" | "ar" | "en",
): string | null {
  const text = v.description;
  if (!text || locale === "fr" || !text.startsWith("Louez la ")) return text;
  const input = { ...v, categoryName: v.category.name };
  return locale === "en" ? buildVehicleDescriptionEn(input) : buildVehicleDescriptionAr(input);
}
