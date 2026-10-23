/**
 * URL publique du site — AUCUN domaine de production codé en dur.
 *
 * Ordre de résolution :
 *   1. `NEXT_PUBLIC_SITE_URL` — variable à renseigner en production
 *      (ex. `https://ahmed-red-cars.ma`) ;
 *   2. `VERCEL_PROJECT_PRODUCTION_URL` puis `VERCEL_URL` — injectées par
 *      Vercel, jamais écrites dans le dépôt (aperçus de branche) ;
 *   3. repli de DÉVELOPPEMENT `http://localhost:3000` : jamais un domaine de
 *      production, et un avertissement est journalisé en production si aucune
 *      des deux variables ci-dessus n'est définie.
 *
 * Cette valeur alimente la balise canonique, `og:url`, le `sitemap.xml`, les
 * liens des emails et l'URL de signature. Elle est lue au build (les
 * `NEXT_PUBLIC_*` sont inlinées) : elle doit être identique au build et au
 * runtime.
 */
const DEV_FALLBACK = "http://localhost:3000";

function normalise(url: string): string {
  const u = url.trim().replace(/\/+$/, "");
  return /^https?:\/\//.test(u) ? u : `https://${u}`;
}

function resolveSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return normalise(explicit);

  // Vercel expose le domaine de production et l'URL de l'aperçu courant.
  const vercel =
    process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim() ||
    process.env.VERCEL_URL?.trim();
  if (vercel) return normalise(vercel);

  if (process.env.NODE_ENV === "production") {
    console.warn(
      `[site-url] NEXT_PUBLIC_SITE_URL absent : canonical, og:url et sitemap ` +
        `utilisent le repli ${DEV_FALLBACK}. Renseigner le domaine de production.`,
    );
  }
  return DEV_FALLBACK;
}

export const SITE_URL: string = resolveSiteUrl();

export const OG_IMAGE = {
  url: "/og/og-home.jpg",
  width: 1200,
  height: 630,
  alt: "La flotte Ahmed Red Cars devant la tour Hassan, à Rabat",
};
