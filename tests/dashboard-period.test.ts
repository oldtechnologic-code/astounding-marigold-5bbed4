import { afterEach, describe, expect, it, vi } from "vitest";
import { buildDemoSnapshot } from "@/lib/cockpit/dashboard-demo";
import { dashboardPeriod, daysDiff, parseDashboardPeriod, planningDays, todayWindow } from "@/lib/cockpit/dashboard-period";
import { dateDuJourMaroc } from "@/lib/date-maroc";

const D = (s: string) => new Date(s);
const bounds = (w: { gte: Date; lt: Date }) => [w.gte.toISOString(), w.lt.toISOString()];

describe("Fenêtres TTC semi-ouvertes en Africa/Casablanca", () => {
  it("choisit month sans paramètre et pour une valeur inconnue", () => {
    expect([null, "", "other", "month", "week", "previous"].map(parseDashboardPeriod)).toEqual(["month", "month", "month", "month", "week", "previous"]);
  });
  it("bascule au 1er à minuit marocain, pas à minuit UTC", () => {
    const now = D("2026-05-31T23:00:00Z");
    const { current, reference, period } = dashboardPeriod(now);
    expect(current.gte).toEqual(now);
    expect(current.lt).toEqual(now);
    expect(reference.lt).toEqual(reference.gte);
    expect(period.key).toBe("month");
    expect(planningDays(now).map(d => d.key)).toEqual(Array.from({ length: 7 }, (_, i) => `2026-06-0${i + 1}`));
  });
  it("compare au même jour et à la même heure civile, millisecondes comprises, même après le ramadan", () => {
    const { current, reference } = dashboardPeriod(D("2025-04-12T12:34:56.789Z"));
    expect(bounds(current)).toEqual(["2025-04-01T00:00:00.000Z", "2025-04-12T12:34:56.789Z"]);
    expect(bounds(reference)).toEqual(["2025-03-01T00:00:00.000Z", "2025-03-12T13:34:56.789Z"]);
  });
  it.each(["2024", "2025"])("ne déborde pas de février (31 mars %s)", year => {
    const { current, reference } = dashboardPeriod(D(`${year}-03-31T12:00:00Z`));
    expect(reference.lt).toEqual(current.gte);
    expect(dateDuJourMaroc(new Date(reference.lt.getTime() - 1))).toBe(`${year}-02-${year === "2024" ? 29 : 28}`);
  });
  it("previous compare deux mois complets de part et d’autre du changement d’année", () => {
    const { current, reference, period } = dashboardPeriod(D("2025-12-31T23:15:00Z"), "previous");
    expect(bounds(current)).toEqual(["2025-11-30T23:00:00.000Z", "2025-12-31T23:00:00.000Z"]);
    expect(bounds(reference)).toEqual(["2025-10-31T23:00:00.000Z", "2025-11-30T23:00:00.000Z"]);
    expect([period.from, period.to]).toEqual(bounds(current));
  });
  it.each([
    ["2025-02-25T12:30:00.000Z", "2025-02-19", "2025-02-12", "2025-02-18T11:30:00.000Z"],
    ["2025-04-08T12:30:00.000Z", "2025-04-02", "2025-03-26", "2025-04-01T13:30:00.000Z"],
  ])("week couvre sept dates civiles et compare à la même heure locale au %s", (now, start, referenceStart, referenceEnd) => {
    const { current, reference } = dashboardPeriod(D(now), "week");
    expect(dateDuJourMaroc(current.gte)).toBe(start);
    expect(dateDuJourMaroc(reference.gte)).toBe(referenceStart);
    expect(current.lt).toEqual(D(now));
    expect(reference.lt).toEqual(D(referenceEnd));
    expect(daysDiff(current.gte, current.lt)).toBe(6);
    expect(daysDiff(reference.gte, reference.lt)).toBe(6);
    expect(reference.lt.getTime()).toBeLessThanOrEqual(current.gte.getTime());
  });
  it("conserve sept dates, avec un dernier jour vide, à minuit marocain", () => {
    const now = D("2026-05-31T23:00:00Z");
    const snapshot = buildDemoSnapshot({}, "week", now);
    const revenue = snapshot.kpis.find(kpi => kpi.id === "revenue")!;
    expect(revenue.spark).toHaveLength(7);
    expect(revenue.spark?.at(-1)).toBe(0);
    expect(revenue.prevSpark).toHaveLength(7);
    expect(revenue.prevSpark?.at(-1)).toBe(0);
  });
  it.each([
    ["2025-02-23T10:00:00Z", 25], ["2025-04-06T10:00:00Z", 23],
  ] as const)("les jours civils n’ont pas toujours 24h (%s)", (now, hours) => {
    const { gte, lt } = todayWindow(D(now));
    expect((+lt - +gte) / 3_600_000).toBe(hours);
    expect(daysDiff(gte, lt)).toBe(1);
    expect(daysDiff(gte, new Date(+lt - 1))).toBe(0);
  });
});

describe("Contrat de démonstration", () => {
  afterEach(() => vi.useRealTimers());
  it("identifie les données fictives et ne change que la période et le TTC", () => {
    vi.useFakeTimers();
    const now = D("2025-11-24T16:00:00Z");
    vi.setSystemTime(now);
    const month = buildDemoSnapshot();
    expect(month).toEqual(buildDemoSnapshot({}, now));
    expect(month).toMatchObject({ source: "demo", warnings: [], period: { key: "month" }, todayCounts: { departures: 0, returns: 1 } });
    const amounts = new Set<number>();
    for (const key of ["month", "week", "previous"] as const) {
      const snapshot = buildDemoSnapshot({}, key);
      const ttc = snapshot.kpis.find(k => k.id === "revenue")!;
      amounts.add(ttc.value);
      expect(ttc.compareLabel).toEqual(dashboardPeriod(now, key).compareLabel);
      expect(snapshot.period).toEqual(dashboardPeriod(now, key).period);
      expect(snapshot.revenueReservations?.reduce((sum, row) => sum + row.amount, 0)).toBe(ttc.value);
      expect({ ...snapshot, period: month.period, revenueReservations: month.revenueReservations, kpis: snapshot.kpis.filter(k => k.id !== "revenue") })
        .toEqual({ ...month, kpis: month.kpis.filter(k => k.id !== "revenue") });
    }
    expect(amounts.size).toBe(3);
    expect(buildDemoSnapshot({ empty: true }, "previous").todayCounts).toEqual({ departures: 0, returns: 0 });
  });
  it("ancre les mouvements à la date marocaine, y compris en mode extrême", () => {
    const now = D("2026-05-31T23:30:00Z");
    const snapshot = buildDemoSnapshot({ extreme: true }, now);
    expect(snapshot.planning.days[0].key).toBe("2026-06-01");
    for (const row of [...snapshot.movements.departures, ...snapshot.movements.returns]) {
      expect(daysDiff(now, D(row.at))).toBe(row.offsetDays);
    }
  });
});
