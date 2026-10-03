/**
 * Point d'entrée d'instrumentation Next.js 15 (https://nextjs.org/docs/app/building-your-application/configuring/instrumentation).
 *
 * `register()` est appelé une seule fois au démarrage du serveur : on y
 * initialise Sentry (serveur uniquement — voir src/lib/sentry.ts). Sans
 * SENTRY_DSN (ou en DEMO_MODE), initSentryServer() ne fait rien.
 *
 * `onRequestError` est le hook Next.js 15 appelé pour les erreurs survenant
 * dans les Route Handlers (API), les Server Components et les Server
 * Actions — exactement le périmètre « serveur » demandé (routes API,
 * composants serveur, cron, ce dernier n'étant qu'une route API comme les
 * autres).
 */

export async function register(): Promise<void> {
  // instrumentation.ts est chargé à la fois pour le runtime Node.js et pour
  // un éventuel runtime Edge ; ce projet n'utilise aucune route/middleware
  // Edge, mais on garde ce garde-fou explicite pour ne jamais tenter
  // d'initialiser le SDK Node de Sentry hors runtime Node.
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { initSentryServer } = await import("@/lib/sentry");
    initSentryServer();
  }
}

export async function onRequestError(
  error: unknown,
  request: Readonly<{ path: string; method: string; headers: Record<string, string | string[] | undefined> }>,
  context: Readonly<{ routerKind: string; routePath: string; routeType: string }>
): Promise<void> {
  const { captureRequestError } = await import("@/lib/sentry");
  captureRequestError(error, request, context);
}
