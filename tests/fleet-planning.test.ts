import { describe, expect, it } from "vitest";
import { layoutFleetPlanning, planningWindow, type PlanningCalendar, type PlanningVehicle } from "@/lib/cockpit/fleet-planning";

const vehicle: PlanningVehicle = { id: "a", plate: "123-A-1", brand: "Dacia", model: "Logan", status: "available" };
const now = new Date("2026-12-29T13:00:00Z");
const { keys } = planningWindow(now, 0);
const range = (from: string, to: string) => ({ startDate: `${from}T12:00:00Z`, endDate: `${to}T12:00:00Z` });
function event(id: string, status: string, from: string, to: string): PlanningCalendar["events"][number] {
  return { id, status, ...range(from, to), reference: id, vehicle, client: { name: "Test" } };
}

describe("dashboard fleet planning", () => {
  it("slides the rolling week in Casablanca and requests both boundary months", () => {
    expect(keys).toEqual(["2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03", "2027-01-04"]);
    expect(planningWindow(now, 0).months).toEqual(["2026-12", "2027-01"]);
    expect(planningWindow(now, 1).keys[0]).toBe("2027-01-05");
    expect(planningWindow(new Date("2026-12-31T23:05:00Z"), 0).months).toContain("2026-12");
  });

  it("deduplicates month results and keeps overlapping rentals in separate lanes", () => {
    const across = event("A", "confirmed", "2026-12-28", "2027-01-02");
    const pending = event("B", "pending", "2027-01-01", "2027-01-01");
    const [row] = layoutFleetPlanning([vehicle], { events: [across, across, pending], blocks: [] }, keys, keys[0]);
    expect(row.overlap).toBe(true);
    expect(row.segments).toMatchObject([
      { id: "A", start: 0, end: 4, lane: 0, tone: "reserved", departure: false, returnDue: true },
      { id: "B", start: 3, end: 3, lane: 1, tone: "pending", departure: true, returnDue: true },
      { tone: "free", start: 5, end: 6 },
    ]);
  });

  it("distinguishes overdue time from the scheduled rental and does not mark past gaps as available", () => {
    const [row] = layoutFleetPlanning([{ ...vehicle, status: "rented" }], {
      events: [event("A", "active", "2026-12-29", "2026-12-30")], blocks: [],
    }, keys, "2027-01-01");
    expect(row.segments).toMatchObject([
      { id: "A", start: 0, end: 1, tone: "rented" },
      { id: "late-A", start: 2, end: 3, tone: "overdue", to: "2026-12-30" },
      { start: 4, end: 6, tone: "unavailable" },
    ]);
    const [past] = layoutFleetPlanning([vehicle], { events: [], blocks: [] }, keys, "2027-01-05");
    expect(past.segments).toHaveLength(0);
  });

  it("keeps one row per plate even when the API returns the same vehicle twice", () => {
    const duplicate: PlanningVehicle = { ...vehicle, id: "a-bis", plate: " 123-a-1 " };
    const rows = layoutFleetPlanning([vehicle, duplicate], { events: [], blocks: [] }, keys, keys[0]);
    expect(rows).toHaveLength(1);
    expect(rows[0].plate).toBe("123-A-1");
  });

  it("shows an open immobilisation and does not mark a maintenance vehicle available", () => {
    const [row] = layoutFleetPlanning([{ ...vehicle, status: "maintenance" }], { events: [],
      blocks: [{ id: "X", reference: "Dossier", vehicle, ...range("2026-12-31", "2027-01-04"), openEnded: true }],
    }, keys, keys[0]);
    expect(row.segments).toMatchObject([
      { tone: "unavailable", start: 0, end: 1 },
      { tone: "unavailable", start: 2, end: 6, to: undefined },
    ]);
  });
});
