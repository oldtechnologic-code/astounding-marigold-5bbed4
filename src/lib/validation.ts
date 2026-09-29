export const RENTAL_PAST_TOLERANCE_MS = 4 * 60 * 60 * 1000;
export const MAX_RENTAL_DAYS = 90;
export const MAX_RENTAL_AHEAD_DAYS = 365;
export const PHONE_REGEX = /^\+?[0-9][0-9 ()+.-]{4,19}$/;

export interface RentalPeriod {
  start: Date;
  end: Date;
  days: number;
}

export interface RentalPeriodError {
  error: string;
}

function validDate(d: Date): boolean {
  return Number.isFinite(d.getTime());
}

export function rentalDays(start: Date, end: Date): number {
  return Math.ceil((end.getTime() - start.getTime()) / 86_400_000);
}

export function validateRentalPeriod(start: Date, end: Date, now = new Date()): RentalPeriod | RentalPeriodError {
  if (!validDate(start) || !validDate(end)) {
    return { error: "Dates invalides" };
  }
  if (start.getTime() < now.getTime() - RENTAL_PAST_TOLERANCE_MS) {
    return { error: "La date de départ ne peut pas être dans le passé." };
  }
  if (end.getTime() <= start.getTime()) {
    return { error: "La date de retour doit être après le départ." };
  }
  const days = rentalDays(start, end);
  if (!Number.isFinite(days) || days < 1) {
    return { error: "Dates invalides" };
  }
  if (days > MAX_RENTAL_DAYS) {
    return { error: `Durée maximale en ligne : ${MAX_RENTAL_DAYS} jours. Contactez-nous pour une longue durée.` };
  }
  const maxAhead = now.getTime() + MAX_RENTAL_AHEAD_DAYS * 86_400_000;
  if (start.getTime() > maxAhead || end.getTime() > maxAhead) {
    return { error: "La réservation ne peut pas être faite plus d'un an à l'avance." };
  }
  return { start, end, days };
}

export function parseIsoDateTime(value: string): Date | null {
  if (!value || value.length > 64) return null;
  const d = new Date(value);
  return validDate(d) ? d : null;
}

export function parseDateOnly(value: string, hourUtc = 10): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [y, m, d] = value.split("-").map(Number);
  const parsed = new Date(Date.UTC(y, m - 1, d, hourUtc));
  if (!validDate(parsed)) return null;
  // Reject JavaScript's date normalisation (e.g. 2026-02-31 -> March 3).
  if (
    parsed.getUTCFullYear() !== y ||
    parsed.getUTCMonth() !== m - 1 ||
    parsed.getUTCDate() !== d
  ) {
    return null;
  }
  return parsed;
}
