/** Visual position on the reservation road; it never changes the booking status. */
export function reservationRoadProgress(reservation: { status: string; startDate: string; endDate: string }, now: Date): number | null {
  const start = Date.parse(reservation.startDate);
  const end = Date.parse(reservation.endDate);
  if (!Number.isFinite(start) || !Number.isFinite(end) || !Number.isFinite(+now) || end < start) return null;
  if (reservation.status === "completed") return 1;
  if (reservation.status !== "active") return 0;
  if (start === end) return +now < start ? 0 : 1;
  return Math.min(1, Math.max(0, (+now - start) / (end - start)));
}

/** Keep non-active entries in place while ordering active rentals by return time. */
export function sortActiveByReturn<T extends { status: string; endDate: string }>(rows: T[]): T[] {
  const active = rows.filter(r => r.status === "active").sort((a, b) => {
    const aTime = Date.parse(a.endDate);
    const bTime = Date.parse(b.endDate);
    return (Number.isFinite(aTime) ? aTime : Infinity) - (Number.isFinite(bTime) ? bTime : Infinity);
  });
  let index = 0;
  return rows.map(r => r.status === "active" ? active[index++] : r);
}
