// ============================================================
// RÉDUCTION « PREMIÈRE RÉSERVATION » — -10 %
//
// RÈGLE COMMERCIALE (une seule source de vérité, pour tout le site) :
//   · AUCUN code promo : la réduction s'applique AUTOMATIQUEMENT ;
//   · conditions cumulées :
//       1. c'est la PREMIÈRE réservation du client — identifié par son
//          NUMÉRO DE TÉLÉPHONE ou son E-MAIL (détection côté serveur,
//          voir `clientHasPriorReservation` dans lib/repo.ts) ;
//       2. la durée de location atteint FIRST_BOOKING_MIN_DAYS (3 jours).
//
// Ce module est PUR (aucun accès base) : il est importable à la fois
// par le serveur (repo, routes API) et par les composants clients
// (formulaire de réservation, page de confirmation).
//
// AFFICHAGE CÔTÉ CLIENT — l'éligibilité « première réservation » ne peut
// pas être vérifiée sans révéler l'historique d'un tiers : les étapes du
// tunnel l'AFFICHENT de façon optimiste dès que la condition de durée
// tient ; c'est le serveur qui tranche à l'enregistrement — un client
// déjà connu est facturé au tarif normal et aucun « -10 % » n'apparaît
// alors nulle part (ni bouton, ni récapitulatif, ni confirmation).
// ============================================================

/** Durée minimale de location (jours) pour bénéficier de l'offre. */
export const FIRST_BOOKING_MIN_DAYS = 3;

/** Taux de la réduction première réservation (10 % du total HT). */
export const FIRST_BOOKING_DISCOUNT_RATE = 0.1;

/** Clé du marqueur porté dans le JSON `options` de la réservation. */
export const FIRST_BOOKING_FLAG_KEY = "firstBookingDiscount";

/**
 * Applique la réduction « première réservation » à un calcul tarifaire.
 *
 * Le pourcentage porte sur le TOTAL HT (location + options), la TVA de
 * 20 % est recalculée sur le HT réduit — même ordre de calcul et mêmes
 * arrondis que `computePricing` (montants entiers, MAD sans centimes).
 * Les autres champs (durée, prix journalier, sous-total véhicule,
 * caution) restent INTACTS : seule la réduction change le total.
 */
export function applyFirstBookingDiscount<
  T extends { totalHT: number; tvaRate: number; tvaAmount: number; totalTTC: number },
>(
  pricing: T,
): T & {
  /** La réduction est bien portée par ce calcul. */
  firstBookingDiscount: true;
  /** Montant HT de la réduction (à afficher comme ligne de remise). */
  firstBookingDiscountHT: number;
  /** Total TTC qui aurait été facturé sans réduction (prix barré). */
  totalTTCBeforeDiscount: number;
} {
  const firstBookingDiscountHT = Math.round(pricing.totalHT * FIRST_BOOKING_DISCOUNT_RATE);
  const totalHT = pricing.totalHT - firstBookingDiscountHT;
  const tvaAmount = Math.round(totalHT * (pricing.tvaRate ?? 0.2));
  const totalTTC = totalHT + tvaAmount;
  return {
    ...pricing,
    totalHT,
    tvaAmount,
    totalTTC,
    firstBookingDiscount: true,
    firstBookingDiscountHT,
    totalTTCBeforeDiscount: pricing.totalTTC,
  };
}

/**
 * Condition de durée : la réservation ouvre-t-elle droit à l'offre ?
 * (La condition « première réservation » est vérifiée côté serveur.)
 */
export function meetsFirstBookingDuration(days: number | null | undefined): boolean {
  return (days ?? 0) >= FIRST_BOOKING_MIN_DAYS;
}

/**
 * Relit le marqueur de réduction dans le JSON `options` d'une réservation
 * enregistrée — c'est le récapitulatif de confirmation qui l'utilise pour
 * afficher (ou non) la ligne « Réduction première réservation : -10 % »,
 * le montant HT de la remise et le prix d'origine barré.
 */
export function readFirstBookingDiscount(
  optionsRaw: string | null | undefined,
): { ht: number; totalTTCBeforeDiscount: number | null } | null {
  if (!optionsRaw) return null;
  try {
    const parsed = JSON.parse(optionsRaw);
    if (parsed?.[FIRST_BOOKING_FLAG_KEY] !== true) return null;
    return {
      ht:
        typeof parsed.firstBookingDiscountHT === "number"
          ? parsed.firstBookingDiscountHT
          : 0,
      totalTTCBeforeDiscount:
        typeof parsed.totalTTCBeforeDiscount === "number"
          ? parsed.totalTTCBeforeDiscount
          : null,
    };
  } catch {
    return null;
  }
}
