import { NextResponse } from "next/server";
import { z } from "zod";
import { createNotification } from "@/lib/notifications";
import { rateLimit, getClientIp } from "@/lib/rate-limit";
import { contactMessageHtml, sendTransactionalEmail } from "@/lib/email";
import { stripHeaderValue } from "@/lib/security";
import { PHONE_REGEX } from "@/lib/validation";
import { sendAlert } from "@/lib/notify";
import { errorMessage, logEvent } from "@/lib/log";

const emptyToUndefined = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);

const schema = z.object({
  name: z.string().trim().min(1).max(80),
  email: z.string().trim().email().max(254),
  phone: z.preprocess(emptyToUndefined, z.string().trim().max(20).regex(PHONE_REGEX, "Téléphone invalide").optional()),
  subject: z.preprocess(emptyToUndefined, z.string().trim().max(160).optional()),
  message: z.string().trim().min(1).max(2000),
  website: z.string().trim().max(200).optional().default(""),
});

export async function POST(req: Request) {
  // Rate limit : 8 requêtes / minute / IP, avant traitement du contenu.
  const rl = await rateLimit("contact", getClientIp(req), 8);
  if (!rl.ok) {
    return NextResponse.json({ error: "Trop de requêtes. Réessayez dans quelques instants." }, { status: 429 });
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

  // Honeypot : accepter silencieusement et ne rien stocker/envoyer.
  if (d.website) {
    return NextResponse.json({ ok: true }, { status: 202 });
  }

  const reference = `CONTACT-${new Date().getFullYear()}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
  const notificationOk = await createNotification({
    type: "contact",
    title: "Nouveau message de contact",
    message: `${d.name} (${d.email}${d.phone ? ` / ${d.phone}` : ""}) : ${d.message}`,
    reference,
  });

  let emailOk = false;
  const to = process.env.AGENCY_NOTIFY_EMAIL;
  if (to) {
    emailOk = await sendTransactionalEmail({
      to,
      subject: stripHeaderValue(`Contact — ${d.subject || d.name}`),
      html: contactMessageHtml(d),
      text: [
        "Nouveau message de contact",
        "",
        `Nom : ${d.name}`,
        `Email : ${d.email}`,
        d.phone ? `Téléphone : ${d.phone}` : "",
        d.subject ? `Sujet : ${d.subject}` : "",
        "",
        d.message,
      ].filter(Boolean).join("\n"),
      replyTo: d.email,
      logReference: reference,
      logContext: "contact",
    });
  } else {
    console.warn("[contact] AGENCY_NOTIFY_EMAIL non défini — email de contact non envoyé");
  }

  if (!notificationOk && !emailOk) {
    return NextResponse.json(
      { error: "Service de contact temporairement indisponible. Réessayez dans quelques minutes." },
      { status: 503 }
    );
  }

  try {
    const adminAppUrl = process.env.ADMIN_APP_URL;
    if (adminAppUrl) {
      await sendAlert(
        `Nouveau message de contact ${reference} sur le site. Ouvrez l'application pour le traiter : ${adminAppUrl}`,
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
