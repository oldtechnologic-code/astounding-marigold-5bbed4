/**
 * HEURE DU MAROC — logique pure, partagée par le widget de réservation du
 * héros, le formulaire de réservation et l'API de recherche.
 *
 * Depuis le 20/09/2026 (décret n° 2.26.530), le Maroc est à UTC+0 toute
 * l'année : l'heure du Maroc EST l'heure UTC. Ce module ne lit donc JAMAIS
 * l'horloge locale de l'appareil (`getHours`, `new Date(an, mois, jour, h,
 * min)`, `Africa/Casablanca`…) : un touriste dont le téléphone est resté à
 * l'heure française, ou un téléphone marocain dont la base de fuseaux
 * ignore encore le décret, obtiendrait sinon une heure décalée. Seuls
 * `Date.now()` (instant universel) et les accesseurs / constructeurs UTC
 * sont utilisés — le résultat est identique quel que soit le fuseau de
 * l'appareil ou du serveur.
 *
 * Si le décalage du Royaume devait changer un jour, MOROCCO_UTC_OFFSET_MINUTES
 * est le SEUL endroit à modifier : toutes les fonctions ci-dessous l'appliquent.
 *
 * Testable hors navigateur : `node --experimental-strip-types scripts/check-datetime.mjs`.
 */

/** Décalage de l'heure légale marocaine par rapport à UTC, en minutes (0 = UTC). */
export const MOROCCO_UTC_OFFSET_MINUTES = 0;

/** Prise en charge proposée par défaut : maintenant + 60 minutes… */
export const PICKUP_LEAD_MINUTES = 60;
/** …arrondies aux 5 minutes supérieures (13:29 → 14:30), secondes à zéro. */
export const PICKUP_STEP_MINUTES = 5;

const MINUTE_MS = 60_000;
const DAY_MS = 86_400_000;
const OFFSET_MS = MOROCCO_UTC_OFFSET_MINUTES * MINUTE_MS;

const pad2 = (n: number): string => String(n).padStart(2, "0");

/** Composantes UTC d'un Date → `AAAA-MM-JJ`. */
const utcDateString = (d: Date): string =>
  `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;

/**
 * Instant (ms epoch) → « horloge murale » marocaine : un Date décalé de
 * l'offset, dont on ne lit QUE les accesseurs UTC. Avec un offset nul,
 * c'est exactement l'heure UTC.
 */
function wallClock(ms: number): Date {
  return new Date(ms + OFFSET_MS);
}

/** Date marocaine d'un instant, au format `AAAA-MM-JJ` (celui des champs). */
export function moroccoDate(ms: number = Date.now()): string {
  return utcDateString(wallClock(ms));
}

/** Heure marocaine d'un instant, au format `HH:MM` (24 h, zéros devant). */
export function moroccoTime(ms: number = Date.now()): string {
  const d = wallClock(ms);
  return `${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}`;
}

/**
 * Date + heure marocaines (`AAAA-MM-JJ`, `HH:MM`) → instant (ms epoch), via
 * `Date.UTC(an, mois-1, jour, h, min)` corrigé de l'offset — jamais
 * `new Date(an, mois, jour, h, min)`, qui dépend du fuseau de l'appareil.
 * `NaN` si la saisie n'est pas une date/heure réelle (31/02, 25:00…).
 */
export function moroccoDateTimeToMs(date: string, time: string): number {
  const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  const t = /^(\d{2}):(\d{2})$/.exec(time);
  if (!d || !t) return NaN;
  const ms = Date.UTC(Number(d[1]), Number(d[2]) - 1, Number(d[3]), Number(t[1]), Number(t[2])) - OFFSET_MS;
  // Refuse la normalisation de JavaScript (2026-02-31 → 3 mars, 24:30 → 00:30 du lendemain).
  if (!Number.isFinite(ms) || moroccoDate(ms) !== date || moroccoTime(ms) !== time) return NaN;
  return ms;
}

/** Date + heure marocaines → chaîne ISO (payloads d'API, liens de réservation). */
export function moroccoDateTimeToISO(date: string, time: string): string {
  const ms = moroccoDateTimeToMs(date, time);
  return Number.isFinite(ms) ? new Date(ms).toISOString() : "";
}

/** Chaîne ISO (preset `?start=…`) → date + heure marocaines, ou `null`. */
export function isoToMoroccoDateTime(iso: string): { date: string; time: string } | null {
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return null;
  return { date: moroccoDate(ms), time: moroccoTime(ms) };
}

/**
 * PRISE EN CHARGE PAR DÉFAUT — maintenant + 60 min, secondes à zéro,
 * arrondie aux 5 minutes supérieures (13:29 → 14:30, 13:25 → 14:25).
 * Date et heure viennent du MÊME instant : si l'heure ajoutée passe
 * minuit, la date passe au lendemain. À n'appeler que côté client (au
 * montage / dans un effet), jamais pendant le rendu serveur ni au build.
 * `nowMs` est injectable pour tester à horloge simulée.
 */
export function defaultPickupSlot(nowMs: number = Date.now()): { date: string; time: string; ms: number } {
  const stepMs = PICKUP_STEP_MINUTES * MINUTE_MS;
  const lead = nowMs + PICKUP_LEAD_MINUTES * MINUTE_MS;
  // Secondes (et millisecondes) à zéro, puis minutes au multiple de 5 supérieur.
  // L'arithmétique se fait sur l'instant : l'offset étant un multiple de 5 min,
  // l'arrondi tombe sur les mêmes graduations en heure marocaine qu'en UTC.
  const wholeMinute = Math.floor(lead / MINUTE_MS) * MINUTE_MS;
  const ms = Math.ceil(wholeMinute / stepMs) * stepMs;
  return { ms, date: moroccoDate(ms), time: moroccoTime(ms) };
}

/** Vrai si la prise en charge choisie (heure marocaine) est déjà passée. */
export function isPickupInPast(date: string, time: string, nowMs: number = Date.now()): boolean {
  const ms = moroccoDateTimeToMs(date, time);
  return Number.isFinite(ms) && ms < nowMs;
}

/** Arithmétique calendaire sur `AAAA-MM-JJ`, indépendante du fuseau : +n jours. */
export function addCalendarDays(date: string, n: number): string {
  const [y, m, d] = date.split("-").map(Number);
  return utcDateString(new Date(Date.UTC(y, m - 1, d + n)));
}

/** Nombre de jours calendaires de `from` à `to` (négatif si `to` précède `from`). */
export function calendarDaysBetween(from: string, to: string): number {
  const [fy, fm, fd] = from.split("-").map(Number);
  const [ty, tm, td] = to.split("-").map(Number);
  return Math.round((Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) / DAY_MS);
}
