import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site-url";

/**
 * /robots.txt — généré, plus de fichier statique.
 *
 * L'ancien `public/robots.txt` codait en dur `https://ahmed-red-cars.ma` pour
 * l'adresse du sitemap : sur un aperçu de branche ou un autre domaine, il
 * désignait le sitemap d'un AUTRE site. L'adresse suit désormais `SITE_URL`
 * (même source que la balise canonique et que le sitemap lui-même).
 *
 * Règles inchangées : tout est explorable, sauf la sonde `/api/health`.
 * Les pages à ne pas indexer (réservation, signature, mode démo) portent une
 * balise `noindex` — elles ne sont volontairement PAS interdites ici : un
 * robot doit pouvoir les lire pour voir cette balise.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/health"] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
