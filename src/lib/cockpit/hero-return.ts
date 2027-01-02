import type { DashboardSnapshot, MovementRow } from "./dashboard-types";

/** Use the same civil-day overdue threshold as the operational dashboard. */
export function heroReturn(snapshot: Pick<DashboardSnapshot, "now" | "movements" | "nextReturn" | "warnings">): MovementRow | undefined {
  const now = Date.parse(snapshot.now);
  if (!Number.isFinite(now)) return undefined;
  const valid = snapshot.movements.returns.filter(row => row.kind === "return" && Number.isFinite(Date.parse(row.at)));
  const overdue = valid.filter(row => row.offsetDays < 0).sort((a, b) => Date.parse(a.at) - Date.parse(b.at))[0];
  if (overdue) return overdue;
  // If either list could be incomplete, do not claim a return is the next one.
  if (snapshot.warnings?.some(key => key === "movements.returns" || key === "movements.overdueReturns")) return undefined;
  const today = valid.filter(row => row.offsetDays === 0);
  const futureToday = today.filter(row => Date.parse(row.at) >= now).sort((a, b) => Date.parse(a.at) - Date.parse(b.at))[0];
  if (futureToday) return futureToday;
  const earlierToday = today.sort((a, b) => Date.parse(a.at) - Date.parse(b.at))[0];
  if (earlierToday) return earlierToday;
  const next = snapshot.nextReturn;
  return next?.kind === "return" && next.offsetDays > 0 && Number.isFinite(Date.parse(next.at)) ? next : undefined;
}

/** The horizon card shows future returns only; overdue returns stay in the alerts. */
export function upcomingHeroReturn(snapshot: Parameters<typeof heroReturn>[0]): MovementRow | undefined {
  const now = Date.parse(snapshot.now);
  if (snapshot.warnings?.includes("movements.returns")) return undefined;
  return [...snapshot.movements.returns, snapshot.nextReturn]
    .filter((row): row is MovementRow => row?.kind === "return" && Date.parse(row.at) >= now)
    .sort((a, b) => Date.parse(a.at) - Date.parse(b.at))[0];
}
