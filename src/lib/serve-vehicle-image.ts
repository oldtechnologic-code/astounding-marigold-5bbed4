import { NextResponse } from "next/server";
import { getVehicleImage, getVehicleImageMeta } from "./repo";
import { vehicleImageEtag, vehicleImageVersion } from "./vehicle-image-url";

/**
 * Cache d'une photo dont l'URL porte la version courante : le contenu de
 * CETTE adresse ne change jamais (une nouvelle photo produit une nouvelle
 * version, donc une nouvelle URL). Un an + `immutable` : le navigateur,
 * le CDN et l'optimiseur Next ne redemandent plus rien.
 */
const IMMUTABLE_CACHE = "public, max-age=31536000, s-maxage=31536000, immutable";

/**
 * Version d'URL obsolète (HTML mis en cache avant un changement de photo) :
 * on sert la photo COURANTE — donc jamais d'image périmée — mais sans la
 * figer un an, sinon un cache figerait l'ancienne sous cette adresse.
 */
const STALE_VERSION_CACHE = "public, max-age=60, s-maxage=60, must-revalidate";

/** Véhicule sans photo : rien à cacher, la question se repose à chaque fois. */
const NOT_FOUND_CACHE = "no-store";

/** Photo hébergée hors base (URL http) : redirection courte. */
const REDIRECT_CACHE = "public, max-age=300, s-maxage=300";

/** `If-None-Match` (RFC 9110) : liste, préfixe faible `W/`, joker `*`. */
function ifNoneMatchMatches(header: string | null, etag: string): boolean {
  if (!header) return false;
  return header
    .split(",")
    .map((candidate) => candidate.trim())
    .some((candidate) => candidate === "*" || candidate.replace(/^W\//i, "") === etag);
}

/**
 * Sert la photo binaire d'un véhicule — en DEUX temps, pour ne jamais
 * transférer le blob inutilement.
 *
 *   1. `SELECT "updatedAt", ("imageUrl" IS NOT NULL) WHERE id = $1`
 *      → quelques dizaines d'octets. On en tire l'ETag (`img-<updatedAt ms>`).
 *      Si `If-None-Match` correspond : 304, terminé — la data URL base64
 *      (~557 Ko) n'est jamais lue, ni en base, ni sur le réseau.
 *   2. Sinon seulement, on lit `imageUrl`, on décode le base64 et on sert
 *      l'image avec son Content-Type réel (détecté sur les octets).
 *
 * `version` = version portée par l'URL (`/image/<version>`), absente sur
 * l'ancienne URL `/image`. Elle n'est pas une clé de lecture : elle dit
 * seulement si l'adresse peut être figée un an (`immutable`).
 */
export async function serveVehicleImage(
  id: string,
  req: Request,
  opts: { version?: string } = {}
): Promise<NextResponse> {
  if (!id || id.length > 64) {
    return new NextResponse(null, { status: 400, headers: { "Cache-Control": NOT_FOUND_CACHE } });
  }

  // ---- 1) Métadonnées seules : version, ETag, présence de la photo ----
  const meta = await getVehicleImageMeta(id);
  if (!meta || !meta.hasImage) {
    return new NextResponse(null, { status: 404, headers: { "Cache-Control": NOT_FOUND_CACHE } });
  }

  const etag = vehicleImageEtag(meta.updatedAt);
  // Toutes les pages émettent des URL versionnées : une adresse à jour — et
  // l'ancienne adresse sans version, que plus aucun HTML neuf ne référence —
  // peut être figée un an. Une version OBSOLÈTE, en revanche, ne doit jamais
  // figer la photo courante sous une adresse périmée : cache court.
  const isImmutable =
    !opts.version || opts.version === vehicleImageVersion(meta.updatedAt);
  const cacheControl = isImmutable ? IMMUTABLE_CACHE : STALE_VERSION_CACHE;

  if (ifNoneMatchMatches(req.headers.get("if-none-match"), etag)) {
    return new NextResponse(null, {
      status: 304,
      headers: { ETag: etag, "Cache-Control": cacheControl },
    });
  }

  // ---- 2) Le client n'a pas la photo : seule lecture du blob ----
  const img = await getVehicleImage(id);
  if (!img) {
    return new NextResponse(null, { status: 404, headers: { "Cache-Control": NOT_FOUND_CACHE } });
  }
  if ("redirect" in img) {
    return NextResponse.redirect(img.redirect, {
      status: 302,
      headers: { ETag: etag, "Cache-Control": REDIRECT_CACHE },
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
