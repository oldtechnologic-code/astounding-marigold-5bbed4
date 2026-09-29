import { FIRST_BOOKING_FLAG_KEY } from "@/lib/first-reservation";
import type { PublicReservation, VehicleCategory } from "@/lib/types";

type SafeVehicleForConfirmation = {
  brand: string;
  model: string;
  year: number;
  category: VehicleCategory;
};

export interface ConfirmationReservationDto {
  reference: string;
  startDate: Date | string;
  endDate: Date | string;
  dailyPriceHT: number;
  days: number;
  subtotalHT: number;
  tvaRate: number;
  tvaAmount: number;
  totalTTC: number;
  depositAmount: number;
  status: string;
  options: string | null;
  pickupLocation: string | null;
  dropoffLocation: string | null;
  vehicle: SafeVehicleForConfirmation | null;
}

export interface ReservationApiDto {
  reference: string;
  status: string;
  startDate: Date | string;
  endDate: Date | string;
  days: number;
  pricing: {
    dailyPriceHT: number;
    subtotalHT: number;
    tvaRate: number;
    tvaAmount: number;
    totalTTC: number;
  };
  depositAmount: number;
  vehicle: { brand: string; model: string } | null;
  pickupLocation: string | null;
  dropoffLocation: string | null;
}

function safeParseOptions(raw: string | null): Record<string, unknown> | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

/**
 * Keep only pricing / display option metadata. The DB JSON also stores driver
 * details for the admin app (licence country, nationality, etc.); those must
 * never be serialized into public page payloads.
 */
export function sanitizeReservationOptions(raw: string | null): string | null {
  const parsed = safeParseOptions(raw);
  if (!parsed) return null;
  const out: Record<string, unknown> = {};
  if (Array.isArray(parsed.ids)) out.ids = parsed.ids.filter((x) => typeof x === "string");
  if (Array.isArray(parsed.options)) {
    out.options = parsed.options
      .filter((x) => x && typeof x === "object")
      .map((x: any) => ({
        id: typeof x.id === "string" ? x.id : undefined,
        label: typeof x.label === "string" ? x.label : undefined,
        pricePerDayHT: typeof x.pricePerDayHT === "number" ? x.pricePerDayHT : undefined,
        days: typeof x.days === "number" ? x.days : undefined,
        totalHT: typeof x.totalHT === "number" ? x.totalHT : undefined,
      }))
      .filter((x) => x.id && x.label);
  }
  if (typeof parsed.optionsHT === "number") out.optionsHT = parsed.optionsHT;
  if (parsed[FIRST_BOOKING_FLAG_KEY] === true) out[FIRST_BOOKING_FLAG_KEY] = true;
  if (typeof parsed.firstBookingDiscountHT === "number") out.firstBookingDiscountHT = parsed.firstBookingDiscountHT;
  if (typeof parsed.totalTTCBeforeDiscount === "number") out.totalTTCBeforeDiscount = parsed.totalTTCBeforeDiscount;
  return Object.keys(out).length ? JSON.stringify(out) : null;
}

export function toReservationApiDto(reservation: PublicReservation): ReservationApiDto {
  return {
    reference: reservation.reference,
    status: reservation.status,
    startDate: reservation.startDate,
    endDate: reservation.endDate,
    days: reservation.days,
    pricing: {
      dailyPriceHT: reservation.dailyPriceHT,
      subtotalHT: reservation.subtotalHT,
      tvaRate: reservation.tvaRate,
      tvaAmount: reservation.tvaAmount,
      totalTTC: reservation.totalTTC,
    },
    depositAmount: reservation.depositAmount,
    vehicle: reservation.vehicle
      ? { brand: reservation.vehicle.brand, model: reservation.vehicle.model }
      : null,
    pickupLocation: reservation.pickupLocation,
    dropoffLocation: reservation.dropoffLocation,
  };
}

export function toConfirmationReservationDto(reservation: PublicReservation | null): ConfirmationReservationDto | null {
  if (!reservation) return null;
  return {
    reference: reservation.reference,
    startDate: reservation.startDate,
    endDate: reservation.endDate,
    dailyPriceHT: reservation.dailyPriceHT,
    days: reservation.days,
    subtotalHT: reservation.subtotalHT,
    tvaRate: reservation.tvaRate,
    tvaAmount: reservation.tvaAmount,
    totalTTC: reservation.totalTTC,
    depositAmount: reservation.depositAmount,
    status: reservation.status,
    options: sanitizeReservationOptions(reservation.options),
    pickupLocation: reservation.pickupLocation,
    dropoffLocation: reservation.dropoffLocation,
    vehicle: reservation.vehicle
      ? {
          brand: reservation.vehicle.brand,
          model: reservation.vehicle.model,
          year: reservation.vehicle.year,
          category: reservation.vehicle.category,
        }
      : null,
  };
}
