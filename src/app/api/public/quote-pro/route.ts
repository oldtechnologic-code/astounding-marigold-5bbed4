import { NextResponse } from "next/server";
import { z } from "zod";
import { EMAIL_BRAND_RED, EMAIL_BRAND_TEXT_ON_DARK, emailBrandRedAlpha, escapeHtml, sendTransactionalEmail } from "@/lib/email";
import { OFFICIAL_BRAND_NAME } from "@/lib/brand";
import { rateLimit, getClientIp } from "@/lib/rate-limit";
import { stripHeaderValue } from "@/lib/security";
import { PHONE_REGEX } from "@/lib/validation";
import { sendAlert } from "@/lib/notify";
import { errorMessage, logEvent } from "@/lib/log";

// ============================================================
// DEMANDE DE DEVIS PRO (section « Solutions Mobilité Pro »)
// Mini-formulaire B2B de la page d'accueil. Les informations sont
// transmises UNIQUEMENT par email à l'adresse de contact de
// l'agence (AGENCY_NOTIFY_EMAIL → NEXT_PUBLIC_CONTACT_EMAIL) :
// AUCUN stockage en base (pas de Supabase) — le stockage pourra
// être ajouté plus tard si besoin.
// Best-effort, comme le reste des emails du site : un échec
// d'envoi n'est jamais remonté au visiteur, il est journalisé.
// ============================================================

const DURATION_LABELS: Record<string, string> = {
  short: "Court terme (jours / semaines)",
  "1-3": "1 à 3 mois",
  "3-12": "3 à 12 mois",
};

/** Nombre de véhicules : champ libre côté client — absent ou vide → undefined. */
const fleetSize = z.preprocess(
  (v) => (v === "" || v === null || v === undefined ? undefined : v),
  z.coerce.number().int().min(1).max(500).optional(),
);

const schema = z
  .object({
    company: z.string().trim().min(2).max(160),
    contactName: z.string().trim().min(2).max(80),
    phone: z.preprocess(
      (v) => (typeof v === "string" && v.trim() === "" ? undefined : v),
      z.string().trim().max(20).regex(PHONE_REGEX, "Téléphone invalide").optional(),
    ),
    email: z.preprocess(
      (v) => (typeof v === "string" && v.trim() === "" ? undefined : v),
      z.string().trim().email().max(254).optional(),
    ),
    fleetSize,
    duration: z.enum(["short", "1-3", "3-12"]),
    message: z.string().trim().max(2000).optional(),
  })
  // Décideurs comme comptables : au moins UN canal de rappel.
  .refine((d) => Boolean(d.phone && d.phone.length >= 6) || Boolean(d.email), {
    message: "Un téléphone ou un email est requis",
  });

function row(label: string, value: string, rawValue = false): string {
  return `<tr>
    <td style="padding:12px 18px;border-bottom:1px solid ${emailBrandRedAlpha(0.08)};color:#9a9aa2;font-size:13px;white-space:nowrap;">${escapeHtml(label)}</td>
    <td style="padding:12px 18px;border-bottom:1px solid ${emailBrandRedAlpha(0.08)};color:#e8e8ee;font-size:14px;text-align:right;">${rawValue ? value : escapeHtml(value)}</td>
  </tr>`;
}

/** Petit gabarit HTML cohérent avec les emails transactionnels du site. */
function quoteHtml(d: z.infer<typeof schema>): string {
  return `<!doctype html>
<html lang="fr">
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /></head>
<body style="margin:0;padding:0;background:#060608;color:#f4f4f6;font-family:Arial,Helvetica,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#060608;">
    <tr>
      <td align="center" style="padding:32px 16px;">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#0d0d11;border:1px solid ${emailBrandRedAlpha(0.25)};border-radius:20px;overflow:hidden;">
          <tr>
            <td style="padding:28px 32px;background:linear-gradient(135deg,#0a0a0d,#15151b);text-align:center;border-bottom:2px solid ${EMAIL_BRAND_RED};">
              <div style="font-size:22px;font-weight:800;letter-spacing:0.3px;color:#ffffff;">${OFFICIAL_BRAND_NAME}</div>
              <div style="font-size:11px;letter-spacing:3px;text-transform:uppercase;color:${EMAIL_BRAND_TEXT_ON_DARK};margin-top:4px;">Nouvelle demande de devis Pro</div>
            </td>
          </tr>
          <tr>
            <td style="padding:36px 32px;">
              <h1 style="margin:0 0 6px;font-size:22px;color:#ffffff;">${escapeHtml(d.company)}</h1>
              <p style="margin:0 0 24px;color:#c8c8cf;line-height:1.6;">Demande envoyée depuis le formulaire « Devis Pro » du site.</p>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#15151b;border:1px solid ${emailBrandRedAlpha(0.2)};border-radius:12px;">
                ${row("Contact", `<strong style="color:#fff;">${escapeHtml(d.contactName)}</strong>`, true)}
                ${d.phone ? row("Téléphone", `<span dir="ltr">${escapeHtml(d.phone)}</span>`, true) : ""}
                ${d.email ? row("Email", `<span dir="ltr">${escapeHtml(d.email)}</span>`, true) : ""}
                ${row("Durée estimée", DURATION_LABELS[d.duration] ?? d.duration)}
                ${d.fleetSize ? row("Nb de véhicules", String(d.fleetSize)) : ""}
              </table>
              ${
                d.message
                  ? `<div style="margin-top:20px;padding:16px 18px;background:#0a0a0d;border:1px solid ${emailBrandRedAlpha(0.2)};border-radius:12px;">
                      <div style="font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#9a9aa2;margin-bottom:8px;">Message</div>
                      <div style="color:#e8e8ee;font-size:14px;line-height:1.6;">${escapeHtml(d.message).replace(/\r?\n/g, "<br />")}</div>
                    </div>`
                  : ""
              }
              ${
                d.email
                  ? `<p style="margin:28px 0 0;color:#c8c8cf;line-height:1.6;">Répondez directement à cet email pour joindre le contact.</p>`
                  : `<p style="margin:28px 0 0;color:#c8c8cf;line-height:1.6;">Le contact n'a laissé qu'un téléphone : rappelez-le directement.</p>`
              }
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function quoteText(d: z.infer<typeof schema>): string {
  return [
    `Nouvelle demande de devis Pro — ${OFFICIAL_BRAND_NAME}`,
    ``,
    `Entreprise : ${d.company}`,
    `Contact : ${d.contactName}`,
    d.phone ? `Téléphone : ${d.phone}` : "",
    d.email ? `Email : ${d.email}` : "",
    `Durée estimée : ${DURATION_LABELS[d.duration] ?? d.duration}`,
    d.fleetSize ? `Nombre de véhicules : ${d.fleetSize}` : "",
    d.message ? `Message : ${d.message}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

export async function POST(req: Request) {
  // Rate limit : 8 requêtes / minute / IP (même garde que /api/public/contact)
  const rl = await rateLimit("quote-pro", getClientIp(req), 8);
  if (!rl.ok) {
    return NextResponse.json(
      { error: "Trop de requêtes. Réessayez dans quelques instants." },
      { status: 429 },
    );
  }

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Requête invalide" }, { status: 400 });
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Champs manquants ou invalides" }, { status: 400 });
  }
  const d = parsed.data;
  const reference = `DEVIS-${new Date().getFullYear()}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;

  // Destinataire : l'adresse de contact déjà utilisée par le site
  // (notifications de réservation), avec le même repli réel que le
  // pied de page. Aucun stockage en base.
  const to =
    process.env.AGENCY_NOTIFY_EMAIL ||
    process.env.NEXT_PUBLIC_CONTACT_EMAIL ||
    "contact@ahmed-red-cars.ma";

  const sent = await sendTransactionalEmail({
    to,
    subject: stripHeaderValue(`Devis Pro — ${d.company}`),
    html: quoteHtml(d),
    text: quoteText(d),
    ...(d.email ? { replyTo: d.email } : {}),
    logReference: reference,
    logContext: "quote-pro",
  });
  if (!sent) {
    // Best-effort : journalisé côté serveur, jamais remonté au visiteur
    // (même philosophie que les confirmations de réservation). Aucune
    // donnée personnelle dans le log (ni société, ni téléphone, ni email).
    console.log(`[quote-pro] Email non envoyé (voir lib/email.ts) — référence ${reference}`);
  }

  try {
    const adminAppUrl = process.env.ADMIN_APP_URL;
    if (adminAppUrl) {
      await sendAlert(
        `Nouvelle demande de devis pro ${reference} sur le site. Ouvrez l'application pour la traiter : ${adminAppUrl}`,
      );
    }
  } catch (e) {
    // L'alerte WhatsApp est best-effort et ne change jamais la réponse métier
    // — l'échec est simplement rendu observable.
    logEvent("NOTIFY_WHATSAPP_FAILED", "warn", {
      reference,
      context: "green-api",
      error: errorMessage(e),
    });
  }

  return NextResponse.json({ ok: true }, { status: 201 });
}
