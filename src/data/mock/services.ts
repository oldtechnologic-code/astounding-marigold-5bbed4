import { calculatePricingQuote } from "@/domain/pricing";
import type {
  DataServices,
  VehicleFilters,
} from "@/data/repositories/contracts";
import { mockCategories, mockVehicles } from "./vehicles";
import { mockLocations } from "./locations";
import { whatsappUrl } from "@/config/agency";

const matchesFilters = (
  vehicle: (typeof mockVehicles)[number],
  filters: VehicleFilters = {},
) => {
  if (!filters.includePlaceholders && vehicle.placeholder) return false;
  if (filters.category && vehicle.category?.slug !== filters.category)
    return false;
  if (filters.transmission && vehicle.transmission !== filters.transmission)
    return false;
  if (filters.fuel && vehicle.fuel !== filters.fuel) return false;
  if (
    filters.seatsAtLeast &&
    (vehicle.seats === null || vehicle.seats < filters.seatsAtLeast)
  )
    return false;
  if (
    filters.priceAtMostMad &&
    (vehicle.pricePerDayTtcMad === null ||
      vehicle.pricePerDayTtcMad > filters.priceAtMostMad)
  )
    return false;
  return true;
};

export const mockDataServices: DataServices = {
  vehicles: {
    async list({ filters, sort } = {}) {
      const vehicles = mockVehicles.filter((vehicle) =>
        matchesFilters(vehicle, filters),
      );
      if (!sort) return vehicles;
      return [...vehicles].sort((a, b) => {
        const left = a[sort.field];
        const right = b[sort.field];
        const compare =
          typeof left === "number" && typeof right === "number"
            ? left - right
            : String(left ?? "").localeCompare(String(right ?? ""));
        return sort.direction === "asc" ? compare : -compare;
      });
    },
    async getBySlug(slug) {
      return mockVehicles.find((vehicle) => vehicle.slug === slug) ?? null;
    },
    async getSimilar(vehicleId, limit = 3) {
      const selected = mockVehicles.find((vehicle) => vehicle.id === vehicleId);
      if (!selected?.category) return [];
      return mockVehicles
        .filter(
          (vehicle) =>
            vehicle.id !== vehicleId &&
            !vehicle.placeholder &&
            vehicle.category?.slug === selected.category?.slug,
        )
        .slice(0, limit);
    },
    async listCategories() {
      return mockCategories;
    },
  },
  availability: {
    async check({ vehicleId }) {
      const vehicle = mockVehicles.find((item) => item.id === vehicleId);
      if (vehicle?.placeholder)
        return { status: "unknown", reason: "placeholder-vehicle" };
      return { status: "unknown", reason: "no-calendar-data" };
    },
  },
  pricing: {
    quote: calculatePricingQuote,
  },
  bookings: {
    async create() {
      return {
        reference: `MOCK-${crypto.randomUUID()}`,
        status: "request-received",
        persisted: false,
      };
    },
  },
  airportRequests: {
    async create(request) {
      const message = [
        `Demande d’accueil aéroport ${request.airport}`,
        `Vol : ${request.flightNumber}`,
        `Arrivée : ${request.arrivalAt}`,
        `Nom : ${request.passengerName}`,
        `Téléphone : ${request.phone}`,
        request.vehicleId ? `Véhicule : ${request.vehicleId}` : undefined,
      ]
        .filter(Boolean)
        .join("\n");
      return { whatsappUrl: whatsappUrl(message), sent: false };
    },
  },
  reviews: {
    async list() {
      return [];
    },
  },
  faqs: {
    async list() {
      return [];
    },
  },
  locations: {
    async list() {
      return mockLocations;
    },
  },
};
