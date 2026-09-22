import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { getVehicleImage } from "./repo";

/** 1 jour : l'URL est versionnée, le contenu de CETTE adresse ne change pas. */
const VERSIONED_MAX_AGE = 86_400;

/**
 * Sert la photo binaire d'un véhicule.
 *
 * `versioned` = l'URL contient la version (updatedAt + hash du contenu).
 * Le cache peut alors être long : une photo remplacée dans l'app produit
 * une AUTRE URL, donc ni le navigateur, ni le CDN, ni l'optimiseur Next
 * ne peuvent resservir l'ancienne. L'URL non versionnée (pages déjà en
 * cache) reste courte, sans stale-while-revalidate prolongé.
 */
export async function serveVehicleImage(
  id: string,
  req: Request,
  opts: { versioned: boolean }
): Promise<NextResponse> {
  if (!id || id.length > 64) return new NextResponse(null, { status: 400 });

  const img = await getVehicleImage(id);
  if (!img) {
    return new NextResponse(null, {
      status: 404,
      headers: { "Cache-Control": "no-store" },
    });
  }
  if ("redirect" in img) return NextResponse.redirect(img.redirect, 302);

  const etag = `"${createHash("sha1").update(img.buffer).digest("base64url").slice(0, 27)}"`;
  const cacheControl = opts.versioned
    ? `public, max-age=${VERSIONED_MAX_AGE}, s-maxage=${VERSIONED_MAX_AGE}`
    : "public, max-age=60, s-maxage=60, must-revalidate";

  if (req.headers.get("if-none-match") === etag) {
    return new NextResponse(null, {
      status: 304,
      headers: { ETag: etag, "Cache-Control": cacheControl },
    });
  }

  return new NextResponse(new Uint8Array(img.buffer), {
    status: 200,
    headers: {
      "Content-Type": img.contentType,
      "Content-Length": String(img.buffer.length),
      ETag: etag,
      "Cache-Control": cacheControl,
      "X-Content-Type-Options": "nosniff",
    },
  });
}
