/**
 * Source unique pour la règle d'action de la flotte.
 *
 * Le statut vient de la base de gestion. Cette fonction ne calcule pas une
 * disponibilité parallèle : elle indique uniquement si l'interface peut
 * afficher l'action de réservation pour le statut reçu.
 */
export function isVehicleBookable(status: string): boolean {
  return status === "available";
}
