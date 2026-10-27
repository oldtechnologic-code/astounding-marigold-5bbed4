import { NextResponse } from "next/server";
import { z } from "zod";
import { createNotification } from "@/lib/notifications";
import { rateLimit, getClientIp } from "@/lib/rate-limit";
import { sendTransactionalEmail } from "@/lib/email";
import { stripHeaderValue } from "@/lib/security";
import { PHONE_REGEX } from "@/lib/validation";
import { errorMessage, logEvent } from "@/lib/log";

/**
 * Demande de chauffeur — même mécanisme que /api/public/contact :
 * validation zod, limite de débit, honeypot, notification in-app + e-mail
 * transactionnel via le fournisseur déjà configuré. Aucun secret ici :
 * les clés restent côté serveur (variables d'environnement).
 *
 * Variables d'environnement utilisées :
 *   AGENCY_NOTIFY_EMAIL  destinataire de la demande (sinon : log + warning)
 *   ADMIN_APP_URL        alerte WhatsApp optionnelle (best-effort)
 */

const emptyToUndefined = (v: unknown) =>
  typeof v === "string" && v.trim() === "" ? undefined : v;

const schema = z.object({
  service: z.enum(["transfert", "dispo", "circuit"]),
  date: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "Date invalide"),
  time: z.string().trim().regex(/^\d{2}:\d{2}$/, "Heure invalide"),
  pickup: z.string().trim().min(2).max(120),
  destination: z.string().trim().min(2).max(240),
  duration: z.preprocess(emptyToUndefined, z.string().trim().max(20).optional()),
  days: z.preprocess(emptyToUndefined, z.string().trim().max(4).optional()),
  passengers: z.number().int().min(1).max(8),
  bags: z.number().int().min(0).max(12),
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().max(24).regex(PHONE_REGEX, "Téléphone invalide"),
  email: z.preprocess(emptyToUndefined, z.string().trim().email().max(254).optional()),
  replyLang: z.enum(["fr", "ar", "en"]).default("fr"),
  message: z.preprocess(emptyToUndefined, z.string().trim().max(1000).optional()),
  consent: z.boolean(),
  locale: z.enum(["fr", "ar", "en"]).default("fr"),
  website: z.string().trim().max(200).optional().default(""),
});

const LABELS: Record<string, Record<string, string>> = {
  fr: {
    service: "Service",
    transfert: "Transfert",
    dispo: "À disposition",
    circuit: "Circuit",
    date: "Date",
    time: "Heure",
    pickup: "Prise en charge",
    destination: "Destination / itinéraire",
    duration: "Durée",
    passengers: "Passagers",
    bags: "Bagages",
    name: "Nom",
    phone: "Téléphone / WhatsApp",
    email: "E-mail",
    replyLang: "Langue de réponse",
    message: "Message",
  },
  en: {
    service: "Service",
    transfert: "Transfer",
    dispo: "At disposal",
    circuit: "Tour",
    date: "Date",
    time: "Time",
    pickup: "Pick-up",
    destination: "Destination / itinerary",
    duration: "Duration",
    passengers: "Passengers",
    bags: "Luggage",
    name: "Name",
    phone: "Phone / WhatsApp",
    email: "Email",
    replyLang: "Reply language",
    message: "Message",
  },
  ar: {
    service: "الخدمة",
    transfert: "تنقل",
    dispo: "رهن الإشارة",
    circuit: "رحلة",
    date: "التاريخ",
    time: "الوقت",
    pickup: "نقطة الانطلاق",
    destination: "الوجهة",
    duration: "المدة",
    passengers: "الركاب",
    bags: "الأمتعة",
    name: "الاسم",
    phone: "الهاتف",
    email: "البريد الإلكتروني",
    replyLang: "لغة الرد",
    message: "ملاحظات",
  },
};

const escape = (v: string) =>
  v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function rows(d: z.infer<typeof schema>): [string, string][] {
  const l = LABELS[d.locale] ?? LABELS.fr;
  const duration =
    d.duration === undefined
      ? ""
      : d.duration === "2"
        ? `${d.days ?? ""} ${d.locale === "ar" ? "أيام" : d.locale === "en" ? "days" : "jours"}`
        : (["Demi-journée", "Journée", "Plusieurs jours"][Number(d.duration)] ?? d.duration);
  const pairs: [string, string][] = [
    [l.service, l[d.service] ?? d.service],
    [l.date, `${d.date} ${d.time}`],
    [l.pickup, d.pickup],
    [l.destination, d.destination],
    [l.passengers, String(d.passengers)],
    [l.bags, String(d.bags)],
    [l.name, d.name],
    [l.phone, d.phone],
    [l.replyLang, d.replyLang.toUpperCase()],
  ];
  if (duration) pairs.splice(4, 0, [l.duration, duration]);
  if (d.email) pairs.push([l.email, d.email]);
  if (d.message) pairs.push([l.message, d.message]);
  return pairs;
}

function html(d: z.infer<typeof schema>, reference: string): string {
  const body = rows(d)
    .map(
      ([k, v]) =>
        `<tr><td style="padding:6px 12px;color:hsl(0 0% 42%);font-size:13px">${escape(k)}</td><td style="padding:6px 12px;font-size:14px">${escape(v)}</td></tr>`,
    )
    .join("");
  return `<div style="font-family:system-ui,sans-serif;max-width:560px"><h2 style="font-size:18px;margin:0 0 4px">Demande de chauffeur ${escape(reference)}</h2><table style="border-collapse:collapse;width:100%">${body}</table></div>`;
}

export async function POST(req: Request) {
  const rl = await rateLimit("chauffeur", getClientIp(req), 5);
  if (!rl.ok) {
    return NextResponse.json({ error: "Trop de requêtes. Réessayez dans quelques instants." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Requête invalide" }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success || !parsed.data.consent) {
    return NextResponse.json({ error: "Champs manquants ou invalides" }, { status: 400 });
  }
  const d = parsed.data;

  // Honeypot : réponse neutre, rien n'est stocké ni envoyé.
  if (d.website) return NextResponse.json({ ok: true }, { status: 202 });

  const reference = `CHAUFFEUR-${new Date().getFullYear()}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
  const text = rows(d)
    .map(([k, v]) => `${k} : ${v}`)
    .join("\n");

  const inAppOk = await createNotification({
    type: "chauffeur",
    title: "Nouvelle demande de chauffeur",
    message: `${d.name} (${d.phone}) — ${d.service} ${d.date} ${d.time} : ${d.pickup} → ${d.destination}`,
    reference,
  });

  let emailOk = false;
  const to = process.env.AGENCY_NOTIFY_EMAIL;
  if (to) {
    emailOk = await sendTransactionalEmail({
      to,
      subject: stripHeaderValue(`Chauffeur ${reference} — ${d.pickup} → ${d.destination}`),
      html: html(d, reference),
      text: `Nouvelle demande de chauffeur ${reference}\n\n${text}`,
      replyTo: d.email,
      logReference: reference,
      logContext: "chauffeur",
    });
  } else {
    console.warn("[chauffeur] AGENCY_NOTIFY_EMAIL non défini — e-mail non envoyé");
  }

  if (!inAppOk && !emailOk) {
    logEvent("CHAUFFEUR_NOTIFY_FAILED", "warn", { reference, context: "chauffeur" });
    return NextResponse.json(
      { error: "Service temporairement indisponible. Réessayez dans quelques minutes." },
      { status: 503 },
    );
  }

  try {
    const adminAppUrl = process.env.ADMIN_APP_URL;
    if (adminAppUrl) {
      const { sendAlert } = await import("@/lib/notify");
      await sendAlert(
        `Nouvelle demande chauffeur ${reference} : ${adminAppUrl}`,
      );
    }
  } catch (e) {
    logEvent("NOTIFY_WHATSAPP_FAILED", "warn", {
      reference,
      context: "green-api",
      error: errorMessage(e),
    });
  }

  return NextResponse.json({ ok: true, reference }, { status: 201 });
}
