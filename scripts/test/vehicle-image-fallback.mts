/**
 * GARDE-FOU — politique de repli des photos de véhicules.
 *
 * Vérifie que la logique partagée par les trois sections de l'accueil
 * (« Une voiture. Une destination. », « Notre sélection », « Faites tourner
 * la flotte ») ET par la page flotte / la fiche véhicule :
 *   1. retente la source d'origine après UN échec d'optimiseur ;
 *   2. ne réessaie que la MÊME photo, jamais une substitution ;
 *   3. renonce (repli) au second échec.
 *
 * Lancement : node --experimental-strip-types scripts/test/vehicle-image-fallback.mts
 */
import assert from "node:assert/strict";
import { nextVehicleImageAttempt } from "../../src/components/site/use-vehicle-image-fallback.ts";

const OK_URL = "/api/public/vehicles/seed-vehicle-1/image/1762345678901";
const LEGACY_URL = "/api/public/vehicles/abc/image";
const FOREIGN_URL = "https://cdn.example.com/voiture.jpg";
const LOCAL_URL = "/fleet-real/tucson.jpg";

// 1) L'échec de l'optimiseur déclenche l'essai de la source d'origine.
assert.equal(nextVehicleImageAttempt(OK_URL, "optimized"), "original");
assert.equal(nextVehicleImageAttempt(LEGACY_URL, "optimized"), "original");

// 2) Après l'original, on renonce : repli sur la plaque discrète.
assert.equal(nextVehicleImageAttempt(OK_URL, "original"), "failed");
assert.equal(nextVehicleImageAttempt(OK_URL, "failed"), "failed");

// 3) Portée stricte : aucune substitution, aucun domaine tiers.
assert.equal(nextVehicleImageAttempt(FOREIGN_URL, "optimized"), "failed");
assert.equal(nextVehicleImageAttempt(LOCAL_URL, "optimized"), "failed");
assert.equal(nextVehicleImageAttempt("", "optimized"), "failed");

// 4) MONOTONIE — le point qui causait le clignotement : aucune étape ne
//    revient vers `optimized`, donc un `onLoad` ne peut plus relancer la
//    boucle optimized → original → optimized (un aller-retour par requête
//    réseau, en continu, sur les deux carrousels).
assert.equal(nextVehicleImageAttempt(OK_URL, "original"), "failed");
assert.equal(nextVehicleImageAttempt(OK_URL, "failed"), "failed");
{
  // Simulation de l'état du hook sur 6 erreurs : il doit se stabiliser.
  let attempt: "optimized" | "original" | "failed" = "optimized";
  const trail: string[] = [];
  for (let i = 0; i < 6; i++) {
    attempt = nextVehicleImageAttempt(OK_URL, attempt);
    trail.push(attempt);
  }
  assert.deepEqual(trail, [
    "original",
    "failed",
    "failed",
    "failed",
    "failed",
    "failed",
  ]);
}

// 5) Une URL de traversée ne peut pas élargir la portée.
assert.equal(
  nextVehicleImageAttempt("/api/public/vehicles/../../image/x", "optimized"),
  "failed",
);
assert.equal(
  nextVehicleImageAttempt("/api/public/vehicles/1/image/2?x=1", "optimized"),
  "original",
);

console.log("vehicle-image-fallback : 10/10 assertions OK (dont monotonie = anti-clignotement)");
