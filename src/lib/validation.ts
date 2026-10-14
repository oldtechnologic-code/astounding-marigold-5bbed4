export const RENTAL_PAST_TOLERANCE_MS = 4 * 60 * 60 * 1000;
export const MAX_RENTAL_DAYS = 90;
export const MAX_RENTAL_AHEAD_DAYS = 365;
export const PHONE_REGEX = /^\+?[0-9][0-9 ()+.-]{4,19}$/;
/** Message « dans le passé » — le même côté serveur et dans le widget du héros. */
export const RENTAL_PAST_ERROR = "La date de départ ne peut pas être dans le passé.";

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

/**
 * `pickupAt` — instant RÉEL de prise en charge, s'il est connu, pour le
 * contrôle « dans le passé » ; par défaut `start`. La recherche d'accueil
 * tarife une période calendaire (bornes à PICKUP_HOUR) mais connaît l'heure
 * choisie : sans ce paramètre, toute recherche du jour était refusée dès
 * 14 h UTC (10 h + tolérance), quelle que soit l'heure demandée.
 */
export function validateRentalPeriod(
  start: Date,
  end: Date,
  now = new Date(),
  pickupAt: Date = start
): RentalPeriod | RentalPeriodError {
  if (!validDate(start) || !validDate(end) || !validDate(pickupAt)) {
    return { error: "Dates invalides" };
  }
  if (pickupAt.getTime() < now.getTime() - RENTAL_PAST_TOLERANCE_MS) {
    return { error: RENTAL_PAST_ERROR };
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
