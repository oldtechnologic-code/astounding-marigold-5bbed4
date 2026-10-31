import { Pool } from "pg";
import { PHASE_PRODUCTION_BUILD } from "next/constants.js";

// Vercel Web Analytics / Speed Insights (étape 5, @vercel/analytics et
// @vercel/speed-insights dans layout.tsx) : en production sur Vercel, le
// script et les mesures sont servis en same-origin via le proxy de la
// plateforme (/_vercel/insights/script.js, /_vercel/speed-insights/script.js
// puis POST vers /_vercel/insights, /_vercel/speed-insights/vitals) — déjà
// couverts par 'self'. Ces deux domaines ne sont nécessaires qu'en
// développement local (script de debug) ou si l'app tourne hors du proxy
// Vercel : https://vercel.com/docs/speed-insights (section CSP).
const cspReportOnly = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "form-action 'self'",
  ...(process.env.NODE_ENV === "development" ? [] : ["frame-ancestors 'none'"]),
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://va.vercel-scripts.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: blob: https://*.supabase.co https://*.supabase.in https://d2z0o16i8xm8ak.cloudfront.net",
  "connect-src 'self' https://*.supabase.co https://*.supabase.in https://api.resend.com https://vitals.vercel-insights.com",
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

// ============================================================
// HYGIÈNE DE BUILD — refuser de cuire des fiches seed en production
// ============================================================
// generateStaticParams (src/app/vehicules/[slug]/page.tsx) et static-fallbacks.ts
// ne servent plus JAMAIS de données seed pendant un build de production
// (DEMO_MODE off) : une base injoignable y renvoie désormais un tableau
// vide, jamais vehiclesSeed. Mais un build qui tourne avec une base
// injoignable produirait alors un site qui compile « avec succès » tout en
// ne contenant AUCUNE fiche véhicule — un échec silencieux tout aussi
// dangereux. On préfère donc faire échouer le build tôt, avec un message et
// un code stables, plutôt que de livrer un site vide sans avertissement.
//
// Portée stricte : uniquement pendant `next build`. On reçoit la phase en
// paramètre de la fonction de config exportée (voir bas de fichier) plutôt
// que de lire process.env.NEXT_PHASE : Next.js ne positionne cette variable
// d'environnement QU'APRÈS avoir chargé next.config une première fois (elle
// vaut donc `undefined` ici si on la lit directement au chargement du
// module), alors que le paramètre `phase` passé à la fonction de config est,
// lui, toujours fiable (c'est le mécanisme officiellement documenté par
// Next.js pour détecter la phase depuis next.config — voir
// node_modules/next/dist/server/config-shared.js: normalizeConfig).
//
// `phase-production-build` seule ne suffit PAS à identifier un vrai
// `next build` : `next lint` charge lui aussi la config avec cette même
// phase (voir node_modules/next/dist/cli/next-lint.js), uniquement pour
// connaître les options de build (headers/redirects/etc.) — sans jamais
// générer de pages ni avoir besoin de la base de données. Sans la précaution
// ci-dessous, `next lint` échouerait à tort dès que la base est injoignable.
// On exige donc EN PLUS que la commande effectivement invoquée soit bien
// `next build` (process.argv[2] === "build" ; les scripts "build"/"lint" de
// package.json appellent directement `next build`/`next lint`, ce signal est
// donc fiable ici).
//
// Le mode démo a sa propre politique (seeds autorisés, voir
// src/lib/repo.ts) : rien à vérifier ici quand DEMO_MODE=true (et de toute
// façon interdit en production par le garde-fou ci-dessus).
//
// Échappatoire explicite : ALLOW_BUILD_WITHOUT_DB=true permet de construire
// quand même (déploiement dégradé), avec un avertissement clair. Dans ce
// cas, generateStaticParams renvoie [] (aucune fiche pré-rendue, donc aucune
// donnée seed dans le build) et les fiches se génèrent à la demande (ISR)
// dès que la base répond.
async function assertDatabaseReachableForBuild(phase) {
  if (phase !== PHASE_PRODUCTION_BUILD) return;
  if (process.argv[2] !== "build") return;
  if (process.env.DEMO_MODE === "true") return;

  const allowWithoutDb = process.env.ALLOW_BUILD_WITHOUT_DB === "true";
  const connectionString = process.env.DATABASE_URL || process.env.DIRECT_URL;

  let reachable = false;
  if (connectionString) {
    const sslConfig =
      process.env.DATABASE_SSL === "false"
        ? false
        : { rejectUnauthorized: false, ca: process.env.DATABASE_CA_CERT?.replace(/\\n/g, "\n") };
    const probePool = new Pool({
      connectionString,
      ssl: sslConfig,
      max: 1,
      connectionTimeoutMillis: 10_000,
    });
    try {
      await probePool.query("SELECT 1");
      reachable = true;
    } catch {
      reachable = false;
    } finally {
      await probePool.end().catch(() => {});
    }
  }

  if (reachable) return;

  if (allowWithoutDb) {
    console.warn(
      "[config] ALLOW_BUILD_WITHOUT_DB=true — build lancé SANS base de données joignable. " +
        "Aucune fiche véhicule (seed ou autre) ne sera pré-rendue : generateStaticParams " +
        "renverra [] et chaque fiche sera générée à la demande (ISR) une fois la base " +
        "disponible, ou restera en 404/503 tant qu'elle ne l'est pas. " +
        "Ne jamais utiliser cette option pour une mise en production définitive sans " +
        "vérifier ensuite que la base répond réellement.",
    );
    return;
  }

  throw new Error(
    "[BUILD_DB_UNREACHABLE] Base de données injoignable pendant next build " +
      "(NODE_ENV=production, DEMO_MODE désactivé). Le build est refusé pour éviter de " +
      "figer des fiches factices (seed) dans le site statique généré. " +
      "Corrigez DATABASE_URL / DIRECT_URL, ou passez ALLOW_BUILD_WITHOUT_DB=true pour " +
      "un build dégradé sans aucune donnée seed (fiches régénérées à la demande dès que " +
      "la base redevient joignable).",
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
          // Allow the embedded development preview; production stays protected.
          ...(process.env.NODE_ENV === "development" ? [] : [{ key: "X-Frame-Options", value: "DENY" }]),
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
    /**
     * INCIDENT 31/10/2026 — toutes les photos du site public étaient cassées.
     *
     * Diagnostic (vérifié en production) : chaque URL `/_next/image?url=…`
     * répondait `402 OPTIMIZED_IMAGE_REQUEST_PAYMENT_REQUIRED` — le compte
     * Vercel hébergeur a refusé le service d'optimisation d'images
     * (facturation / quota du plan). Les fichiers d'origine, eux, étaient
     * bien servis : `/hero/cinema/bmw-sunset-640.avif` → 200 image, et
     * `/api/public/vehicles/<id>/image/<ts>` → 200 image. Seul l'optimiseur
     * échouait, donc toutes les images passées par `next/image` (hero mis à
     * part, en `<picture>`) tombaient en icône cassée.
     *
     * Correctif : on ne dépend plus du service payant. `unoptimized` sert
     * directement les fichiers de `public/` (déjà déclinés en plusieurs
     * largeurs pour le hero) et l'endpoint photo des véhicules, dont l'URL
     * est versionnée et mise en cache un an par le navigateur.
     *
     * À REVENIR EN ARRIÈRE une fois la facturation Vercel régularisée :
     * supprimer `unoptimized` ci-dessous (le reste de la configuration —
     * formats, tailles, qualités — est conservé tel quel pour ce retour).
     */
    unoptimized: true,
    // Formats modernes servis automatiquement par l'optimiseur Next.js,
    // avec repli transparent vers le JPG/PNG d'origine pour les vieux
    // navigateurs (négociation par en-tête Accept, aucun script manuel).
    formats: ["image/avif", "image/webp"],
    // Largeurs générées pour srcset — les paliers bas (360/390/414 px et
    // leurs variantes densité) évitent qu'un mobile télécharge le fichier
    // desktop pleine résolution. 480 et 800 px sont les deux paliers du
    // carrousel « Notre flotte » à focus central (slide ≈ 240-300 px au
    // téléphone en 2×, 380 px au bureau en 2×) : le navigateur y trouve
    // exactement le fichier qu'il affiche, sans palier intermédiaire.
    // Le Showroom, lui, annonce `sizes="(max-width: 768px) 82vw, 560px"` :
    // 640 px au téléphone en 1×, 1080 px en 3×, 1200 px sur un bureau
    // Retina — jamais de palier inférieur à la carte affichée.
    deviceSizes: [360, 414, 480, 640, 750, 800, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 208, 256, 384],
    // Qualités utilisées dans le site — requis dès Next.js 16
    qualities: [20, 70, 72, 74, 75, 78, 82, 85],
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

// Exporté sous forme de fonction (plutôt qu'un objet simple) uniquement pour
// recevoir de façon fiable la `phase` ("phase-production-build",
// "phase-production-server", "phase-development-server"...) que Next.js
// passe en premier argument — voir le commentaire au-dessus de
// assertDatabaseReachableForBuild(). Le contenu de la configuration
// elle-même (nextConfig ci-dessus) est inchangé.
export default async function config(phase) {
  await assertDatabaseReachableForBuild(phase);
  return nextConfig;
}
