/**
 * INTENTION DE LIEU — le fil qui relie le sélecteur de la page d'accueil
 * au formulaire de réservation, SANS paramètre d'URL.
 *
 * POURQUOI UN ÉVÉNEMENT PLUTÔT QU'UN `?pickup=` : les deux blocs vivent
 * sur la même page. Lire un paramètre d'URL obligerait le formulaire à
 * utiliser `useSearchParams()`, donc à être rendu dans un `<Suspense>` —
 * le module de réservation (la première action du site) sortirait du HTML
 * servi et n'apparaîtrait qu'après hydratation. L'événement ne coûte rien,
 * n'ajoute aucune entrée d'historique et ne recharge rien.
 *
 * Le lien du CTA reste une ancre (`#reservation`) : sans JavaScript, il
 * conduit quand même au formulaire. L'événement ne fait que le
 * PRÉ-REMPLIR — c'est un bonus, jamais un prérequis.
 */
export const PICKUP_PRESET_EVENT = "arc:pickup-preset";

export interface PickupPresetDetail {
  /** Index du lieu dans `t.booking.pickupLocations` (-1 = inchangé). */
  index: number;
}

/** Demande au formulaire de réservation de se placer sur un lieu. */
export function requestPickupPreset(index: number): void {
  if (typeof window === "undefined" || index < 0) return;
  window.dispatchEvent(
    new CustomEvent<PickupPresetDetail>(PICKUP_PRESET_EVENT, { detail: { index } }),
  );
}

export function isPickupPresetEvent(event: Event): event is CustomEvent<PickupPresetDetail> {
  return event.type === PICKUP_PRESET_EVENT;
}
