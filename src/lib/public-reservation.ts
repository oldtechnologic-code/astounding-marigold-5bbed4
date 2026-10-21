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
  dailyRate: number;
  days: number;
  discountPercent: 0 | 10;
  discountAmount: number;
  total: number;
  depositAmount: number;
  status: string;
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
    dailyRate: number;
    days: number;
    discountPercent: 0 | 10;
    discountAmount: number;
    total: number;
  };
  depositAmount: number;
  vehicle: { brand: string; model: string } | null;
  pickupLocation: string | null;
  dropoffLocation: string | null;
}

export function toReservationApiDto(reservation: PublicReservation): ReservationApiDto {
  return {
    reference: reservation.reference,
    status: reservation.status,
    startDate: reservation.startDate,
    endDate: reservation.endDate,
    days: reservation.days,
    pricing: {
      dailyRate: reservation.dailyRate,
      days: reservation.days,
      discountPercent: reservation.discountPercent,
      discountAmount: reservation.discountAmount,
      total: reservation.total,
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
    dailyRate: reservation.dailyRate,
    days: reservation.days,
    discountPercent: reservation.discountPercent,
    discountAmount: reservation.discountAmount,
    total: reservation.total,
    depositAmount: reservation.depositAmount,
    status: reservation.status,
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
