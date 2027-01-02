import { ajouterJours, cleJour, jourCivilMaroc } from "../date-maroc";
import { daysDiff } from "./dashboard-period";
import type { DashboardSnapshot, RevenueReservation } from "./dashboard-types";

export interface ReservationSegment {
  from: string;
  to: string;
  amount: number;
  reservations: RevenueReservation[];
}

/** Calendar weeks start on Monday and are clipped to the selected period. */
export function reservationRoadSegments(
  period: DashboardSnapshot["period"], reservations: readonly RevenueReservation[],
): ReservationSegment[] {
  const start = new Date(period.from);
  const end = new Date(period.to);
  const first = jourCivilMaroc(start);
  const daily = period.key === "week";
  const span = daily ? 7 : Math.max(1, daysDiff(start, new Date(end.getTime() - 1)) + 1);
  const segments: ReservationSegment[] = [];
  const byDay = new Map<string, ReservationSegment>();
  for (let i = 0; i < span; i++) {
    const day = ajouterJours(first, i);
    const key = cleJour(day);
    const monday = new Date(`${key}T12:00:00Z`).getUTCDay() === 1;
    if (!segments.length || daily || monday) segments.push({ from: key, to: key, amount: 0, reservations: [] });
    const segment = segments[segments.length - 1];
    segment.to = key;
    byDay.set(key, segment);
  }
  for (const reservation of reservations) {
    const segment = byDay.get(reservation.day);
    if (!segment) continue;
    segment.amount += reservation.amount;
    segment.reservations.push(reservation);
  }
  for (const segment of segments) {
    segment.reservations.sort((a, b) => a.day.localeCompare(b.day) || a.reference.localeCompare(b.reference));
  }
  return segments;
}
