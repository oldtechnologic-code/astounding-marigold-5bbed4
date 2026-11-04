import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { timingSafeEqualString } from "@/lib/security";
import { LOCALES } from "@/lib/i18n-routing";

/**
 * POST /api/revalidate?secret=...
 * Invalidation immédiate du cache ISR (appelée par l'application de gestion
 * après création/modification/suppression d'un véhicule ou d'une catégorie).
 */
export async function POST(req: Request) {
  const url = new URL(req.url);
  const secret = url.searchParams.get("secret") || req.headers.get("x-revalidate-secret");
  const expected = process.env.REVALIDATE_SECRET;
  if (!expected || !timingSafeEqualString(secret, expected)) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }
  const paths = ["/", "/vehicules", "/contact", "/sitemap.xml"];
  // Une page en cache par langue (routes /[lang]/… — voir src/middleware.ts).
  for (const lang of LOCALES) {
    for (const p of ["", "/vehicules", "/contact"]) revalidatePath(`/${lang}${p}`);
  }
  revalidatePath("/sitemap.xml");
  revalidatePath("/[lang]/vehicules/[slug]", "page");
  revalidatePath("/[lang]/reservation/[slug]", "page");
  return NextResponse.json({ ok: true, revalidated: paths, at: new Date().toISOString() });
}
