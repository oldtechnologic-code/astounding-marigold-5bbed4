/**
 * Vérification des champs date / heure français.
 *
 *   node --experimental-strip-types scripts/check-datetime.mjs
 *
 * Le script importe le module RÉEL (`src/lib/fr-datetime.ts`), celui que
 * consomme `components/ui/date-time-field.tsx` — pas une copie. Il couvre
 * les deux bugs corrigés :
 *   · les dates s'affichent en jj/mm/aaaa (et non plus 09/20/2026) ;
 *   · les heures restent en 24 h (et non plus 9:00 AM).
 * Et le pré-remplissage des formulaires (`src/lib/morocco-time.ts`) :
 *   · `defaultPickupSlot()` : maintenant + 60 min, secondes à zéro,
 *     arrondies aux 5 minutes supérieures, en heure du Maroc (= UTC) —
 *     les instants de test sont construits avec Date.UTC : le résultat est
 *     identique quel que soit le fuseau de la machine qui exécute le script ;
 *   · `moroccoDateTimeToMs()` / `isPickupInPast()` : la validation
 *     « dans le passé » compare un instant Date.UTC à « maintenant ».
 */
import {
  autoformatDate,
  autoformatTime,
  formatFrDate,
  parse24h,
  parseFrDate,
} from "../src/lib/fr-datetime.ts";
import {
  MOROCCO_UTC_OFFSET_MINUTES,
  addCalendarDays,
  calendarDaysBetween,
  defaultPickupSlot,
  isPickupInPast,
  isoToMoroccoDateTime,
  moroccoDate,
  moroccoDateTimeToISO,
  moroccoDateTimeToMs,
  moroccoTime,
} from "../src/lib/morocco-time.ts";

let failures = 0;

function eq(actual, expected, label) {
  const ok = actual === expected;
  if (!ok) failures += 1;
  console.log(
    `${ok ? "OK  " : "FAIL"}  ${label.padEnd(46)} → ${JSON.stringify(actual)}` +
      (ok ? "" : `   (attendu ${JSON.stringify(expected)})`),
  );
}

console.log("— Affichage des dates : jj/mm/aaaa —");
eq(formatFrDate("2026-09-20"), "20/09/2026", "20 septembre 2026");
eq(formatFrDate("2026-01-05"), "05/01/2026", "zéros non perdus");
eq(formatFrDate(""), "", "valeur vide");

console.log("\n— Saisie acceptée (français, collage ISO, compact) —");
eq(parseFrDate("20/09/2026"), "2026-09-20", "20/09/2026");
eq(parseFrDate("5/1/2026"), "2026-01-05", "5/1/2026 (sans zéros)");
eq(parseFrDate("20-09-2026"), "2026-09-20", "20-09-2026");
eq(parseFrDate("20.09.2026"), "2026-09-20", "20.09.2026");
eq(parseFrDate("20092026"), "2026-09-20", "20092026 (compact)");
eq(parseFrDate("2026-09-20"), "2026-09-20", "collage au format ISO");

console.log("\n— Saisie refusée (dates impossibles) —");
eq(parseFrDate("31/02/2026"), null, "31 février");
eq(parseFrDate("29/02/2025"), null, "29 février d'une année non bissextile");
eq(parseFrDate("29/02/2024"), "2024-02-29", "29 février d'une année bissextile");
eq(parseFrDate("20/13/2026"), null, "mois 13");
eq(parseFrDate("20/09"), null, "année manquante");
eq(parseFrDate("abc"), null, "texte libre");

console.log("\n— Saisie assistée des dates —");
eq(autoformatDate("2009"), "20/09", "2009 → 20/09");
eq(autoformatDate("20/09/2026"), "20/09/2026", "déjà formatée");
eq(autoformatDate("2026-09-20"), "20/09/2026", "collage ISO converti");

console.log("\n— Heures : toujours 24 h —");
eq(parse24h("09:00"), "09:00", "09:00");
eq(parse24h("9:00"), "09:00", "9:00 complété");
eq(parse24h("930"), "09:30", "930 → 09:30");
eq(parse24h("0930"), "09:30", "0930 → 09:30");
eq(parse24h("9h30"), "09:30", "9h30 → 09:30");
eq(parse24h("13:30"), "13:30", "13:30 (après-midi)");
eq(parse24h("23:45"), "23:45", "23:45");
eq(parse24h("00:15"), "00:15", "00:15 (minuit passé)");
eq(parse24h("24:00"), null, "24:00 refusé");
eq(parse24h("12:75"), null, "minutes invalides");
eq(parse24h("9:00 AM"), "09:00", "collage 12 h : 9:00 AM converti");
eq(parse24h("9:00 PM"), "21:00", "collage 12 h : 9:00 PM converti");
eq(parse24h("12:30 AM"), "00:30", "collage 12 h : 12:30 AM converti");
eq(parse24h("12:30 PM"), "12:30", "collage 12 h : 12:30 PM converti");
for (const out of ["09:00", "9:00", "930", "13:30", "9h30", "9:00 PM"].map(parse24h)) {
  eq(/am|pm/i.test(String(out)), false, `sortie sans AM/PM : ${out}`);
}

console.log("\n— Saisie assistée des heures —");
eq(autoformatTime("930"), "9:30", "930 → 9:30");
eq(autoformatTime("0930"), "09:30", "0930 → 09:30");
eq(autoformatTime("133"), "13:3", "133 → 13:3");
eq(autoformatTime("9:00 PM"), "21:00", "collage « 9:00 PM » repasse en 24 h");

console.log("\n— Heure du Maroc (= UTC + MOROCCO_UTC_OFFSET_MINUTES) : pré-remplissage —");
/* Les instants sont construits avec Date.UTC : le résultat ne dépend ni du
   fuseau de la machine qui exécute le script (UTC, Paris, Papeete…) ni de
   sa base de fuseaux. Avec l'offset légal actuel (0), heure du Maroc = UTC. */
const at = (y, mo, d, h, mi, s = 0) => Date.UTC(y, mo - 1, d, h, mi, s) - MOROCCO_UTC_OFFSET_MINUTES * 60_000;
const slot = (...args) => {
  const r = defaultPickupSlot(at(...args));
  return `${r.date} ${r.time}`;
};
eq(MOROCCO_UTC_OFFSET_MINUTES, 0, "décret n° 2.26.530 : UTC+0 toute l'année");
eq(moroccoTime(at(2026, 10, 3, 14, 37)), "14:37", "horloge simulée à 14:37");
eq(moroccoTime(at(2026, 10, 3, 9, 5)), "09:05", "09:05 (zéros de tête gardés)");
eq(moroccoDate(at(2026, 10, 3, 23, 59)), "2026-10-03", "date du jour (AAAA-MM-JJ)");
eq(slot(2026, 10, 3, 13, 29), "2026-10-03 14:30", "13:29 → 14:30 (+60 min, 5 min sup.)");
eq(slot(2026, 10, 3, 13, 29, 59), "2026-10-03 14:30", "13:29:59 → 14:30 (secondes à zéro)");
eq(slot(2026, 10, 3, 13, 25), "2026-10-03 14:25", "13:25 pile → 14:25 (déjà un multiple)");
eq(slot(2026, 10, 3, 13, 25, 30), "2026-10-03 14:25", "13:25:30 → 14:25 (secondes ignorées)");
eq(slot(2026, 10, 3, 13, 0), "2026-10-03 14:00", "13:00 → 14:00");
eq(slot(2026, 10, 3, 13, 56), "2026-10-03 15:00", "13:56 → 15:00 (passage d'heure)");
eq(slot(2026, 10, 3, 23, 7), "2026-10-04 00:10", "23:07 → 00:10 le LENDEMAIN (même instant)");
eq(slot(2026, 12, 31, 23, 31), "2027-01-01 00:35", "31/12 23:31 → 01/01 00:35 (année suivante)");
eq(slot(2026, 10, 3, 0, 1), "2026-10-03 01:05", "00:01 → 01:05 (zéros devant)");
for (const r of [defaultPickupSlot(), defaultPickupSlot(at(2026, 10, 3, 8, 11, 7))]) {
  eq(/^\d{2}:[0-5][05]$/.test(r.time), true, `heure sur une graduation de 5 min : ${r.time}`);
  eq(r.ms % 60_000, 0, "secondes et millisecondes à zéro");
}
eq(defaultPickupSlot(at(2026, 10, 3, 13, 29)).ms - at(2026, 10, 3, 13, 29), 61 * 60_000, "13:29 → 14:30 = 61 min d'avance");

console.log("\n— Validation « dans le passé » : instant Date.UTC comparé à maintenant —");
eq(moroccoDateTimeToMs("2026-10-03", "14:30"), at(2026, 10, 3, 14, 30), "AAAA-MM-JJ + HH:MM → instant (Date.UTC)");
eq(moroccoDateTimeToISO("2026-10-03", "14:30"), new Date(at(2026, 10, 3, 14, 30)).toISOString(), "→ ISO pour l'API et les liens");
eq(Number.isNaN(moroccoDateTimeToMs("2026-02-31", "09:00")), true, "31 février refusé (pas de normalisation)");
eq(Number.isNaN(moroccoDateTimeToMs("2026-10-03", "25:00")), true, "25:00 refusé");
eq(Number.isNaN(moroccoDateTimeToMs("", "09:00")), true, "date vide → NaN");
eq(isPickupInPast("2026-10-03", "14:29", at(2026, 10, 3, 14, 30)), true, "14:29 à 14:30 → passé");
eq(isPickupInPast("2026-10-03", "14:30", at(2026, 10, 3, 14, 30)), false, "14:30 à 14:30 → pas passé");
eq(isPickupInPast("2026-10-03", "14:31", at(2026, 10, 3, 14, 30)), false, "14:31 à 14:30 → à venir");
eq(isPickupInPast("2026-10-04", "00:05", at(2026, 10, 3, 23, 50)), false, "lendemain 00:05 à 23:50 → à venir");
eq(isPickupInPast("2026-10-03", "", at(2026, 10, 3, 14, 30)), false, "heure vide → pas d'erreur « passé » (autre erreur)");
const seeded = defaultPickupSlot(at(2026, 10, 3, 13, 29));
eq(isPickupInPast(seeded.date, seeded.time, at(2026, 10, 3, 13, 29) + 3 * 60_000), false, "valeur par défaut toujours valide 3 min plus tard");
eq(isPickupInPast(seeded.date, seeded.time, at(2026, 10, 3, 13, 29) + 59 * 60_000), false, "… et 59 min plus tard");

console.log("\n— Aller-retour héros → page de réservation (preset ISO) —");
const iso = moroccoDateTimeToISO("2026-10-03", "19:10");
eq(JSON.stringify(isoToMoroccoDateTime(iso)), JSON.stringify({ date: "2026-10-03", time: "19:10" }), "ISO → même date et même heure");
eq(isoToMoroccoDateTime("n'importe quoi"), null, "preset illisible → null");

console.log("\n— Arithmétique calendaire (indépendante du fuseau) —");
eq(addCalendarDays("2026-10-03", 2), "2026-10-05", "+2 jours");
eq(addCalendarDays("2026-10-31", 1), "2026-11-01", "passage de mois");
eq(addCalendarDays("2026-12-31", 1), "2027-01-01", "passage d'année");
eq(addCalendarDays("2026-10-03", -1), "2026-10-02", "-1 jour");
eq(calendarDaysBetween("2026-10-03", "2026-10-05"), 2, "3 → 5 octobre = 2 jours");
eq(calendarDaysBetween("2026-10-03", "2026-10-04"), 1, "minuit franchi = 1 jour");
eq(calendarDaysBetween("2026-10-03", "2026-10-03"), 0, "même jour = 0");

console.log(`\n${failures === 0 ? "Tout est conforme." : `${failures} échec(s).`}`);
process.exit(failures === 0 ? 0 : 1);
