import { OFFICIAL_BRAND_NAME } from "./brand";
import { q } from "./db";
import { isDemoMode } from "./demo-mode";
import { errorMessage, logEvent } from "./log";
import { stripHeaderValue } from "./security";

/**
 * Architecture de notifications — prête pour brancher Email / WhatsApp / Push / SMS.
 * - Écrit dans la table `Notification` (in-app) : best-effort.
 * - Envoie vers des canaux externes via adaptateurs, activés par variables d'environnement.
 * Aucun secret côté client. Toutes les clés restent côté serveur.
 */

type Channel = "inapp" | "email" | "whatsapp" | "sms" | "push";

interface NotificationPayload {
  type: string;
  title: string;
  message: string;
  reservationId?: string;
  reference?: string;
  vehicleLabel?: string;
}

/**
 * Résultat d'un canal de notification :
 *  - "sent"    : livré (notification écrite / message envoyé) ;
 *  - "failed"  : tenté puis échoué (→ log structuré au code du canal) ;
 *  - "skipped" : non tenté (non configuré, ou mode démo — pas un échec).
 */
export type DeliveryResult = "sent" | "failed" | "skipped";

/** Écrit une notification in-app (table Notification). Best-effort. */
export async function createNotification(payload: NotificationPayload): Promise<boolean> {
  // MODE DÉMO : aucune écriture en base — log à la place. On retourne true
  // (la notification est « traitée » côté démo) pour que les appelants qui
  // s'appuient sur ce booléen (ex: route contact → 503 si tout échoue)
  // gardent un comportement cohérent en démonstration.
  if (isDemoMode()) {
    console.log(`[notification] mode démo — écriture in-app ignorée → ${payload.title}`);
    return true;
  }
  try {
    await q(
      `INSERT INTO "Notification" (type, title, message, "reservationId", reference, "vehicleLabel", status)
       VALUES ($1, $2, $3, $4, $5, $6, 'unread')`,
      [
        payload.type,
        payload.title,
        payload.message,
        payload.reservationId ?? null,
        payload.reference ?? null,
        payload.vehicleLabel ?? null,
      ]
    );
    return true;
  } catch (e) {
    // Table absente (base non migrée) ou DB indisponible → best-effort :
    // la réservation ne doit JAMAIS échouer pour une notification, mais
    // l'échec devient observable (log structuré, une ligne JSON).
    logEvent("NOTIFY_INAPP_FAILED", "error", {
      reference: payload.reference ?? undefined,
      error: errorMessage(e),
    });
    return false;
  }
}

/** Envoi d'un email via Resend (https://resend.com) si RESEND_API_KEY est défini. */
async function sendEmail(payload: NotificationPayload): Promise<DeliveryResult> {
  // MODE DÉMO : aucun email envoyé — log à la place (pas un échec).
  if (isDemoMode()) {
    console.log(`[notify:email] mode démo — envoi ignoré → ${payload.title}`);
    return "skipped";
  }
  const key = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM || `${OFFICIAL_BRAND_NAME} <no-reply@ahmed-red-cars.ma>`;
  const to = process.env.AGENCY_NOTIFY_EMAIL || process.env.NEXT_PUBLIC_CONTACT_EMAIL;
  if (!key || !to) {
    console.log(`[notify:email] NON CONFIGURÉ — à brancher via RESEND_API_KEY / AGENCY_NOTIFY_EMAIL. → ${payload.title}`);
    return "skipped";
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({ from, to: [to], subject: stripHeaderValue(payload.title), text: payload.message }),
    });
    if (!res.ok) {
      logEvent("NOTIFY_EMAIL_FAILED", "error", {
        reference: payload.reference ?? undefined,
        context: "agence",
        error: `Resend HTTP ${res.status} ${(await res.text()).slice(0, 200)}`,
      });
      return "failed";
    }
    return "sent";
  } catch (e) {
    logEvent("NOTIFY_EMAIL_FAILED", "error", {
      reference: payload.reference ?? undefined,
      context: "agence",
      error: errorMessage(e),
    });
    return "failed";
  }
}

/** Envoi d'un message WhatsApp via WhatsApp Cloud API si WHATSAPP_TOKEN est défini. */
async function sendWhatsApp(payload: NotificationPayload): Promise<DeliveryResult> {
  // MODE DÉMO : aucun WhatsApp envoyé — log à la place (pas un échec).
  if (isDemoMode()) {
    console.log(`[notify:whatsapp] mode démo — envoi ignoré → ${payload.title}`);
    return "skipped";
  }
  const token = process.env.WHATSAPP_TOKEN;
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const to = process.env.WHATSAPP_TO;
  if (!token || !phoneId || !to) {
    console.log(`[notify:whatsapp] NON CONFIGURÉ — via WHATSAPP_TOKEN / WHATSAPP_PHONE_NUMBER_ID / WHATSAPP_TO. → ${payload.title}`);
    return "skipped";
  }
  try {
    const res = await fetch(`https://graph.facebook.com/v20.0/${phoneId}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ messaging_product: "whatsapp", to, type: "text", text: { body: payload.message } }),
    });
    if (!res.ok) {
      logEvent("NOTIFY_WHATSAPP_FAILED", "error", {
        reference: payload.reference ?? undefined,
        context: "cloud-api",
        error: `HTTP ${res.status} ${(await res.text()).slice(0, 200)}`,
      });
      return "failed";
    }
    return "sent";
  } catch (e) {
    logEvent("NOTIFY_WHATSAPP_FAILED", "error", {
      reference: payload.reference ?? undefined,
      context: "cloud-api",
      error: errorMessage(e),
    });
    return "failed";
  }
}

/** Point d'entrée unifié pour un canal externe. */
export async function notifyExternal(channel: Channel, payload: NotificationPayload): Promise<DeliveryResult> {
  if (channel === "email") return sendEmail(payload);
  if (channel === "whatsapp") return sendWhatsApp(payload);
  console.log(`[notify:${channel}] adaptateur à brancher (SMS/Push). → ${payload.title}`);
  return "skipped";
}

/**
 * Notifie l'agence d'une nouvelle réservation (in-app + email/WhatsApp si configurés).
 *
 * Best-effort par canal ; si AUCUN canal n'a pu prévenir l'agence (y compris
 * les canaux non configurés), un événement critique NOTIFY_ALL_FAILED est
 * émis avec la référence : c'est le signal « cette réservation existe mais
 * personne n'a été prévenu ». En mode démo, les canaux journalisent
 * « envoi ignoré » (étape 1) et l'agrégation est sautée : ce ne sont pas
 * des échecs.
 */
export async function notifyNewReservation(payload: NotificationPayload): Promise<void> {
  const inappOk = await createNotification(payload);
  const emailResult = await notifyExternal("email", payload);
  const whatsappResult = await notifyExternal("whatsapp", payload);

  if (isDemoMode()) return;

  const channels = {
    "in-app": inappOk ? "sent" : "failed",
    email: emailResult,
    whatsapp: whatsappResult,
  };
  if (channels["in-app"] !== "sent" && channels.email !== "sent" && channels.whatsapp !== "sent") {
    logEvent("NOTIFY_ALL_FAILED", "critical", {
      reference: payload.reference ?? undefined,
      channels: `in-app:${channels["in-app"]}, email:${channels.email}, whatsapp:${channels.whatsapp}`,
    });
  }
}
