/**
 * Normalisation utilisée pour comparer les prénom et nom saisis.
 *
 * Les identifiants restent comparés tels quels ; cette règle ne concerne que
 * l'identité affichée du client lorsque le téléphone est partagé.
 */
export function normalizeName(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");
}

export function sameNormalizedName(left: string, right: string): boolean {
  return normalizeName(left) === normalizeName(right);
}
