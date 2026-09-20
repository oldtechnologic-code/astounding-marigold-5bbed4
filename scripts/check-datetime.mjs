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
 */
import {
  autoformatDate,
  autoformatTime,
  formatFrDate,
  parse24h,
  parseFrDate,
} from "../src/lib/fr-datetime.ts";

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

console.log(`\n${failures === 0 ? "Tout est conforme." : `${failures} échec(s).`}`);
process.exit(failures === 0 ? 0 : 1);
