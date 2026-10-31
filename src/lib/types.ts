export interface VehicleCategory {
  id: string;
  name: string;
  basePriceDay: number;
  icon: string | null;
  /** Rate displayed for the automatic 10% long-rental offer (computed server-side). */
  discountedDailyRate?: number;
}

/**
 * PHOTO DE VÉHICULE — 1 à N par véhicule.
 *
 * `url` est soit un chemin servi par l'application (photo gérée en base,
 * `/api/public/vehicles/.../photos/...`), soit un fichier du dépôt
 * (`/fleet-real/...`). `alt` reste facultatif : à défaut, l'interface
 * compose un texte à partir du nom, de la catégorie et du rang.
 */
export interface VehiclePhoto {
  url: string;
  alt?: string | null;
  width?: number | null;
  height?: number | null;
}

export interface PublicVehicle {
  id: string;
  plate: string;
  brand: string;
  model: string;
  year: number;
  color: string | null;
  fuelType: string;
  transmission: string;
  seats: number;
  doors: number;
  mileage: number;
  status: string;
  /**
   * Photo historique — sert de PREMIÈRE photo tant que la liste n'existe
   * pas, et reste la source de vérité pour les cartes compactes.
   */
  imageUrl: string | null;
  /**
   * Liste ordonnée des photos (1 à N). Absente tant que la base ne
   * fournit pas de liste : l'interface retombe alors sur `imageUrl`.
   */
  photos?: VehiclePhoto[];
  /** Dimensions natives de la photo (orientation EXIF appliquée), pour le ratio largeur/hauteur sans upscaling. */
  imageWidth?: number | null;
  imageHeight?: number | null;
  description: string | null;
  category: VehicleCategory;
}

export interface Agency {
  id: string;
  name: string;
  address: string;
  city: string;
  phone: string;
  email: string;
  ice: string;
  ifNumber: string;
  patente: string;
  rc: string;
  logoUrl: string | null;
  tvaRate: number;
}

export interface PublicClient {
  id: string;
  type: string;
  firstName: string;
  lastName: string;
  cin?: string | null;
  passportNumber?: string | null;
  phone: string;
  email?: string | null;
  address?: string | null;
  city?: string | null;
  licenseNumber?: string | null;
  licenseExpiryDate?: Date | string | null;
  licenseCountry?: string | null;
  nationality?: string | null;
  kycStatus: string;
}

export interface PublicReservation {
  id: string;
  reference: string;
  vehicleId: string;
  clientId: string;
  startDate: Date | string;
  endDate: Date | string;
  /** Historical DB column `dailyPriceHT` now stores the TTC daily rate. */
  dailyRate: number;
  days: number;
  /** Historical DB column `subtotalHT` now stores the final TTC rental total. */
  total: number;
  discountPercent: 0 | 10;
  discountAmount: number;
  depositAmount: number;
  status: string;
  paymentStatus: string;
  options: string | null;
  pickupLocation: string | null;
  dropoffLocation: string | null;
  createdAt: Date | string;
  vehicle?: PublicVehicle | null;
  client?: PublicClient | null;
}

export interface BookingInput {
  vehicleId: string;
  startDate: string;
  endDate: string;
  pickupLocation: string;
  dropoffLocation: string;
  firstName: string;
  lastName: string;
  phone: string;
  email?: string;
  cin?: string;
  passportNumber?: string;
  licenseNumber?: string;
  licenseCountry?: string;
  nationality?: string;
  address?: string;
  city?: string;
  options?: string | null;
  message?: string;
}

export interface PricingResult {
  dailyRate: number;
  days: number;
  discountPercent: 0 | 10;
  discountAmount: number;
  total: number;
  /** Caution historique : deux journées au tarif journalier normal. */
  depositAmount: number;
}


// ============================================================
// RECHERCHE DE DISPONIBILITÉ — moteur du formulaire d'accueil.
//
// Flow : le client ne choisit plus un véhicule à l'avance. Il envoie une
// période (dates seules) + deux lieux ; le serveur renvoie la liste des
// véhicules libres sur cette période, déjà tarifiés. Le client choisit
// alors dans les résultats et poursuit sur /reservation/[slug].
//
// Convention de durée : sans heure sélectionnée, une journée de location
// vaut une journée calendaire. Les dates sont donc portées à une heure
// d'ouverture unique (PICKUP_HOUR) côté serveur, et les lieux servent à
// signaler une restitution hors agence (frais d'aller simple à valider par
// l'agence — jamais inventés ici).
// ============================================================

/** Heure conventionnelle de prise en charge / restitution (site sans champ heure). */
export const PICKUP_HOUR = 10;

/** Un véhicule retenu par la recherche : la donnée publique + son prix pour la période. */
export interface AvailabilityResult {
  /** Véhicule sans plaque (exposition publique). */
  vehicle: Omit<PublicVehicle, "plate">;
  pricing: PricingResult;
}

/** Réponse de GET /api/public/search. */
export interface AvailabilitySearchResponse {
  period: { startDate: string; endDate: string; days: number };
  pickupLocation: string;
  dropoffLocation: string;
  /** Véhicules examinés par la recherche (flotte louable). */
  fleetCount: number;
  /** Véhicules examinés mais immobilisés par une réservation active. */
  busyCount: number;
  results: AvailabilityResult[];
}

/** Clés de tri acceptées par les résultats (filtrage côté client). */
export type AvailabilitySort = "price_asc" | "price_desc" | "year_desc";
