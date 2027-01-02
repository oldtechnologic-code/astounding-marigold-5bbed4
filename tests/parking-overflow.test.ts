import { createElement, Fragment, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";

vi.mock("@/components/ui/popover", () => {
  const Container = ({ children }: { children: ReactNode }) => createElement(Fragment, null, children);
  return { Popover: Container, PopoverTrigger: Container, PopoverContent: Container };
});

import { FleetParking } from "@/components/cockpit/pilot/fleet-parking";

it("conserve les fiches accessibles et des proportions exactes au-delà de 16 véhicules", () => {
  const vehicles = Array.from({ length: 17 }, (_, i) => ({
    id: String(i), plate: `${i}-A-1`, status: i < 9 ? "available" : i < 15 ? "rented" : "maintenance",
  }));
  const html = renderToStaticMarkup(createElement(FleetParking, {
    vehicles, lang: "fr", onOpenVehicle: () => {}, onOpenFleet: () => {},
  }));
  expect(html).toContain('aria-label="Disponibles : 9, Loués : 6, Maintenance : 2"');
  expect(html).toContain('data-status="available" style="flex-grow:9"');
  expect(html).toContain('data-status="rented" style="flex-grow:6"');
  expect(html).toContain('data-status="maintenance" style="flex-grow:2"');
  for (const vehicle of vehicles) expect(html).toContain(vehicle.plate);
  expect(html).toContain("Voir toute la flotte");
});
