import { OFFICIAL_BRAND_NAME } from "./brand";
import { q } from "./db";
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

const WHATSAPP_API_VERSION = "v20.0";
const DEFAULT_WHATSAPP_TEMPLATE_NAME = "new_reservation_notice";
const DEFAULT_WHATSAPP_TEMPLATE_LANGUAGE = "fr";
const WHATSAPP_REQUEST_TIMEOUT_MS = 8_000;

/** Écrit une notification in-app (table Notification). Best-effort. */
export async function createNotification(payload: NotificationPayload): Promise<boolean> {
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
    // Table absente (base non migrée) ou DB indisponible → best-effort.
    console.error("[notification] écriture in-app échouée", e);
    return false;
  }
}

/** Envoi d'un email via Resend (https://resend.com) si RESEND_API_KEY est défini. */
async function sendEmail(payload: NotificationPayload): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM || `${OFFICIAL_BRAND_NAME} <no-reply@ahmed-red-cars.ma>`;
  const to = process.env.AGENCY_NOTIFY_EMAIL || process.env.NEXT_PUBLIC_CONTACT_EMAIL;
  if (!key || !to) {
    console.log(`[notify:email] NON CONFIGURÉ — à brancher via RESEND_API_KEY / AGENCY_NOTIFY_EMAIL. → ${payload.title}`);
    return;
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({ from, to: [to], subject: stripHeaderValue(payload.title), text: payload.message }),
    });
    if (!res.ok) console.error("[notify:email] échec", res.status, await res.text());
  } catch (e) {
    console.error("[notify:email] erreur", e);
  }
}

/**
 * Transforme une saisie de configuration en format accepté par Meta.
 * WHATSAPP_TO peut ainsi être écrit avec un `+` ou des espaces, mais doit
 * tout de même contenir un numéro international complet.
 */
function normalizeWhatsAppRecipient(value: string): string {
  const digits = value.trim().replace(/\D/g, "");
  return digits.startsWith("00") ? digits.slice(2) : digits;
}

function isValidTemplateName(value: string): boolean {
  return /^[a-z0-9_]+$/.test(value);
}

function isValidTemplateLanguage(value: string): boolean {
  return /^[A-Za-z0-9_-]+$/.test(value);
}

/**
 * Envoie l'alerte agence via WhatsApp Cloud API.
 *
 * Important : cette alerte utilise uniquement un template Meta SANS variable
 * et ne reprend jamais `payload.message`, `reference`, `vehicleLabel` ou une
 * donnée client. Le contenu exact est celui du template approuvé dans Meta,
 * par défaut `new_reservation_notice` en français.
 */
async function sendWhatsApp(_payload: NotificationPayload): Promise<void> {
  const token = process.env.WHATSAPP_TOKEN?.trim();
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  const to = process.env.WHATSAPP_TO ? normalizeWhatsAppRecipient(process.env.WHATSAPP_TO) : "";
  const templateName =
    process.env.WHATSAPP_TEMPLATE_NAME?.trim() || DEFAULT_WHATSAPP_TEMPLATE_NAME;
  const templateLanguage =
    process.env.WHATSAPP_TEMPLATE_LANGUAGE?.trim() || DEFAULT_WHATSAPP_TEMPLATE_LANGUAGE;

  if (!token || !phoneId || !to) {
    console.log(
      "[notify:whatsapp] NON CONFIGURÉ — définir WHATSAPP_TOKEN, WHATSAPP_PHONE_NUMBER_ID et WHATSAPP_TO."
    );
    return;
  }
  if (!isValidTemplateName(templateName) || !isValidTemplateLanguage(templateLanguage)) {
    console.error("[notify:whatsapp] nom ou langue de template invalide");
    return;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), WHATSAPP_REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(
      `https://graph.facebook.com/${WHATSAPP_API_VERSION}/${encodeURIComponent(phoneId)}/messages`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to,
          type: "template",
          template: {
            name: templateName,
            language: { code: templateLanguage },
          },
        }),
        signal: controller.signal,
      }
    );
    if (!res.ok) console.error("[notify:whatsapp] échec", res.status, await res.text());
  } catch (e) {
    // Une panne WhatsApp ne doit jamais transformer une réservation créée en erreur.
    console.error("[notify:whatsapp] erreur", e);
  } finally {
    clearTimeout(timeout);
  }
}

/** Point d'entrée unifié pour un canal externe. */
export async function notifyExternal(channel: Channel, payload: NotificationPayload): Promise<void> {
  if (channel === "email") await sendEmail(payload);
  else if (channel === "whatsapp") await sendWhatsApp(payload);
  else console.log(`[notify:${channel}] adaptateur à brancher (SMS/Push). → ${payload.title}`);
}

/**
 * Notifie l'agence d'une nouvelle réservation (in-app + email/WhatsApp si configurés).
 * Chaque canal est isolé : un échec ou un timeout d'un fournisseur ne rejette
 * jamais cette promesse et ne peut donc pas annuler la réservation déjà créée.
 */
export async function notifyNewReservation(payload: NotificationPayload): Promise<void> {
  await Promise.allSettled([
    createNotification(payload),
    sendEmail(payload),
    sendWhatsApp(payload),
  ]);
}
