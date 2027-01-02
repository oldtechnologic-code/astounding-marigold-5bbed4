import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MobileRevenueTrace, revenueRoadGeometry } from "@/components/cockpit/pilot/mobile-revenue-trace";
import { ReservationOdometer, ReservationsRoad } from "@/components/cockpit/pilot/reservations-road";
import { dashboardPeriod } from "@/lib/cockpit/dashboard-period";

describe("night dashboard charts", () => {
  const { period } = dashboardPeriod(new Date("2026-01-02T10:00:00Z"), "week");
  const record = (n: number) => Array.from({ length: n }, (_, i) => ({ reference: `R-${i}`, day: "2026-01-01", amount: 250 }));
  it("keeps the empty road and the individual segment buttons", () => {
    const html = renderToStaticMarkup(createElement(ReservationsRoad, { period, records: [], lang: "fr" }));
    expect(html).toContain("Aucun encaissement");
    expect(html.match(/class="road-segment"/g)).toHaveLength(7);
    expect(html).not.toContain('<use href=');
  });
  it("draws one car on the lower lane and two cars with the total for five", () => {
    const one = renderToStaticMarkup(createElement(ReservationsRoad, { period, records: record(1), lang: "fr" }));
    expect(one.match(/<use /g)).toHaveLength(1);
    expect(one).toContain('y="106"');
    const five = renderToStaticMarkup(createElement(ReservationsRoad, { period, records: record(5), lang: "fr" }));
    expect(five.match(/<use /g)).toHaveLength(2);
    expect(five).toContain('>5</text>');
    expect(five).toContain('5 réservations');
  });
  it("uses compact digits and a thousands separator for 125430", () => {
    const html = renderToStaticMarkup(createElement(ReservationOdometer, { value: 125430, lang: "fr" }));
    expect(html).toContain('data-compact="true"');
    expect(html).toContain('data-group="true"');
    expect(html).toContain('125');
  });
  it("preserves zero and a peak on the final day without a marked circle", () => {
    expect(revenueRoadGeometry([0, 0, 0]).path).toContain('62');
    const empty = renderToStaticMarkup(createElement(MobileRevenueTrace, { values: [0, 0, 0], from: period.from, lang: "fr" }));
    expect(empty).toContain('aria-label="Aucun encaissement"');
    expect(empty).not.toContain('r="8"');
    expect(empty).not.toContain('<text');
    expect(revenueRoadGeometry([0, 0, 100]).peak).toBe(2);
    const html = renderToStaticMarkup(createElement(MobileRevenueTrace, { values: [0, 0, 100], from: period.from, lang: "fr" }));
    expect(html).not.toContain('r="8"');
    expect(html).toContain('100');
  });
  it("preserves decreases instead of inventing revenue", () => {
    const result = revenueRoadGeometry([100, -50, 25]);
    expect(result.totals).toEqual([100, 50, 75]);
    expect(result.points[1].y).toBeGreaterThan(result.points[0].y);
  });
  it("keeps the existing civil-week segments for month views", () => {
    const { period: month } = dashboardPeriod(new Date("2026-09-02T12:00:00Z"), "previous");
    const html = renderToStaticMarkup(createElement(ReservationsRoad, { period: month, records: record(0), lang: "fr" }));
    expect(html.match(/class="road-segment"/g)).toHaveLength(6);
  });
});
