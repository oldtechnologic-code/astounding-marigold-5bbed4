import { NextResponse } from "next/server";
import { z } from "zod";
import { verifySignatureToken } from "@/lib/signature-token";
import { saveClientSignature, isRepositoryUnavailableError } from "@/lib/repo";
import { rateLimit, getClientIp } from "@/lib/rate-limit";

const PNG_DATA_URL_PREFIX = "data:image/png;base64,";
const MAX_SIGNATURE_BYTES = 300 * 1024;
const MAX_DATA_URL_LENGTH = PNG_DATA_URL_PREFIX.length + Math.ceil((MAX_SIGNATURE_BYTES * 4) / 3) + 8;

const schema = z.object({
  signature: z.string().min(PNG_DATA_URL_PREFIX.length + 12).max(MAX_DATA_URL_LENGTH),
});

function decodeValidPngDataUrl(dataUrl: string): string | null {
  if (!dataUrl.startsWith(PNG_DATA_URL_PREFIX)) return null;
  const b64 = dataUrl.slice(PNG_DATA_URL_PREFIX.length);
  if (!b64 || b64.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(b64)) return null;
  let buf: Buffer;
  try {
    buf = Buffer.from(b64, "base64");
  } catch {
    return null;
  }
  if (buf.length === 0 || buf.length > MAX_SIGNATURE_BYTES) return null;
  const pngMagic = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (buf.length < pngMagic.length || !pngMagic.every((b, i) => buf[i] === b)) return null;
  return dataUrl;
}

// POST /api/public/signature/[token]/sign — Enregistre la signature électronique du client.
export async function POST(
  req: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;

  const rl = await rateLimit(`signature-sign:${getClientIp(req)}:${token.slice(0, 32)}`, 10);
  if (!rl.ok) {
    return NextResponse.json({ error: "Trop de requêtes. Réessayez dans quelques instants." }, { status: 429 });
  }

  let reference: string | null = null;
  try {
    reference = verifySignatureToken(token);
  } catch (e) {
    console.error("[signature:sign] configuration signature invalide", e);
    return NextResponse.json({ error: "Service de signature temporairement indisponible" }, { status: 503 });
  }
  if (!reference) {
    return NextResponse.json({ error: "Lien de signature invalide ou expiré" }, { status: 400 });
  }

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Requête invalide" }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Signature manquante ou invalide" }, { status: 400 });
  }

  const signatureDataUrl = decodeValidPngDataUrl(parsed.data.signature);
  if (!signatureDataUrl) {
    return NextResponse.json({ error: "Signature PNG invalide" }, { status: 400 });
  }

  try {
    const ok = await saveClientSignature(reference, signatureDataUrl);
    if (!ok) {
      return NextResponse.json({ error: "Impossible d'enregistrer la signature" }, { status: 404 });
    }

    return NextResponse.json({ ok: true, reference, signedAt: new Date().toISOString() });
  } catch (e) {
    if (isRepositoryUnavailableError(e)) {
      return NextResponse.json({ error: "Service de signature temporairement indisponible" }, { status: 503 });
    }
    console.error("[signature:sign] erreur inattendue", e);
    return NextResponse.json({ error: "Une erreur technique est survenue." }, { status: 500 });
  }
}
