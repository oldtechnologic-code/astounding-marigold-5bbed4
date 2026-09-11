// ============================================================
// Notifications de nouvelle réservation — 100 % best-effort.
//
// AUCUNE fonction de ce module ne doit lever d'exception ni faire
// échouer la requête appelante (création de réservation) : chaque
// canal est isolé dans son propre try/catch et logue via console.error.
//
// Canaux supportés (tous optionnels, activés par variables d'env) :
//   - in-app  : createNotification (point d'extension, log console)
//   - e-mail  : sendEmail (API Resend, fetch natif) — RESEND_API_KEY + NOTIFY_EMAIL_TO
//   - WhatsApp: sendWhatsApp (CallMeBot) — WHATSAPP_PROVIDER=callmebot
//               + WHATSAPP_NOTIFY_NUMBER (+2126XXXXXXXX) + CALLMEBOT_API_KEY
//
// APP_URL : URL publique de l'app, utilisée pour le lien /reservations
//           (ex. https://astounding-marigold-5bbed4.vercel.app)
// ============================================================

export interface NotificationPayload {
  /** Référence de la réservation, ex. "RES-2026-0001" */
  reference: string;
  /** Libellé véhicule, ex. "Dacia Logan (12345-A-6)" */
  vehicleLabel?: string;
  /** Nom du client (particulier ou société) */
  clientName?: string;
  /** Montant TTC de la réservation */
  amount?: number;
  /** Devise du montant (défaut "MAD") */
  currency?: string;
  /** Début de la location */
  startDate?: Date | string;
  /** Fin de la location */
  endDate?: Date | string;
}

const DEFAULT_APP_URL = "https://astounding-marigold-5bbed4.vercel.app";

/** URL publique de l'application (sans slash final). */
function getAppUrl(): string {
  return (process.env.APP_URL || DEFAULT_APP_URL).replace(/\/+$/, "");
}

/** Formate une date jj/mm/aaaa (fr-FR). */
function formatDate(value: Date | string): string {
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

/**
 * Construit le texte commun des notifications :
 *   🚗 Nouvelle réservation RES-2026-0001
 *   Véhicule : Dacia Logan (12345-A-6)
 *   Client : Ahmed Bennani
 *   Montant : 2400 MAD TTC
 *   Du 12/09/2026 au 15/09/2026
 *   https://astounding-marigold-5bbed4.vercel.app/reservations
 */
export function buildNotificationText(payload: NotificationPayload): string {
  const lines: string[] = [`🚗 Nouvelle réservation ${payload.reference}`];

  if (payload.vehicleLabel) {
    lines.push(`Véhicule : ${payload.vehicleLabel}`);
  }
  if (payload.clientName) {
    lines.push(`Client : ${payload.clientName}`);
  }
  if (typeof payload.amount === "number") {
    lines.push(`Montant : ${payload.amount} ${payload.currency || "MAD"} TTC`);
  }
  if (payload.startDate && payload.endDate) {
    lines.push(`Du ${formatDate(payload.startDate)} au ${formatDate(payload.endDate)}`);
  } else if (payload.startDate) {
    lines.push(`Départ : ${formatDate(payload.startDate)}`);
  } else if (payload.endDate) {
    lines.push(`Retour : ${formatDate(payload.endDate)}`);
  }

  // Lien vers la réservation dans l'app
  lines.push(`${getAppUrl()}/reservations`);

  return lines.join("\n");
}

/**
 * Notification in-app.
 * Point d'extension : à brancher sur une table `Notification` / une cloche
 * dans l'UI si cette fonctionnalité est ajoutée. Pour l'instant, simple trace.
 */
export async function createNotification(payload: NotificationPayload): Promise<void> {
  try {
    console.info(`[notifications] Nouvelle réservation ${payload.reference}`, {
      vehicle: payload.vehicleLabel,
      client: payload.clientName,
      amount: payload.amount,
    });
  } catch (err) {
    console.error("[notifications] createNotification failed:", err);
  }
}

/**
 * E-mail de notification via l'API Resend (fetch natif, aucune dépendance).
 * No-op silencieux si RESEND_API_KEY ou NOTIFY_EMAIL_TO ne sont pas définies.
 */
export async function sendEmail(payload: NotificationPayload): Promise<void> {
  try {
    const apiKey = process.env.RESEND_API_KEY;
    const to = process.env.NOTIFY_EMAIL_TO;
    if (!apiKey || !to) return; // e-mail non configuré : no-op

    const from = process.env.NOTIFY_EMAIL_FROM || "AHMED-RED-CARS <onboarding@resend.dev>";
    const subject = `Nouvelle réservation ${payload.reference}`;
    const text = buildNotificationText(payload);

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from, to: [to], subject, text }),
      signal: AbortSignal.timeout(10_000),
    });

    if (!res.ok) {
      console.error(`[notifications] sendEmail: Resend a répondu ${res.status}`);
    }
  } catch (err) {
    console.error("[notifications] sendEmail failed:", err);
  }
}

/**
 * Notification WhatsApp via CallMeBot (https://api.callmebot.com/whatsapp.php).
 *
 * Actif uniquement si les trois variables sont définies :
 *   - WHATSAPP_PROVIDER=callmebot
 *   - WHATSAPP_NOTIFY_NUMBER (format +2126XXXXXXXX)
 *   - CALLMEBOT_API_KEY
 *
 * Le message est envoyé en GET avec le texte URL-encodé via
 * encodeURIComponent (les "\n" deviennent %0A, interprétés comme des
 * retours à la ligne par WhatsApp).
 */
export async function sendWhatsApp(payload: NotificationPayload): Promise<void> {
  try {
    const provider = process.env.WHATSAPP_PROVIDER;
    const number = process.env.WHATSAPP_NOTIFY_NUMBER;
    const apiKey = process.env.CALLMEBOT_API_KEY;

    // Canal désactivé si la configuration est absente : no-op silencieux
    if (provider !== "callmebot" || !number || !apiKey) return;

    const text = buildNotificationText(payload);
    const url =
      "https://api.callmebot.com/whatsapp.php" +
      `?phone=${encodeURIComponent(number)}` +
      `&apikey=${encodeURIComponent(apiKey)}` +
      `&text=${encodeURIComponent(text)}`;

    const res = await fetch(url, {
      method: "GET",
      signal: AbortSignal.timeout(10_000),
    });

    if (!res.ok) {
      console.error(`[notifications] sendWhatsApp: CallMeBot a répondu ${res.status}`);
    }
  } catch (err) {
    console.error("[notifications] sendWhatsApp failed:", err);
  }
}

/**
 * Déclenchée à chaque nouvelle réservation : notification in-app + e-mail
 * + WhatsApp, le tout best-effort (Promise.allSettled + try/catch internes,
 * aucune exception ne remonte jamais à l'appelant).
 */
export async function notifyNewReservation(payload: NotificationPayload): Promise<void> {
  try {
    await Promise.allSettled([
      createNotification(payload),
      sendEmail(payload),
      sendWhatsApp(payload),
    ]);
  } catch (err) {
    console.error("[notifications] notifyNewReservation failed:", err);
  }
}
