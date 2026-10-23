/**
 * DATES CHOISIES DANS LE FORMULAIRE — pont minimal entre le widget de
 * réservation de l'accueil (`fleet-search.tsx`) et les actions d'autres
 * sections qui veulent pré-remplir un message sans redemander les dates
 * (bouton « Réserver » de la voiture du mois → WhatsApp).
 *
 * POURQUOI PAS LE DOM : les champs date ne sont rendus que sur l'étape
 * « Dates & horaires » du formulaire ; dès que le visiteur change d'étape,
 * ils sont démontés et les valeurs choisies ne sont plus lisibles dans la
 * page. Ce module les garde en mémoire (client uniquement, aucune écriture
 * réseau, aucun stockage persistant) : la valeur transmise est exactement
 * celle qu'utiliserait le formulaire, jamais une date inventée.
 *
 * Même principe que `pickup-intent.ts` : aucune entrée d'historique,
 * aucun rechargement, et rien à lire côté serveur.
 */

export interface ChosenBookingDates {
  /** `YYYY-MM-DD` — prise en charge enregistrée par le formulaire. */
  start: string;
  /** `YYYY-MM-DD` — restitution enregistrée par le formulaire. */
  end: string;
}

/* Une seule paire à la fois : c'est la sélection courante du formulaire.
   Un visiteur n'a qu'un widget de réservation à l'écran. */
let chosen: ChosenBookingDates | null = null;

/** Appelé par le formulaire à chaque changement de dates (et au montage). */
export function rememberBookingDates(start: string, end: string): void {
  chosen = start && end ? { start, end } : null;
}

/** Dernières dates du formulaire, ou `null` si aucune n'est disponible. */
export function readBookingDates(): ChosenBookingDates | null {
  return chosen;
}
