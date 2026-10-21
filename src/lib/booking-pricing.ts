/** Canonical rental price calculation. Daily rates are always VAT-inclusive. */
export interface BookingPrice {
  dailyRate: number;
  days: number;
  discountPercent: 0 | 10;
  discountAmount: number;
  total: number;
}

/** One authoritative rule used by server API and reservation persistence. */
export function computeBookingPrice(dailyRate: number, days: number): BookingPrice {
  if (!Number.isFinite(dailyRate) || dailyRate < 0) {
    throw new RangeError("dailyRate must be a non-negative finite number");
  }
  if (!Number.isInteger(days) || days < 1) {
    throw new RangeError("days must be a positive integer");
  }

  const discountPercent: 0 | 10 = days >= 7 ? 10 : 0;
  const undiscountedTotal = dailyRate * days;
  const total = Math.round(undiscountedTotal * (discountPercent ? 0.9 : 1));
  return {
    dailyRate,
    days,
    discountPercent,
    discountAmount: Math.round(undiscountedTotal - total),
    total,
  };
}

/** Server-side display value, derived from the canonical seven-day quote. */
export function discountedDailyRate(dailyRate: number): number {
  return Math.round(computeBookingPrice(dailyRate, 7).total / 7);
}
