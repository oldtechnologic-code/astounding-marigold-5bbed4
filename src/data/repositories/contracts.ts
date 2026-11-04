import type {
  AirportRequest,
  AirportRequestResult,
  AvailabilityQuery,
  AvailabilityResult,
  BookingReceipt,
  BookingRequest,
  Category,
  FaqItem,
  Location,
  PricingQuote,
  Review,
  Vehicle,
} from "@/domain/types";

export interface VehicleFilters {
  category?: Category["slug"];
  transmission?: Vehicle["transmission"];
  fuel?: Vehicle["fuel"];
  seatsAtLeast?: number;
  priceAtMostMad?: number;
  includePlaceholders?: boolean;
}

export interface VehicleSort {
  field: "pricePerDayTtcMad" | "make";
  direction: "asc" | "desc";
}

export interface VehicleRepository {
  list(options?: {
    filters?: VehicleFilters;
    sort?: VehicleSort;
  }): Promise<readonly Vehicle[]>;
  getBySlug(slug: string): Promise<Vehicle | null>;
  getSimilar(vehicleId: string, limit?: number): Promise<readonly Vehicle[]>;
  listCategories(): Promise<readonly Category[]>;
}

export interface AvailabilityService {
  check(query: AvailabilityQuery): Promise<AvailabilityResult>;
}

export interface PricingService {
  quote(input: { dailyRateTtcMad: number; billableDays: number }): PricingQuote;
}

export interface BookingService {
  create(request: BookingRequest): Promise<BookingReceipt>;
}

export interface AirportRequestService {
  create(request: AirportRequest): Promise<AirportRequestResult>;
}

export interface ReviewRepository {
  list(): Promise<readonly Review[]>;
}

export interface FaqRepository {
  list(locale: "fr" | "ar" | "en"): Promise<readonly FaqItem[]>;
}

export interface LocationRepository {
  list(): Promise<readonly Location[]>;
}

export interface DataServices {
  vehicles: VehicleRepository;
  availability: AvailabilityService;
  pricing: PricingService;
  bookings: BookingService;
  airportRequests: AirportRequestService;
  reviews: ReviewRepository;
  faqs: FaqRepository;
  locations: LocationRepository;
}
