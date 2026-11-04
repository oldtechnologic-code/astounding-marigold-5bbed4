import { describe, expect, it } from "vitest";
import { mockDataServices } from "@/data/mock/services";

describe("mock data services", () => {
  it("keeps the four confirmed vehicle price facts exact", async () => {
    const vehicles = await mockDataServices.vehicles.list();
    expect(
      vehicles.map(({ make, model, pricePerDayTtcMad }) => [
        make,
        model,
        pricePerDayTtcMad,
      ]),
    ).toEqual([
      ["Peugeot", "208", 300],
      ["Dacia", "Stepway", 400],
      ["BMW", "M5", 900],
      ["Mercedes-Benz", "Classe C", 900],
    ]);
  });

  it("keeps unresolved fleet slots marked and hidden by default", async () => {
    expect(await mockDataServices.vehicles.list()).toHaveLength(4);
    const withPlaceholders = await mockDataServices.vehicles.list({
      filters: { includePlaceholders: true },
    });
    expect(withPlaceholders).toHaveLength(10);
    expect(
      withPlaceholders
        .slice(4)
        .every((vehicle) => vehicle.placeholder && vehicle.__mock),
    ).toBe(true);
  });

  it("does not claim availability when the repository has no calendar data", async () => {
    await expect(
      mockDataServices.availability.check({
        vehicleId: "mock-peugeot-208",
        pickupAt: "2030-04-10T10:00:00+01:00",
        returnAt: "2030-04-11T10:00:00+01:00",
      }),
    ).resolves.toEqual({ status: "unknown", reason: "no-calendar-data" });
  });

  it("marks mock booking responses as non-persisted", async () => {
    const receipt = await mockDataServices.bookings.create({
      vehicleId: "mock-peugeot-208",
      pickupLocationId: "rba-airport",
      returnLocationId: "rba-airport",
      pickupAt: "2030-04-10T10:00:00+01:00",
      returnAt: "2030-04-11T10:00:00+01:00",
      customer: { fullName: "Test", phone: "+212600000000" },
      preferredContact: "whatsapp",
    });
    expect(receipt).toMatchObject({
      status: "request-received",
      persisted: false,
    });
    expect(receipt.reference).toMatch(/^MOCK-/);
  });
});
