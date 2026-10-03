import { OFFICIAL_BRAND_NAME } from "@/lib/brand";
import { isRepositoryUnavailableError } from "@/lib/repo";
import type { Agency } from "@/lib/types";

export function isNextProductionBuild(): boolean {
  return process.env.NEXT_PHASE === "phase-production-build";
}

export const publicAgencyFallback: Agency = {
  id: "env-fallback",
  name: OFFICIAL_BRAND_NAME,
  address: process.env.NEXT_PUBLIC_ADDRESS || "",
  city: process.env.NEXT_PUBLIC_LOCATION || "Maroc",
  phone: process.env.NEXT_PUBLIC_CONTACT_PHONE || process.env.NEXT_PUBLIC_WHATSAPP || "+212 661 412759",
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL || "contact@ahmed-red-cars.ma",
  ice: "",
  ifNumber: "",
  patente: "",
  rc: "",
  logoUrl: null,
  tvaRate: 0.2,
};

/**
 * Static fallback is allowed only while `next build` is prerendering pages in a
 * sandbox / CI without DB access. At production runtime (including ISR
 * regeneration), rethrow so Next keeps the last valid cached page instead of
 * writing an empty fallback response.
 *
 * INVARIANT (étape 3 — hygiène de build) : `value` ne doit JAMAIS être une
 * donnée de démonstration issue de src/lib/seed.ts (vehiclesSeed, agencySeed,
 * categoriesSeed…). Cet utilitaire n'est appelé qu'avec un tableau vide `[]`
 * ou un placeholder neutre dérivé des variables d'environnement
 * (`publicAgencyFallback`) — jamais une fausse fiche. Le repli seed du mode
 * démonstration (DEMO_MODE=true) est géré séparément, et plus tôt, dans
 * src/lib/repo.ts (`demoFallbackAllowed()` / `shouldUseDemoFallback()`) : il
 * ne transite jamais par ce fichier. Le générateur de slugs statiques de la
 * fiche véhicule (src/app/vehicules/[slug]/page.tsx) n'utilise d'ailleurs
 * plus cet utilitaire du tout : une base injoignable y renvoie directement
 * un tableau vide, jamais vehiclesSeed.
 */
export function fallbackOnRepositoryUnavailable<T>(value: T, context: string) {
  return (e: unknown): T => {
    if (!isRepositoryUnavailableError(e)) throw e;
    if (!isNextProductionBuild()) throw e;
    console.error(`[${context}] base indisponible pendant next build — fallback statique`, e);
    return value;
  };
}
