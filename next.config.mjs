/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Les pages « Conditions générales » et « Confidentialité » ont été
  // retirées du site : leurs anciennes URL redirigent vers l'accueil
  // (301 permanent) au lieu de renvoyer une 404 à un visiteur ou à un
  // moteur de recherche qui les aurait gardées en favori.
  async redirects() {
    return [
      { source: "/conditions", destination: "/", permanent: true },
      { source: "/confidentialite", destination: "/", permanent: true },
    ];
  },
  // Cross-origin previews (Arena / Vercel preview) — allows the preview host
  allowedDevOrigins: ["*"],
  // pg (node-postgres) doit rester externe côté serveur (non bundlé)
  serverExternalPackages: ["pg"],
  experimental: {
    serverActions: {
      bodySizeLimit: "2mb",
    },
  },
  images: {
    // Formats modernes servis automatiquement par l'optimiseur Next.js,
    // avec repli transparent vers le JPG/PNG d'origine pour les vieux
    // navigateurs (négociation par en-tête Accept, aucun script manuel).
    formats: ["image/avif", "image/webp"],
    // Largeurs générées pour srcset — les paliers bas (360/390/414 px et
    // leurs variantes densité) évitent qu'un mobile télécharge le fichier
    // desktop pleine résolution.
    deviceSizes: [360, 414, 640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 208, 256, 384],
    // Qualités utilisées dans le site — requis dès Next.js 16
    qualities: [70, 72, 74, 82],
    // Plancher de cache de l'optimiseur. Il n'existe PAS d'invalidation :
    // une URL stable est resservie au moins pendant ce délai, même si le
    // fichier d'origine a changé. 30 jours figeait la photo d'un véhicule
    // déjà en ligne (l'URL /api/public/vehicles/:id/image ne changeait pas)
    // alors que prix, statut et textes, eux, passaient. Les photos sont
    // maintenant versionnées dans l'URL ; 60 s ne sert que de filet pour
    // une image dont l'adresse ne bougerait pas. Les imports statiques
    // (hero, logo) restent en cache immutable, indépendamment de ce plancher.
    minimumCacheTTL: 60,
    // Supabase storage / remote images allowed
    remotePatterns: [
      { protocol: "https", hostname: "**.supabase.co" },
      { protocol: "https", hostname: "**.supabase.in" },
      { protocol: "https", hostname: "d2z0o16i8xm8ak.cloudfront.net" },
    ],
  },
};

export default nextConfig;
