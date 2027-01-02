import { describe, expect, it } from "vitest";
import { reservationRoadProgress, sortActiveByReturn } from "@/lib/reservation-road";

const rental = { status: "active", startDate: "2027-01-02T08:00:00Z", endDate: "2027-01-02T12:00:00Z" };

describe("reservation road", () => {
  it("places ongoing rentals proportionally and clamps both ends", () => {
    expect(reservationRoadProgress(rental, new Date("2027-01-02T10:00:00Z"))).toBe(.5);
    expect(reservationRoadProgress(rental, new Date("2027-01-02T07:00:00Z"))).toBe(0);
    expect(reservationRoadProgress(rental, new Date("2027-01-02T13:00:00Z"))).toBe(1);
  });
  it("keeps upcoming cars at the start and completed cars at the end", () => {
    const now = new Date("2027-01-02T10:00:00Z");
    expect(reservationRoadProgress({ ...rental, status: "confirmed" }, now)).toBe(0);
    expect(reservationRoadProgress({ ...rental, status: "completed" }, now)).toBe(1);
  });
  it("handles missing, reversed and zero duration dates without invalid CSS", () => {
    const now = new Date("2027-01-02T10:00:00Z");
    expect(reservationRoadProgress({ ...rental, endDate: "invalid" }, now)).toBeNull();
    expect(reservationRoadProgress({ ...rental, endDate: "2027-01-01" }, now)).toBeNull();
    expect(reservationRoadProgress({ ...rental, endDate: rental.startDate }, now)).toBe(1);
  });
  it("orders active returns while keeping other reservations in their original slots", () => {
    const rows = [
      { id: "later", status: "active", endDate: "2027-01-04" },
      { id: "confirmed", status: "confirmed", endDate: "2027-01-05" },
      { id: "earlier", status: "active", endDate: "2027-01-03" },
      { id: "invalid", status: "active", endDate: "invalid" },
    ];
    expect(sortActiveByReturn(rows).map(r => r.id)).toEqual(["earlier", "confirmed", "later", "invalid"]);
    expect(rows[0].id).toBe("later");
  });
});
