import { NextResponse, type NextRequest } from "next/server";
import { LOCALE_COOKIE } from "@/lib/i18n-routing";

/**
 * LANGUE DANS L'URL (voir src/lib/i18n-routing.ts).
 * - /ar/… et /en/… : servies telles quelles (pages arabes / anglaises).
 * - /fr/… : le français n'a pas de préfixe → redirection permanente vers
 *   l'URL sans préfixe (aucun contenu en double).
 * - URL sans préfixe : réécriture INTERNE vers la langue mémorisée par le
 *   visiteur (cookie `arc_lang`), sinon le français. L'adresse affichée ne
 *   change pas et la langue du navigateur n'est jamais utilisée.
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const first = pathname.split("/")[1];

  if (first === "ar" || first === "en") return NextResponse.next();

  if (first === "fr") {
    const url = request.nextUrl.clone();
    url.pathname = pathname.slice(3) || "/";
    return NextResponse.redirect(url, 308);
  }

  const saved = request.cookies.get(LOCALE_COOKIE)?.value;
  const locale = saved === "ar" || saved === "en" ? saved : "fr";
  const url = request.nextUrl.clone();
  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  return NextResponse.rewrite(url);
}

export const config = {
  // Pages uniquement : ni API, ni ressources Next, ni routes Vercel (Analytics,
  // Speed Insights), ni fichiers (sitemap.xml, robots.txt, icônes, images…).
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
