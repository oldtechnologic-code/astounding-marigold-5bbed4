import { describe, expect, it } from "vitest";
import { calculatePricingQuote } from "@/domain/pricing";

describe("calculatePricingQuote", () => {
  it("multiplies a supplied integer day count without inventing a rental-day policy", () => {
    expect(
      calculatePricingQuote({ dailyRateTtcMad: 300, billableDays: 3 }),
    ).toEqual({
      billableDays: 3,
      ratePerDayTtcMad: 300,
      subtotalTtcMad: 900,
      additionalFeesMad: 0,
      totalTtcMad: 900,
      vatIncluded: true,
    });
  });

  it("rejects an invalid rate", () => {
    expect(() =>
      calculatePricingQuote({ dailyRateTtcMad: 0, billableDays: 1 }),
    ).toThrow(RangeError);
  });

  it.each([0, 1.5, -1])(
    "rejects an invalid supplied day count: %s",
    (billableDays) => {
      expect(() =>
        calculatePricingQuote({ dailyRateTtcMad: 300, billableDays }),
      ).toThrow(RangeError);
    },
  );
});
