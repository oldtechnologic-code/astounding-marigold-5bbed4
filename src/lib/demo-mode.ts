/**
 * MODE DÉMONSTRATION EXPLICITE — activé par DEMO_MODE=true, et rien d'autre.
 *
 * Avant, le repli démo était déduit de NODE_ENV (tout environnement
 * non-"production" basculait silencieusement sur les données fictives dès que
 * la base était injoignable). C'était le seul garde-fou : un site public mal
 * configuré (NODE_ENV≠production) écrivait des réservations dans un store
 * mémoire sans que rien ne le signale.
 *
 * Invariants quand DEMO_MODE=true (et uniquement dans ce cas) :
 *   1. AUCUNE écriture en base, même si elle est joignable : réservations,
 *      clients, signatures, notifications et audit vivent dans le store
 *      mémoire `demoStore` (voir src/lib/seed.ts).
 *   2. Les lectures restent réelles si la base répond (flotte,
 *      disponibilité, agence) ; si elle est injoignable, repli sur les seeds.
 *   3. Aucun email ni WhatsApp n'est envoyé — tout est journalisé serveur.
 *   4. La bannière « Données fictives » est visible sur toutes les pages,
 *      les références sont préfixées DEMO-RES-… et le site est noindex
 *      (meta robots + X-Robots-Tag).
 *
 * Interdit en production : next.config.mjs refuse le build et le démarrage
 * si NODE_ENV=production et DEMO_MODE=true.
 */

export function isDemoMode(): boolean {
  // Comparaison stricte : seule la valeur exacte "true" active le mode démo.
  // Toute autre valeur ("1", "yes", "TRUE", absence…) = mode démo DÉSACTIVÉ.
  return process.env.DEMO_MODE === "true";
}
