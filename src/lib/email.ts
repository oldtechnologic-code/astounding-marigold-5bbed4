// ============================================================
// Emails transactionnels — confirmation & rappel de réservation
// Fournisseur : Resend (https://resend.com) — clé côté serveur.
// Best-effort : un échec d'envoi ne bloque jamais la réservation.
// ============================================================

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { OFFICIAL_BRAND_NAME } from "@/lib/brand";
import { isDemoMode } from "@/lib/demo-mode";
import { formatMAD, formatDate, formatDateShort } from "@/lib/format";
import { errorMessage, logEvent } from "@/lib/log";
import { stripHeaderValue } from "@/lib/security";
import type { PublicReservation } from "@/lib/types";

const SITE_NAME = OFFICIAL_BRAND_NAME;
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://ahmed-red-cars.ma";
const FROM =
  process.env.RESEND_FROM ||
  `${OFFICIAL_BRAND_NAME} <no-reply@ahmed-red-cars.ma>`;

/** Lit les jetons `--brand-red` / `--brand-red-strong` depuis la source unique `globals.css`. */
const BRAND_TOKENS = (() => {
  try {
    const css = readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8");
    const red = css.match(/--brand-red:\s*(#[0-9a-fA-F]{6})/)?.[1] ?? "var(--brand-red)";
    const strong = css.match(/--brand-red-strong:\s*(#[0-9a-fA-F]{6})/)?.[1] ?? red;
    return { red, strong };
  } catch {
    return { red: "var(--brand-red)", strong: "var(--brand-red-strong)" };
  }
})();

export const EMAIL_BRAND_RED = BRAND_TOKENS.red;
export const EMAIL_BRAND_RED_STRONG = BRAND_TOKENS.strong;

export function emailBrandRedAlpha(alpha: number): string {
  const m = /^#([0-9a-fA-F]{2})([0-9a-fA-F]{2})([0-9a-fA-F]{2})$/.exec(EMAIL_BRAND_RED);
  if (!m) return "var(--brand-red-soft)";
  return `rgba(${parseInt(m[1], 16)},${parseInt(m[2], 16)},${parseInt(m[3], 16)},${alpha})`;
}

interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  /**
   * Référence métier pour le log structuré d'échec (ex : référence de
   * réservation, de contact ou de devis). Jamais l'adresse du destinataire.
   */
  logReference?: string;
  /** Contexte d'envoi pour le log structuré (ex : "reservation-confirmation"). */
  logContext?: string;
}

export function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function nl2brEscaped(value: unknown): string {
  return escapeHtml(value).replace(/\r?\n/g, "<br />");
}

/** Envoi d'un email via Resend. Best-effort. Retourne true si envoyé. */
export async function sendTransactionalEmail(opts: EmailOptions): Promise<boolean> {
  // MODE DÉMO : aucun email n'est jamais envoyé (confirmations, rappels,
  // signature, contact, devis pro) — log à la place (pas un échec).
  // NB : jamais d'adresse destinataire dans les logs (aucune donnée
  // personnelle — voir src/lib/log.ts).
  if (isDemoMode()) {
    console.log(`[email] mode démo — envoi ignoré → ${opts.subject}`);
    return false;
  }
  const key = process.env.RESEND_API_KEY;
  const subject = stripHeaderValue(opts.subject);
  const to = stripHeaderValue(opts.to);
  const replyTo = opts.replyTo ? stripHeaderValue(opts.replyTo) : undefined;
  if (!key) {
    console.log(`[email] NON CONFIGURÉ (RESEND_API_KEY manquant) → ${subject}`);
    return false;
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        from: FROM,
        to: [to],
        subject,
        html: opts.html,
        text: opts.text,
        ...(replyTo ? { reply_to: replyTo } : {}),
      }),
    });
    if (!res.ok) {
      // Best-effort : l'échec est journalisé (code stable) mais n'invalide
      // jamais la réservation. Le corps de réponse Resend passe par la
      // réduction PII de logEvent (emails/téléphones masqués).
      logEvent("NOTIFY_EMAIL_FAILED", "error", {
        reference: opts.logReference,
        context: opts.logContext,
        error: `Resend HTTP ${res.status} ${(await res.text()).slice(0, 200)}`,
      });
      return false;
    }
    return true;
  } catch (e) {
    logEvent("NOTIFY_EMAIL_FAILED", "error", {
      reference: opts.logReference,
      context: opts.logContext,
      error: errorMessage(e),
    });
    return false;
  }
}

/** Construit une ligne de texte propre depuis un objet réservation. */
function reservationText(res: PublicReservation): string {
  const v = res.vehicle;
  const client = res.client;
  const vehicleLabel = v ? `${v.brand} ${v.model}` : "Véhicule";
  const name = client ? `${client.firstName} ${client.lastName}` : "";
  return [
    `Référence : ${res.reference}`,
    `Véhicule : ${vehicleLabel}`,
    `Période : du ${formatDate(res.startDate)} au ${formatDate(res.endDate)} (${res.days} jour${res.days > 1 ? "s" : ""})`,
    res.pickupLocation ? `Prise en charge : ${res.pickupLocation}` : "",
    res.dropoffLocation ? `Restitution : ${res.dropoffLocation}` : "",
    "",
    `Tarif journalier TTC : ${formatMAD(res.dailyRate)}`,
    ...(res.discountPercent === 10 ? [`Remise 10 % (dès 7 jours) : -${formatMAD(res.discountAmount)}`] : []),
    `Total TTC à régler à la prise en charge : ${formatMAD(res.total)}`,
    `TVA 20 % incluse`,
    `Caution ${formatMAD(res.depositAmount)}, à régler à la prise en charge et remboursée au retour du véhicule`,
    "",
    name ? `Client : ${name}` : "",
    `Téléphone : ${client?.phone ?? "—"}`,
  ]
    .filter(Boolean)
    .join("\n");
}

/** Encapsule le contenu dans le gabarit HTML noir/rouge de la marque. */
function layout(title: string, body: string): string {
  const safeTitle = escapeHtml(title);
  const safeSiteName = escapeHtml(SITE_NAME);
  const safeSiteUrl = escapeHtml(SITE_URL);
  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${safeTitle}</title>
</head>
<body style="margin:0;padding:0;background:#060608;color:#f4f4f6;font-family:Arial,Helvetica,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#060608;">
    <tr>
      <td align="center" style="padding:32px 16px;">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#0d0d11;border:1px solid ${emailBrandRedAlpha(0.25)};border-radius:20px;overflow:hidden;">
          <!-- Entête -->
          <tr>
            <td style="padding:28px 32px;background:linear-gradient(135deg,#0a0a0d,#15151b);text-align:center;border-bottom:2px solid ${EMAIL_BRAND_RED};">
              <div style="font-size:22px;font-weight:800;letter-spacing:0.3px;color:#ffffff;">${safeSiteName}</div>
              <div style="font-size:11px;letter-spacing:3px;text-transform:uppercase;color:${EMAIL_BRAND_RED};margin-top:4px;">Location de voitures au Maroc</div>
            </td>
          </tr>
          <!-- Corps -->
          <tr>
            <td style="padding:36px 32px;">
              ${body}
            </td>
          </tr>
          <!-- Pied -->
          <tr>
            <td style="padding:24px 32px;text-align:center;font-size:12px;color:#9a9aa2;border-top:1px solid ${emailBrandRedAlpha(0.15)};">
              <a href="${safeSiteUrl}" style="color:${EMAIL_BRAND_RED};text-decoration:none;">${safeSiteUrl}</a>
              <br /><br />
              ${safeSiteName} · Casablanca, Rabat &amp; Maroc · <span dir="ltr">+212 661 412759</span>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/** Email de confirmation de réservation envoyé au CLIENT. */
export async function sendReservationConfirmation(res: PublicReservation): Promise<boolean> {
  const client = res.client;
  const to = client?.email;
  if (!to) {
    console.log(`[email] Confirmation ${res.reference} : pas d'email client, envoi ignoré.`);
    return false;
  }

  const v = res.vehicle;
  const vehicleLabel = v ? `${v.brand} ${v.model}` : "Votre véhicule";
  const name = client ? `${client.firstName} ${client.lastName}` : "Client";

  const subject = stripHeaderValue(`Confirmation ${res.reference} — ${SITE_NAME}`);
  const text = [
    `Bonjour ${name},`,
    ``,
    `Votre demande de réservation ${res.reference} a bien été enregistrée. Nous vous contactons rapidement pour la confirmer.`,
    ``,
    reservationText(res),
  ].join("\n");

  const html = layout(subject, `
    <h1 style="margin:0 0 18px;font-size:22px;color:#ffffff;">Bonjour ${escapeHtml(name)}, 👋</h1>
    <p style="margin:0 0 24px;color:#c8c8cf;line-height:1.6;">
      Votre demande de réservation <strong style="color:${EMAIL_BRAND_RED};">${escapeHtml(res.reference)}</strong> a bien été enregistrée.
      Nous vous contactons très vite pour la confirmer.
    </p>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#15151b;border:1px solid ${emailBrandRedAlpha(0.2)};border-radius:12px;padding:0;">
      ${row("Véhicule", `<strong style="color:#fff;">${escapeHtml(vehicleLabel)}</strong>`, true)}
      ${row("Période", `${formatDate(res.startDate)} → ${formatDate(res.endDate)} (${res.days} j)`)}
      ${res.pickupLocation ? row("Prise en charge", res.pickupLocation) : ""}
      ${res.dropoffLocation ? row("Restitution", res.dropoffLocation) : ""}
    </table>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:20px;background:#0a0a0d;border:1px solid ${emailBrandRedAlpha(0.2)};border-radius:12px;">
      ${row("Tarif journalier TTC", formatMAD(res.dailyRate))}
      ${row("Durée", `${res.days} ${res.days > 1 ? "jours" : "jour"}`)}
      ${res.discountPercent === 10 ? row("Remise 10 % (dès 7 jours)", `-${formatMAD(res.discountAmount)}`) : ""}
      ${stripe()}
      ${row("Total TTC à régler à la prise en charge", `<strong style="color:${EMAIL_BRAND_RED};font-size:16px;">${escapeHtml(formatMAD(res.total))}</strong>`, true)}
      ${row("Caution à régler sur place", formatMAD(res.depositAmount))}
    </table>
    <p style="margin:8px 0 0;color:#9a9aa2;font-size:11px;">TVA 20 % incluse</p>

    <p style="margin:28px 0 0;color:#c8c8cf;line-height:1.6;">
      Une question ? Répondez à cet email ou contactez-nous au
      <span dir="ltr"><strong style="color:${EMAIL_BRAND_RED};">+212 661 412759</strong></span>.
    </p>
    <p style="margin:16px 0 0;font-size:13px;color:#9a9aa2;">
      Retrouvez le détail de votre réservation sur ${escapeHtml(SITE_URL)}.
    </p>
  `);

  return sendTransactionalEmail({ to, subject, html, text, logReference: res.reference, logContext: "reservation-confirmation" });
}

function row(label: string, value: unknown, rawValue = false): string {
  const safeLabel = escapeHtml(label);
  const safeValue = rawValue ? String(value ?? "") : escapeHtml(value);
  return `<tr>
    <td style="padding:12px 18px;border-bottom:1px solid ${emailBrandRedAlpha(0.08)};color:#9a9aa2;font-size:13px;white-space:nowrap;">${safeLabel}</td>
    <td style="padding:12px 18px;border-bottom:1px solid ${emailBrandRedAlpha(0.08)};color:#e8e8ee;font-size:14px;text-align:right;">${safeValue}</td>
  </tr>`;
}
function stripe(): string {
  return `<tr><td colspan="2" style="height:10px;padding:0;background:linear-gradient(90deg,transparent,${emailBrandRedAlpha(0.3)},transparent);"></td></tr>`;
}

/** Email de rappel avant le début de la location, envoyé au CLIENT. */
export async function sendReservationReminder(res: PublicReservation): Promise<boolean> {
  const client = res.client;
  const to = client?.email;
  if (!to) return false;
  const v = res.vehicle;
  const vehicleLabel = v ? `${v.brand} ${v.model}` : "votre véhicule";
  const name = client ? `${client.firstName} ${client.lastName}` : "Client";

  const subject = stripHeaderValue(`Rappel — Votre location ${vehicleLabel} le ${formatDateShort(res.startDate)}`);
  const text = [
    `Bonjour ${name},`,
    ``,
    `Votre location ${vehicleLabel} commence le ${formatDate(res.startDate)}.`,
    ``,
    reservationText(res),
  ].join("\n");

  const html = layout(subject, `
    <h1 style="margin:0 0 18px;font-size:22px;color:#ffffff;">Bonjour ${escapeHtml(name)},</h1>
    <p style="margin:0 0 24px;color:#c8c8cf;line-height:1.6;">
      Petite piqûre de rappel : votre location <strong style="color:${EMAIL_BRAND_RED};">${escapeHtml(vehicleLabel)}</strong>
      commence le <strong style="color:#fff;">${escapeHtml(formatDate(res.startDate))}</strong>.
    </p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#15151b;border:1px solid ${emailBrandRedAlpha(0.2)};border-radius:12px;">
      ${row("Référence", res.reference)}
      ${row("Véhicule", vehicleLabel)}
      ${row("Début", formatDate(res.startDate))}
      ${row("Fin", formatDate(res.endDate))}
      ${res.pickupLocation ? row("Prise en charge", res.pickupLocation) : ""}
    </table>
    <p style="margin:28px 0 0;color:#c8c8cf;line-height:1.6;">
      Prenez le temps de vérifier les documents requis (permis, pièce d'identité) avant votre venue.
      Une question ? <span dir="ltr"><strong style="color:${EMAIL_BRAND_RED};">+212 661 412759</strong></span>.
    </p>
  `);

  return sendTransactionalEmail({ to, subject, html, text, logReference: res.reference, logContext: "reservation-reminder" });
}

/**
 * Email envoyé au CLIENT avec le lien sécurisé de signature du contrat.
 * @param res      réservation
 * @param link     URL publique de signature (générée via signatureUrl)
 */
export async function sendContractSigningLink(res: PublicReservation, link: string): Promise<boolean> {
  const client = res.client;
  const to = client?.email;
  if (!to) {
    console.log(`[email] Signature ${res.reference} : pas d'email client, envoi ignoré.`);
    return false;
  }
  const v = res.vehicle;
  const vehicleLabel = v ? `${v.brand} ${v.model}` : "votre véhicule";
  const name = client ? `${client.firstName} ${client.lastName}` : "Client";

  const subject = stripHeaderValue(`Signez votre contrat de location ${res.reference}`);
  const text = [
    `Bonjour ${name},`,
    ``,
    `Votre contrat de location ${vehicleLabel} (référence ${res.reference}) est prêt.`,
    `Cliquez sur le lien ci-dessous pour le consulter et le signer électroniquement :`,
    ``,
    link,
    ``,
    `Période : du ${formatDate(res.startDate)} au ${formatDate(res.endDate)} (${res.days} jour${res.days > 1 ? "s" : ""}).`,
    `Tarif journalier TTC : ${formatMAD(res.dailyRate)}.`,
    ...(res.discountPercent === 10 ? [`Remise 10 % (dès 7 jours) : -${formatMAD(res.discountAmount)}.`] : []),
    `Total TTC à régler à la prise en charge : ${formatMAD(res.total)}.`,
    `TVA 20 % incluse.`,
  ].join("\n");

  const safeLink = escapeHtml(link);
  const html = layout(subject, `
    <h1 style="margin:0 0 18px;font-size:22px;color:#ffffff;">Bonjour ${escapeHtml(name)},</h1>
    <p style="margin:0 0 20px;color:#c8c8cf;line-height:1.6;">
      Votre contrat de location <strong style="color:${EMAIL_BRAND_RED};">${escapeHtml(vehicleLabel)}</strong>
      (référence <strong>${escapeHtml(res.reference)}</strong>) est prêt à être signé.
    </p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#15151b;border:1px solid ${emailBrandRedAlpha(0.2)};border-radius:12px;">
      ${row("Véhicule", `<strong style="color:#fff;">${escapeHtml(vehicleLabel)}</strong>`, true)}
      ${row("Période", `${formatDate(res.startDate)} → ${formatDate(res.endDate)} (${res.days} j)`)}
      ${row("Tarif journalier TTC", formatMAD(res.dailyRate))}
      ${res.discountPercent === 10 ? row("Remise 10 % (dès 7 jours)", `-${formatMAD(res.discountAmount)}`) : ""}
      ${row("Total TTC à régler à la prise en charge", formatMAD(res.total))}
      ${res.pickupLocation ? row("Prise en charge", res.pickupLocation) : ""}
    </table>
    <p style="margin:8px 0 0;color:#9a9aa2;font-size:11px;">TVA 20 % incluse</p>
    <p style="margin:26px 0 0;color:#c8c8cf;line-height:1.6;">
      Vous pouvez signer directement depuis votre téléphone, sans compte ni application.
    </p>
    <p style="margin:22px 0 0;">
      <a href="${safeLink}" style="display:inline-block;padding:14px 28px;background:linear-gradient(135deg,${EMAIL_BRAND_RED},${EMAIL_BRAND_RED_STRONG});color:#ffffff;text-decoration:none;border-radius:999px;font-weight:700;font-size:15px;">
        ✍️ Signer le contrat
      </a>
    </p>
    <p style="margin:20px 0 0;font-size:12px;color:#9a9aa2;">
      Ce lien est personnel et sécurisé. Si vous n'êtes pas à l'origine de cette demande, ignorez cet email.
    </p>
  `);

  return sendTransactionalEmail({ to, subject, html, text, logReference: res.reference, logContext: "contract-signature-link" });
}

export function contactMessageHtml(input: {
  name: string;
  email: string;
  phone?: string;
  subject?: string;
  message: string;
}): string {
  const title = `Nouveau message de contact — ${SITE_NAME}`;
  return layout(title, `
    <h1 style="margin:0 0 18px;font-size:22px;color:#ffffff;">Nouveau message de contact</h1>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#15151b;border:1px solid ${emailBrandRedAlpha(0.2)};border-radius:12px;">
      ${row("Nom", input.name)}
      ${row("Email", input.email)}
      ${input.phone ? row("Téléphone", input.phone) : ""}
      ${input.subject ? row("Sujet", input.subject) : ""}
    </table>
    <div style="margin-top:20px;padding:16px 18px;background:#0a0a0d;border:1px solid ${emailBrandRedAlpha(0.2)};border-radius:12px;">
      <div style="font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#9a9aa2;margin-bottom:8px;">Message</div>
      <div style="color:#e8e8ee;font-size:14px;line-height:1.6;">${nl2brEscaped(input.message)}</div>
    </div>
  `);
}

/** Vérifie si l'email transactionnel est configuré (utile pour logs / health). */
export function isEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY);
}
