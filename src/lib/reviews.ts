/* ============================================================
   AVIS CLIENTS — GOOGLE & TRUSTPILOT
   ------------------------------------------------------------
   SEUL endroit où renseigner les notes, les volumes d'avis et les
   URL des profils. Rien n'est inventé :

     · une entrée `null` → son badge n'est PAS rendu ;
     · les deux à `null` → la rangée entière disparaît du héros ;
     · une note hors de 0–5, un volume négatif ou une URL qui n'est
       pas en https → l'entrée est ignorée (aucun badge cassé).

   Pour activer un badge, remplacer `null` par un objet, par exemple :

     google: {
       rating: 4.9,
       count: 128,
       url: "https://www.google.com/maps/place/…",
     },

   Aucune requête réseau, aucun widget tiers : ces valeurs sont
   affichées telles quelles, elles ne sont jamais rechargées seules.
   ============================================================ */

export type ReviewProfile = {
  /** Note publiée sur 5 (décimales acceptées : 4.9, 4.7…). */
  rating: number;
  /** Nombre d'avis publiés, ou `null` pour ne pas l'afficher. */
  count: number | null;
  /** URL du profil public — doit commencer par https:// */
  url: string;
};

export type ReviewSource = "google" | "trustpilot";

export const REVIEW_PROFILES: Record<ReviewSource, ReviewProfile | null> = {
  google: null,
  trustpilot: null,
};

/**
 * COULEURS DE MARQUE — les seules valeurs littérales du bloc d'avis,
 * centralisées ici (tout le reste vient des variables HSL du site).
 * · Google : les quatre couleurs officielles du « G » + l'or du site
 *   pour les étoiles (`--accent`).
 * · Trustpilot : le vert de la marque, utilisé pour l'étoile et les
 *   étoiles de notation.
 */
export const REVIEW_BRAND: Record<
  ReviewSource,
  { name: string; star: string; colors: readonly string[] }
> = {
  google: {
    name: "Google",
    star: "hsl(var(--accent))",
    // bleu, vert, jaune, rouge — ordre des tracés du « G ».
    colors: ["#4285F4", "#34A853", "#FBBC05", "#EA4335"],
  },
  trustpilot: {
    name: "Trustpilot",
    star: "hsl(158 100% 33%)",
    colors: ["hsl(158 100% 33%)"],
  },
};

/** Échelle de notation affichée (« /5 »). */
export const REVIEW_SCALE = 5;

/**
 * Une entrée est affichable si — et seulement si — elle porte une note
 * plausible, un volume cohérent et une URL https. Aucun repli inventé.
 */
export function isReviewProfileUsable(profile: ReviewProfile | null): profile is ReviewProfile {
  if (!profile) return false;
  const { rating, count, url } = profile;
  if (typeof rating !== "number" || !Number.isFinite(rating)) return false;
  if (rating <= 0 || rating > REVIEW_SCALE) return false;
  if (count !== null && (!Number.isFinite(count) || count < 0)) return false;
  return typeof url === "string" && /^https:\/\/\S+$/i.test(url.trim());
}
