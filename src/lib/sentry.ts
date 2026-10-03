/**
 * Suivi d'erreurs — Sentry, SERVEUR UNIQUEMENT (étape 5).
 *
 * Volontairement pas de Sentry côté navigateur : aucun fichier
 * sentry.client.config / instrumentation-client.ts, aucun wrapping de
 * next.config.mjs avec withSentryConfig (qui injecterait un plugin webpack
 * et du code dans le bundle client). Ce module n'est importé que par du
 * code serveur (src/instrumentation.ts et src/lib/log.ts) : il n'alourdit
 * donc jamais le JavaScript envoyé au navigateur.
 *
 * Comportement :
 *   - Inactif par défaut. Actif seulement si la variable d'environnement
 *     SENTRY_DSN est définie, et JAMAIS en mode démo (DEMO_MODE=true).
 *     Sans DSN (ou en démo) : aucun appel à Sentry.init, donc aucun effet,
 *     aucune requête réseau, aucun avertissement — le SDK reste un module
 *     chargé mais jamais initialisé.
 *   - sendDefaultPii: false (pas d'IP, pas de cookies capturés par défaut),
 *     pas de session replay (intégration non ajoutée), tracesSampleRate
 *     faible (0,05 — 5 % des requêtes tracées au maximum).
 *   - beforeSend masque systématiquement emails, téléphones (≥ 9 chiffres),
 *     data-URL base64 et en-têtes sensibles (réutilise src/lib/redact.ts,
 *     la même logique que le journal applicatif) et retire explicitement
 *     le corps de requête et les cookies de l'événement avant envoi.
 */

import * as Sentry from "@sentry/nextjs";
import { isDemoMode } from "./demo-mode";
import { redact } from "./redact";

const SENTRY_TRACES_SAMPLE_RATE = 0.05;

const SENSITIVE_HEADERS = new Set([
  "authorization",
  "cookie",
  "set-cookie",
  "proxy-authorization",
  "x-cron-secret",
]);

let initialized = false;

/** Sentry est actif seulement si un DSN est défini, et jamais en mode démo. */
export function isSentryEnabled(): boolean {
  return Boolean(process.env.SENTRY_DSN) && !isDemoMode();
}

function scrubHeaders(
  headers: Record<string, string | string[] | undefined> | undefined
): Record<string, string | string[] | undefined> | undefined {
  if (!headers) return headers;
  const out: Record<string, string | string[] | undefined> = {};
  for (const [key, value] of Object.entries(headers)) {
    if (SENSITIVE_HEADERS.has(key.toLowerCase())) continue;
    out[key] = Array.isArray(value) ? value.map((v) => redact(v)) : typeof value === "string" ? redact(value) : value;
  }
  return out;
}

function redactDeep<T>(value: T): T {
  if (typeof value === "string") {
    return redact(value) as unknown as T;
  }
  if (Array.isArray(value)) {
    return value.map((v) => redactDeep(v)) as unknown as T;
  }
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = redactDeep(v);
    }
    return out as unknown as T;
  }
  return value;
}

/**
 * Nettoie un événement Sentry avant envoi : jamais de corps de requête ni
 * de cookies, en-têtes sensibles retirés, et toute chaîne restante passée
 * au masquage PII (email / téléphone / data-URL base64) de src/lib/redact.ts.
 */
function scrubEvent<E extends Sentry.Event>(event: E): E {
  if (event.request) {
    // Jamais le corps de la requête ni les cookies, quelle que soit la
    // configuration de l'intégration de capture de requêtes.
    delete (event.request as { data?: unknown }).data;
    delete (event.request as { cookies?: unknown }).cookies;
    if (event.request.headers) {
      event.request.headers = scrubHeaders(event.request.headers as any) as any;
    }
    if (event.request.query_string) {
      event.request.query_string = redactDeep(event.request.query_string as any);
    }
  }
  if (event.user) {
    // sendDefaultPii:false exclut déjà IP/email par défaut ; on retire le
    // reste par prudence (aucun identifiant utilisateur n'est nécessaire).
    delete event.user;
  }
  if (event.message) {
    event.message = redact(event.message);
  }
  if (event.exception?.values) {
    for (const ex of event.exception.values) {
      if (ex.value) ex.value = redact(ex.value);
      for (const frame of ex.stacktrace?.frames ?? []) {
        // Défense en profondeur : les lignes de code environnantes (lues sur
        // disque par l'intégration ContextLines de Sentry) sont du code
        // source statique, mais on les masque quand même par prudence (un
        // littéral malencontreux ne doit jamais fuiter).
        if (frame.context_line) frame.context_line = redact(frame.context_line);
        if (frame.pre_context) frame.pre_context = frame.pre_context.map(redact);
        if (frame.post_context) frame.post_context = frame.post_context.map(redact);
      }
    }
  }
  if (event.extra) {
    event.extra = redactDeep(event.extra);
  }
  if (event.tags) {
    event.tags = redactDeep(event.tags as Record<string, string>);
  }
  if (event.breadcrumbs) {
    for (const b of event.breadcrumbs) {
      if (b.message) b.message = redact(b.message);
      if (b.data) b.data = redactDeep(b.data);
    }
  }
  return event;
}

/** Initialise Sentry côté serveur. Appelé une seule fois depuis instrumentation.ts. */
export function initSentryServer(): void {
  if (initialized || !isSentryEnabled()) return;
  initialized = true;
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    sendDefaultPii: false,
    // Pas de session replay : aucune intégration replay ajoutée (elle est
    // de toute façon réservée au SDK navigateur, absent ici).
    tracesSampleRate: SENTRY_TRACES_SAMPLE_RATE,
    beforeSend(event) {
      return scrubEvent(event);
    },
    beforeSendTransaction(event) {
      return scrubEvent(event);
    },
  });
}

/**
 * Relais du hook Next.js 15 `onRequestError` (voir src/instrumentation.ts).
 * No-op complet si Sentry est désactivé (pas de DSN / mode démo).
 */
export function captureRequestError(
  error: unknown,
  request: { path: string; method: string; headers: Record<string, string | string[] | undefined> },
  context: { routerKind: string; routePath: string; routeType: string }
): void {
  if (!isSentryEnabled()) return;
  Sentry.captureRequestError(error, request, context);
}

/**
 * Relais des logs de niveau "critical" (src/lib/log.ts) vers Sentry, avec
 * le code stable en tag `code` et la référence de réservation en tag
 * `reference` (déjà passée par redact() dans log.ts avant d'arriver ici).
 * No-op complet si Sentry est désactivé.
 */
export function captureCriticalLog(code: string, fields: Record<string, unknown>): void {
  if (!isSentryEnabled()) return;
  Sentry.withScope((scope) => {
    scope.setLevel("fatal");
    scope.setTag("code", code);
    if (typeof fields.reference === "string") {
      scope.setTag("reference", fields.reference);
    }
    Sentry.captureMessage(code);
  });
}
