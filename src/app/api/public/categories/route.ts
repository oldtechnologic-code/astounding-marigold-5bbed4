import { NextResponse } from "next/server";
import { getCategories, isRepositoryUnavailableError } from "@/lib/repo";

/** GET /api/public/categories — catégories & tarifs (lecture seule, même base). */
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const categories = await getCategories();
    return NextResponse.json(categories, {
      headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" },
    });
  } catch (e) {
    if (isRepositoryUnavailableError(e)) {
      return NextResponse.json({ error: "Service catégories temporairement indisponible" }, { status: 503 });
    }
    console.error("[categories] erreur inattendue", e);
    return NextResponse.json({ error: "Une erreur technique est survenue." }, { status: 500 });
  }
}
