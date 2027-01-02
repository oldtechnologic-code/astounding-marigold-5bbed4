import { cleJour, jourCivilMaroc } from "../date-maroc";
import type { DashboardSnapshot, MovementRow } from "./dashboard-types";
import { civilHour } from "./day-horizon";

export function mobileSunPosition(hour: number) {
  const t = Math.max(0, Math.min(24, hour)) / 24;
  return { x: 8 + 310 * t, y: 84 - 268 * t * (1 - t) };
}

export function mobileHorizonStops(snapshot: Pick<DashboardSnapshot, "now" | "movements">) {
  const today = cleJour(jourCivilMaroc(new Date(snapshot.now)));
  const points = [...snapshot.movements.departures, ...snapshot.movements.returns].flatMap(row => {
    const date = new Date(row.at);
    const hour = civilHour(row.at);
    return Number.isFinite(date.getTime()) && hour !== null && cleJour(jourCivilMaroc(date)) === today
      ? [{ row, hour }] : [];
  }).sort((a, b) => a.hour - b.hour);
  const groups: Array<{ hour: number; rows: MovementRow[] }> = [];
  for (const { row, hour } of points) {
    const last = groups.at(-1);
    if (last && hour - last.hour < 4.5) last.rows.push(row);
    else groups.push({ hour, rows: [row] });
  }
  return groups;
}
