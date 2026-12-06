import { ajouterJours, cleJour, instantEnMaroc, jourCivilMaroc } from "@/lib/date-maroc";

export interface PlanningVehicle {
  id: string;
  brand: string;
  model: string;
  plate: string;
  status: string;
  reservations?: { status: string; endDate: string }[];
}

interface CalendarEntry {
  id: string;
  reference: string;
  startDate: string;
  endDate: string;
  vehicle: { plate: string };
}

export interface PlanningCalendar {
  events: (CalendarEntry & { status: string; client: { name: string } })[];
  blocks: (CalendarEntry & { openEnded: boolean })[];
}

export type PlanningTone = "free" | "rented" | "reserved" | "pending" | "overdue" | "unavailable" | "completed";

export interface PlanningSegment {
  id: string;
  start: number;
  end: number;
  tone: PlanningTone;
  lane: number;
  departure?: boolean;
  returnDue?: boolean;
  reference?: string;
  client?: string;
  from?: string;
  to?: string;
}

export function planningWindow(now: Date, offset: number) {
  const first = ajouterJours(jourCivilMaroc(now), offset * 7);
  const days = Array.from({ length: 7 }, (_, index) => ajouterJours(first, index));
  const last = days[6];
  // The existing calendar endpoint uses server-month boundaries; include both
  // the civil and UTC months at the edges to cover midnight in Casablanca.
  const months = [...new Set([cleJour(first), cleJour(last), instantEnMaroc(first).toISOString(),
    new Date(+instantEnMaroc(ajouterJours(last, 1)) - 1).toISOString()].map(key => key.slice(0, 7)))];
  return { keys: days.map(cleJour), months };
}

const localKey = (iso: string) => cleJour(jourCivilMaroc(new Date(iso)));

export function layoutFleetPlanning(vehicles: PlanningVehicle[], calendar: PlanningCalendar, keys: string[], today: string) {
  const first = keys[0];
  const last = keys[keys.length - 1];
  const reservations = new Map(calendar.events.map(event => [event.id, event]));
  const blocks = new Map<string, PlanningCalendar["blocks"][number]>();
  for (const block of calendar.blocks) {
    const saved = blocks.get(block.id);
    if (!saved || block.endDate > saved.endDate) blocks.set(block.id, block);
  }

  function byPlate<T extends CalendarEntry>(items: Iterable<T>) {
    const index = new Map<string, T[]>();
    for (const item of items) {
      const plate = item.vehicle.plate;
      const entries = index.get(plate);
      if (entries) entries.push(item);
      else index.set(plate, [item]);
    }
    return index;
  }
  const eventsByPlate = byPlate(reservations.values());
  const blocksByPlate = byPlate(blocks.values());

  /* Défense en profondeur : une réponse API contenant deux fois le même
     véhicule (jointure, pagination, doublon de base) affichait deux lignes
     identiques dans le planning. Une plaque est unique : on filtre. */
  const seenPlates = new Set<string>();
  const uniqueVehicles = vehicles.filter(vehicle => {
    const plate = vehicle.plate.trim().toUpperCase();
    if (seenPlates.has(plate)) return false;
    seenPlates.add(plate);
    return true;
  });

  return uniqueVehicles.map(vehicle => {
    const segments: PlanningSegment[] = [];
    const add = (segment: Omit<PlanningSegment, "start" | "end" | "lane">, startKey: string, endKey: string) => {
      if (endKey < first || startKey > last || endKey < startKey) return;
      segments.push({ ...segment, start: startKey < first ? 0 : keys.indexOf(startKey),
        end: endKey > last ? keys.length - 1 : keys.indexOf(endKey), lane: 0 });
    };
    let overdue = false;
    for (const event of eventsByPlate.get(vehicle.plate) ?? []) {
      const from = localKey(event.startDate);
      const to = localKey(event.endDate);
      const late = event.status === "active" && to < today;
      const tone = event.status === "active" ? "rented" : event.status === "confirmed" ? "reserved" :
        event.status === "pending" ? "pending" : event.status === "completed" ? "completed" : null;
      if (!tone) continue;
      overdue ||= late;
      add({ id: event.id, tone, from, to, reference: event.reference, client: event.client.name,
        departure: keys.includes(from), returnDue: keys.includes(to) }, from, to);
      if (late) {
        const firstLateDay = cleJour(ajouterJours(jourCivilMaroc(new Date(event.endDate)), 1));
        add({ id: `late-${event.id}`, tone: "overdue", to, reference: event.reference, client: event.client.name }, firstLateDay, today);
      }
    }
    const active = vehicle.reservations?.find(rental => rental.status === "active");
    if (!overdue && active && localKey(active.endDate) < today) {
      overdue = true;
      add({ id: "overdue", tone: "overdue", to: localKey(active.endDate) }, today, today);
    }
    for (const block of blocksByPlate.get(vehicle.plate) ?? []) {
      const from = localKey(block.startDate);
      const end = localKey(block.endDate);
      add({ id: `block-${block.id}`, tone: "unavailable", from, to: block.openEnded ? undefined : end,
        reference: block.reference }, from, end);
    }

    const occupied = keys.map((_, index) => segments.some(segment => segment.start <= index && segment.end >= index));
    const activeEnd = active && localKey(active.endDate);
    const unavailable = vehicle.status !== "available" && vehicle.status !== "rented";
    for (let index = 0; index < keys.length;) {
      const gapTone = (day: number): PlanningTone | undefined => {
        if (occupied[day] || keys[day] < today) return;
        if (unavailable || (overdue && keys[day] > today) || (vehicle.status === "rented" && !active) ||
          (vehicle.status === "rented" && keys[day] === today)) return "unavailable";
        if (vehicle.status === "rented" && activeEnd && keys[day] <= activeEnd) return "unavailable";
        return "free";
      };
      const tone = gapTone(index);
      if (!tone) { index++; continue; }
      const start = index++;
      while (index < keys.length && gapTone(index) === tone) index++;
      segments.push({ id: `gap-${start}`, start, end: index - 1, tone, lane: 0 });
    }

    const ends: number[] = [];
    const ordered = segments.sort((a, b) => a.start - b.start || a.end - b.end);
    let overlap = false;
    for (const segment of ordered) {
      const lane = ends.findIndex(end => end < segment.start);
      segment.lane = lane === -1 ? ends.length : lane;
      ends[segment.lane] = segment.end;
      if (segment.lane > 0) overlap = true;
    }
    return { id: vehicle.id, vehicle: `${vehicle.brand} ${vehicle.model}`, plate: vehicle.plate,
      segments: ordered, lanes: Math.max(ends.length, 1), overlap };
  });
}
