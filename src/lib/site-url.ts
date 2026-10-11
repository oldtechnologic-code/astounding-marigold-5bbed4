/**
 * URL publique du site — ordre : NEXT_PUBLIC_SITE_URL (à renseigner avec le
 * domaine de production), puis le domaine de production Vercel injecté au
 * build, puis l'URL Vercel connue du projet. Jamais un domaine non vérifié.
 */
const FALLBACK = "https://astounding-marigold-5bbed4.vercel.app";

function normalise(url: string): string {
  const u = url.trim().replace(/\/+$/, "");
  return /^https?:\/\//.test(u) ? u : `https://${u}`;
}

export const SITE_URL: string = normalise(
  process.env.NEXT_PUBLIC_SITE_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL || FALLBACK,
);

export const OG_IMAGE = {
  url: "/og/og-home.jpg",
  width: 1200,
  height: 630,
  alt: "La flotte Ahmed Red Cars devant la tour Hassan, à Rabat",
};
