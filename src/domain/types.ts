export type Locale = "fr" | "ar" | "en";
export type CategorySlug = "citadine" | "premium" | "suv" | "utilitaire";
export type Transmission = "automatic" | "manual";
export type Fuel = "diesel" | "petrol" | "hybrid" | "electric";
export type AvailabilityStatus = "available" | "unavailable" | "unknown";

export interface Category {
  slug: CategorySlug;
  name: string;
}

export interface VehiclePhoto {
  src: string;
  alt: string;
  width: number;
  height: number;
  nonContractual?: boolean;
}

export interface Vehicle {
  id: string;
  slug: string;
  make: string;
  model: string;
  year: number | null;
  category: Category | null;
  transmission: Transmission | null;
  fuel: Fuel | null;
  seats: number | null;
  luggage: number | null;
  pricePerDayTtcMad: number | null;
  priceBasis: "fixed" | "from" | null;
  photos: readonly VehiclePhoto[];
  availability: AvailabilityStatus;
  /** Fixture provenance; never infer vehicle facts from this marker. */
  __mock: true;
  placeholder: boolean;
}

export type PickupKind = "airport" | "station" | "hotel" | "home";

export interface Location {
  id: string;
  label: string;
  kind: PickupKind;
  city: "Rabat" | "Sale" | "Casablanca";
  airportCode?: "RBA" | "CMN";
  onRequest?: boolean;
}

export interface PricingQuote {
  billableDays: number;
  ratePerDayTtcMad: number;
  subtotalTtcMad: number;
  additionalFeesMad: 0;
  totalTtcMad: number;
  vatIncluded: true;
}

export interface BookingRequest {
  vehicleId: string;
  pickupLocationId: string;
  returnLocationId: string;
  pickupAt: string;
  returnAt: string;
  customer: {
    fullName: string;
    phone: string;
    email?: string;
  };
  preferredContact: "phone" | "whatsapp";
}

export interface BookingReceipt {
  reference: string;
  status: "request-received";
  persisted: false;
}

export interface AirportRequest {
  airport: "RBA" | "CMN";
  flightNumber: string;
  arrivalAt: string;
  passengerName: string;
  phone: string;
  vehicleId?: string;
}

export interface AirportRequestResult {
  whatsappUrl: string;
  sent: false;
}

export interface Review {
  id: string;
  author: string;
  rating: number;
  quote: string;
  source?: string;
  verified: boolean;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface AvailabilityQuery {
  vehicleId: string;
  pickupAt: string;
  returnAt: string;
}

export interface AvailabilityResult {
  status: AvailabilityStatus;
  reason?: "no-calendar-data" | "placeholder-vehicle";
}
