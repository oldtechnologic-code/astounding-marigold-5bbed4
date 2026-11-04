import type { PricingQuote } from "./types";

/** Pure quote arithmetic; rental-day policy is deliberately supplied by the caller. */
export function calculatePricingQuote(input: {
  dailyRateTtcMad: number;
  billableDays: number;
}): PricingQuote {
  const { dailyRateTtcMad, billableDays } = input;
  if (!Number.isFinite(dailyRateTtcMad) || dailyRateTtcMad <= 0) {
    throw new RangeError(
      "The TTC daily rate must be a positive finite number.",
    );
  }
  if (!Number.isInteger(billableDays) || billableDays < 1) {
    throw new RangeError("Billable days must be a positive integer.");
  }

  const subtotalTtcMad = dailyRateTtcMad * billableDays;
  return {
    billableDays,
    ratePerDayTtcMad: dailyRateTtcMad,
    subtotalTtcMad,
    additionalFeesMad: 0,
    totalTtcMad: subtotalTtcMad,
    vatIncluded: true,
  };
}
