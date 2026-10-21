import assert from "node:assert/strict";
import { computeBookingPrice } from "../../src/lib/booking-pricing.ts";
import { formatMAD } from "../../src/lib/format.ts";

const expected = [
  { days: 1, total: 300, discountPercent: 0, discountAmount: 0 },
  { days: 2, total: 600, discountPercent: 0, discountAmount: 0 },
  { days: 6, total: 1800, discountPercent: 0, discountAmount: 0 },
  { days: 7, total: 1890, discountPercent: 10, discountAmount: 210 },
  { days: 8, total: 2160, discountPercent: 10, discountAmount: 240 },
] as const;

for (const testCase of expected) {
  assert.deepEqual(computeBookingPrice(300, testCase.days), {
    dailyRate: 300,
    days: testCase.days,
    discountPercent: testCase.discountPercent,
    discountAmount: testCase.discountAmount,
    total: testCase.total,
  });
}
assert.throws(() => computeBookingPrice(-1, 1), RangeError);
assert.throws(() => computeBookingPrice(300, 0), RangeError);
assert.throws(() => computeBookingPrice(300, 1.5), RangeError);
assert.equal(formatMAD(2160, "fr"), "2 160 MAD");
assert.equal(formatMAD(2160, "en"), "2,160 MAD");

console.log("PASS computeBookingPrice: 1/2/6/7/8 jours à 300 MAD, remise TTC dès 7 jours et entrées invalides");
