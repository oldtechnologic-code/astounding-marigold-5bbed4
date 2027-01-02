import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ReservationsRoad } from "@/components/cockpit/pilot/reservations-road";
import { describe, expect, it } from "vitest";
import { dashboardPeriod } from "@/lib/cockpit/dashboard-period";
import { reservationRoadSegments } from "@/lib/cockpit/reservation-road";

describe("Route des encaissements", () => {
  it("conserve les sept jours civils et associe les dossiers à leur jour de création", () => {
    const { period } = dashboardPeriod(new Date("2026-01-01T23:00:00Z"), "week");
    const records = [
      { reference: "R-2", day: "2026-01-01", amount: 760 },
      { reference: "R-1", day: "2026-01-01", amount: 1000 },
      { reference: "R-3", day: "2025-12-26", amount: 80 },
    ];
    const segments = reservationRoadSegments(period, records);
    expect(segments.map(({ from }) => from)).toEqual([
      "2025-12-27", "2025-12-28", "2025-12-29", "2025-12-30", "2025-12-31", "2026-01-01", "2026-01-02",
    ]);
    expect(segments.map(({ amount }) => amount)).toEqual([0, 0, 0, 0, 0, 1760, 0]);
    expect(segments[5].reservations.map(row => row.reference)).toEqual(["R-1", "R-2"]);
  });

  it("sépare les semaines civiles et coupe aux limites du mois précédent", () => {
    const { period } = dashboardPeriod(new Date("2026-09-02T12:00:00Z"), "previous");
    const segments = reservationRoadSegments(period, [
      { reference: "R-1", day: "2026-08-02", amount: 100 },
      { reference: "R-2", day: "2026-08-03", amount: 20 },
      { reference: "R-3", day: "2026-08-31", amount: 80 },
    ]);
    expect(segments.map(({ from, to, amount }) => [from.slice(-2), to.slice(-2), amount])).toEqual([
      ["01", "02", 100], ["03", "09", 20], ["10", "16", 0], ["17", "23", 0], ["24", "30", 0], ["31", "31", 80],
    ]);
  });

  it("garde sept boutons accessibles quand la période est vide sans inventer de versement", () => {
    const { period } = dashboardPeriod(new Date("2026-01-02T10:00:00Z"), "week");
    const html = renderToStaticMarkup(createElement(ReservationsRoad, {
      period, records: [{ reference: "R-FREE", day: "2026-01-02", amount: 0 }], lang: "fr",
    }));
    expect(html.match(/class="road-segment"/g)).toHaveLength(7);
    expect(html).toContain('role="status">Aucun encaissement');
    expect(html).not.toContain('class="road-car"');
  });

});
