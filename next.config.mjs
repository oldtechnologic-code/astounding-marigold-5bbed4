const cspReportOnly = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: blob: https://*.supabase.co https://*.supabase.in https://d2z0o16i8xm8ak.cloudfront.net",
  "connect-src 'self' https://*.supabase.co https://*.supabase.in https://api.resend.com",
  "frame-src https://www.google.com https://www.google.com/maps/ https://maps.google.com",
  "upgrade-insecure-requests",
].join("; ");

// ============================================================
// MODE DÉMONSTRATION — DEMO_MODE=true (voir src/lib/demo-mode.ts)
// ============================================================
// Le mode démo (données fictives, aucune écriture en base, aucun
// email/WhatsApp, noindex) est réservé au développement et aux préviews.
// Il est INTERDIT en production : plutôt que de servir un site de
// production silencieusement bridé (et non indexé !), on refuse le build
// et le démarrage — next.config est évalué par `next build` (qui tourne
// en NODE_ENV=production) et par `next start`.
if (process.env.NODE_ENV === "production" && process.env.DEMO_MODE === "true") {
  throw new Error(
    "[config] Démarrage refusé : DEMO_MODE=true est incompatible avec NODE_ENV=production. " +
      "Le mode démo (données fictives, aucune écriture en base, aucun email ni WhatsApp, " +
      "noindex) est réservé au développement et aux préviews. " +
      "Passez DEMO_MODE=false ou supprimez la variable pour démarrer en production.",
  );
}

const demoMode = process.env.DEMO_MODE === "true";
if (demoMode) {
  console.warn(
    "[config] DEMO_MODE actif — données fictives : aucune écriture en base, " +
      "aucun email ni WhatsApp envoyés, site noindex (bannière visible).",
  );
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
          { key: "Content-Security-Policy-Report-Only", value: cspReportOnly },
          // MODE DÉMO : désindexation côté serveur, en plus de la meta
          // robots des pages (couvre aussi les réponses sans HTML).
          ...(demoMode ? [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] : []),
        ],
      },
    ];
  },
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
