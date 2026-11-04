import type { Location } from "@/domain/types";

export const mockLocations: readonly Location[] = [
  {
    id: "rba-airport",
    label: "Aéroport Rabat-Salé",
    kind: "airport",
    city: "Rabat",
    airportCode: "RBA",
  },
  {
    id: "cmn-airport",
    label: "Aéroport Mohammed V · Casablanca",
    kind: "airport",
    city: "Casablanca",
    airportCode: "CMN",
    onRequest: true,
  },
  {
    id: "rabat-station",
    label: "Gare · Rabat",
    kind: "station",
    city: "Rabat",
  },
  {
    id: "rabat-hotel-home",
    label: "Hôtel ou domicile · Rabat",
    kind: "hotel",
    city: "Rabat",
  },
  {
    id: "sale-hotel-home",
    label: "Hôtel ou domicile · Salé",
    kind: "hotel",
    city: "Sale",
  },
];
