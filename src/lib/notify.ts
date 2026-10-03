import { isDemoMode } from "./demo-mode";
import { errorMessage, logEvent } from "./log";

const ALERT_TIMEOUT_MS = 5_000;
const MAX_DEDUPLICATION_KEYS = 10_000;

// Conservé sur globalThis afin de survivre aux rechargements de modules en développement.
// La clé extraite est la référence métier incluse dans le message.
const globalAlerts = globalThis as typeof globalThis & {
  __greenApiAlertReferences?: Set<string>;
};

const alertedReferences =
  globalAlerts.__greenApiAlertReferences ??
  (globalAlerts.__greenApiAlertReferences = new Set<string>());

function deduplicationKey(text: string): string {
  // Les alertes du site placent toujours leur référence juste avant « sur le site ».
  return text.match(/\b([A-Z]+-[A-Z0-9-]+)\s+sur le site\b/i)?.[1].toUpperCase() ?? text;
}

function remember(key: string): boolean {
  if (alertedReferences.has(key)) return false;

  // Borner la mémoire du processus tout en gardant les références récentes.
  if (alertedReferences.size >= MAX_DEDUPLICATION_KEYS) {
    const oldest = alertedReferences.values().next().value;
    if (oldest) alertedReferences.delete(oldest);
  }
  alertedReferences.add(key);
  return true;
}

/**
 * Référence métier d'un texte d'alerte (RES-…, CONTACT-…, DEVIS-…), pour le
 * log structuré d'échec — jamais le texte complet (aucune donnée personnelle).
 */
function alertReference(text: string): string | undefined {
  return text.match(/\b([A-Z]+-[A-Z0-9-]+)\s+sur le site\b/i)?.[1]?.toUpperCase();
}

/**
 * Envoie une alerte WhatsApp Green API, au mieux une fois par référence.
 *
 * Cette fonction est volontairement silencieuse lorsque la configuration est
 * incomplète. Elle ne journalise ni URL, ni réponse, ni secret : uniquement le
 * statut HTTP reçu de Green API. Un échec d'envoi (réseau ou HTTP) devient un
 * log structuré NOTIFY_WHATSAPP_FAILED — l'alerte reste best-effort et ne
 * doit jamais faire échouer la requête métier.
 */
export async function sendAlert(text: string): Promise<void> {
  // MODE DÉMO : aucune alerte WhatsApp n'est envoyée — log à la place.
  if (isDemoMode()) {
    console.log(`[green-api] mode démo — alerte WhatsApp ignorée : ${text}`);
    return;
  }
  const baseUrl = process.env.GREENAPI_URL;
  const instanceId = process.env.GREENAPI_INSTANCE_ID;
  const token = process.env.GREENAPI_TOKEN;
  const alertNumber = process.env.WHATSAPP_ALERT_NUMBER;

  if (!baseUrl || !instanceId || !token || !alertNumber) return;

  const key = deduplicationKey(text);
  if (!remember(key)) return;

  try {
    const response = await fetch(
      `${baseUrl}/waInstance${instanceId}/sendMessage/${token}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          // Ne pas changer ce format : Green API compte chaque format comme
          // une conversation distincte dans son quota.
          chatId: `${alertNumber}@c.us`,
          message: text,
        }),
        signal: AbortSignal.timeout(ALERT_TIMEOUT_MS),
      },
    );

    if (!response.ok) {
      logEvent("NOTIFY_WHATSAPP_FAILED", "error", {
        reference: alertReference(text),
        context: "green-api",
        error: `Green API HTTP ${response.status}`,
      });
      return;
    }
    console.log(`[green-api] statut HTTP ${response.status}`);
  } catch (e) {
    // Timeout ou erreur réseau : l'alerte reste best-effort et ne doit jamais
    // faire échouer la requête métier — mais l'échec est désormais observable.
    logEvent("NOTIFY_WHATSAPP_FAILED", "error", {
      reference: alertReference(text),
      context: "green-api",
      error: errorMessage(e),
    });
  }
}
