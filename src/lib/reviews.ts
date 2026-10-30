/* ============================================================
   AVIS CLIENTS — GOOGLE & TRUSTPILOT
   ------------------------------------------------------------
   SEUL endroit où renseigner les notes, les volumes d'avis et les
   URL des profils :

     · une entrée `null` → son badge n'est PAS rendu ;
     · les deux à `null` → la bande entière disparaît ;
     · `count: null` → le volume d'avis est masqué ;
     · `url: null` (ou omis) → le badge s'affiche sans lien externe
       tant que l'URL publique (`https://…`) n'est pas importée ;
     · une note hors de 0–5, un volume négatif ou une URL renseignée
       qui n'est pas en `https://` → l'entrée est ignorée.

   Aucune requête réseau, aucun widget tiers : ces valeurs sont
   affichées telles quelles, elles ne sont jamais rechargées seules.
   ============================================================ */

export type ReviewProfile = {
  /** Note publiée sur 5 (décimales acceptées : 4.9, 4.7…). */
  rating: number;
  /** Nombre d'avis publiés, ou `null` pour ne pas l'afficher. */
  count: number | null;
  /** URL du profil public (`https://…`), ou `null` tant qu'elle n'est pas renseignée. */
  url?: string | null;
};

export type ReviewSource = "google" | "trustpilot";

export const REVIEW_PROFILES: Record<ReviewSource, ReviewProfile | null> = {
  // Re-enable a profile only after its published rating and public source URL
  // have been verified by the agency. No verified profile is configured today.
  google: null,
  trustpilot: null,
};

/**
 * COULEURS DE MARQUE — référencent exclusivement les canaux HSL de
 * `globals.css` :
 * · Google : les quatre couleurs officielles du « G » + l'or du site
 *   pour les étoiles (`--accent`).
 * · Trustpilot : le vert de la marque (`--trustpilot-green`), utilisé
 *   pour l'étoile du logo et les étoiles de notation.
 */
export const REVIEW_BRAND: Record<
  ReviewSource,
  { name: string; star: string; colors: readonly string[] }
> = {
  google: {
    name: "Google",
    star: "var(--review-google-star, var(--brand-text-on-light))",
    // bleu, vert, jaune, rouge — ordre des tracés du « G ».
    colors: [
      "hsl(var(--google-blue))",
      "hsl(var(--google-green))",
      "hsl(var(--google-yellow))",
      "hsl(var(--google-red))",
    ],
  },
  trustpilot: {
    name: "Trustpilot",
    star: "hsl(var(--trustpilot-green))",
    colors: ["hsl(var(--trustpilot-green))"],
  },
};

/** Échelle de notation affichée (« /5 »). */
export const REVIEW_SCALE = 5;

/** Vérifie qu'une URL de profil est renseignée et sécurisée (`https://`). */
export function hasUsableReviewUrl(url?: string | null): url is string {
  return typeof url === "string" && /^https:\/\/\S+$/i.test(url.trim());
}

/**
 * Une entrée est affichable dès qu'elle porte une note plausible (0 < note <= 5),
 * un volume cohérent (`null` ou >= 0) et, si une URL est fournie, un lien `https://`.
 */
export function isReviewProfileUsable(profile: ReviewProfile | null): profile is ReviewProfile {
  if (!profile) return false;
  const { rating, count, url } = profile;
  if (typeof rating !== "number" || !Number.isFinite(rating)) return false;
  if (rating <= 0 || rating > REVIEW_SCALE) return false;
  if (count !== null && (!Number.isFinite(count) || count < 0)) return false;
  if (url === undefined || url === null || (typeof url === "string" && url.trim() === "")) {
    return true;
  }
  return hasUsableReviewUrl(url);
}

/** Liste ordonnée des profils d'avis prêts à être affichés. */
export function getUsableReviewEntries(): { source: ReviewSource; profile: ReviewProfile }[] {
  return (Object.keys(REVIEW_PROFILES) as ReviewSource[])
    .map((source) => ({ source, profile: REVIEW_PROFILES[source] }))
    .filter((entry): entry is { source: ReviewSource; profile: ReviewProfile } =>
      isReviewProfileUsable(entry.profile),
    );
}
