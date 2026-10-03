/**
 * Saisie date / heure au format français — logique pure.
 *
 * Séparée du composant (`components/ui/date-time-field.tsx`) pour rester
 * testable hors navigateur : `node --experimental-strip-types
 * scripts/check-datetime.mjs` exécute exactement ce code.
 *
 * Les navigateurs affichent `<input type="date">` / `type="time">` dans
 * leur propre langue : un visiteur en locale en-US voyait « 09/20/2026 »
 * et « 9:00 AM » sur une interface française. Ces fonctions pilotent donc
 * un champ texte que nous formatons nous-mêmes, tandis que le sélecteur
 * natif reste accessible via une icône.
 */

export const pad2 = (n: number): string => String(n).padStart(2, "0");

/**
 * "20/09/2026" | "20-09-2026" | "20.09.2026" | "20092026" | "2026-09-20"
 * → "2026-09-20", ou `null` si la saisie n'est pas une date réelle
 * (le 31/02 est refusé, l'année bissextile acceptée).
 */
export function parseFrDate(text: string): string | null {
  const raw = text.trim();
  if (!raw) return null;

  let d = 0;
  let m = 0;
  let y = 0;

  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(raw);
  const fr = /^(\d{1,2})[\/\-. ](\d{1,2})[\/\-. ](\d{4})$/.exec(raw);
  const compact = /^(\d{2})(\d{2})(\d{4})$/.exec(raw.replace(/\D/g, ""));

  if (iso) {
    y = Number(iso[1]);
    m = Number(iso[2]);
    d = Number(iso[3]);
  } else if (fr) {
    d = Number(fr[1]);
    m = Number(fr[2]);
    y = Number(fr[3]);
  } else if (compact) {
    d = Number(compact[1]);
    m = Number(compact[2]);
    y = Number(compact[3]);
  } else {
    return null;
  }

  if (!d || !m || !y) return null;
  if (m < 1 || m > 12) return null;
  if (d < 1 || d > new Date(y, m, 0).getDate()) return null;
  return `${y}-${pad2(m)}-${pad2(d)}`;
}

/**
 * Heure locale courante au format "HH:MM" (24 h) — celle du VISITEUR, pas
 * celle du serveur (qui tourne en UTC). Sert à pré-remplir les champs
 * « heure » des formulaires avec l'heure exacte d'ouverture, côté client
 * uniquement (jamais pendant le rendu, sinon erreur d'hydratation).
 * `now` est injectable pour tester à horloge simulée.
 */
export function nowTime24h(now = new Date()): string {
  return `${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
}

/** "2026-09-20" → "20/09/2026" (chaîne vide inchangée). */
export function formatFrDate(iso: string): string {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  if (!y || !m || !d) return iso;
  return `${d}/${m}/${y}`;
}

/**
 * "9:30" | "9h30" | "9.30" | "0930" | "930" → "09:30", ou `null`.
 * Toujours 24 h : aucune sortie n'est en 12 h, jamais de AM/PM.
 */
export function parse24h(text: string): string | null {
  const raw = text.trim();
  if (!raw) return null;

  let h: number;
  let m: number;

  /* Une saisie collée en 12 h (« 9:00 PM ») est CONVERTIE, jamais devinée :
     sinon « 9:00 PM » serait devenu 09:00 au lieu de 21:00. */
  const meridiem = /^(\d{1,2})[:hH.](\d{1,2})\s*(am|pm)$/i.exec(raw);
  if (meridiem) {
    h = Number(meridiem[1]);
    m = Number(meridiem[2]);
    if (h < 1 || h > 12 || m > 59) return null;
    const isPm = meridiem[3].toLowerCase() === "pm";
    if (isPm && h !== 12) h += 12;
    if (!isPm && h === 12) h = 0;
    return `${pad2(h)}:${pad2(m)}`;
  }

  const withSep = /^(\d{1,2})[:hH.](\d{1,2})$/.exec(raw);
  if (withSep) {
    h = Number(withSep[1]);
    m = Number(withSep[2]);
  } else {
    const digits = raw.replace(/\D/g, "");
    if (!/^\d{3,4}$/.test(digits)) return null;
    h = Number(digits.slice(0, digits.length - 2));
    m = Number(digits.slice(-2));
  }
  if (h > 23 || m > 59) return null;
  return `${pad2(h)}:${pad2(m)}`;
}

/** Saisie assistée des dates : "2009" → "20/09", un collage ISO est converti. */
export function autoformatDate(raw: string): string {
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(raw.trim());
  const digits = (iso ? `${iso[3]}${iso[2]}${iso[1]}` : raw.replace(/\D/g, "")).slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

/** Saisie assistée des heures : "930" → "9:30", "0930" → "09:30". */
export function autoformatTime(raw: string): string {
  const trimmed = raw.trim();
  /* Un collage en 12 h est converti sur-le-champ : l'écran repasse
     immédiatement en 24 h au lieu de perdre le AM/PM. */
  if (/(am|pm)$/i.test(trimmed)) return parse24h(trimmed) ?? trimmed;
  const digits = trimmed.replace(/\D/g, "").slice(0, 4);
  if (digits.length <= 1) return digits;
  if (digits.length === 2) return Number(digits) > 23 ? `${digits[0]}:${digits[1]}` : digits;
  const head = digits.slice(0, 2);
  return Number(head) <= 23 ? `${head}:${digits.slice(2)}` : `${digits[0]}:${digits.slice(1)}`;
}
