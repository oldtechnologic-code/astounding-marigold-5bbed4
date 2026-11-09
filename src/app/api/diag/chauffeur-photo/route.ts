import { NextResponse } from "next/server";
import { promises as fs } from "node:fs";
import { join } from "node:path";
import { CHAUFFEUR_MEDIA } from "@/data/chauffeur";

/**
 * DIAGNOSTIC TEMPORAIRE — « la photo du chauffeur ne s'affiche pas ».
 * ------------------------------------------------------------------
 * `GET /api/diag/chauffeur-photo` répond en JSON avec tout ce qui peut
 * faire échouer l'affichage, pour distinguer un 404 (fichier absent du
 * déploiement) d'un 400 (l'optimiseur refuse ou ne peut pas décoder).
 *
 * Ne modifie rien, ne lit aucune donnée personnelle. À supprimer une fois
 * le diagnostic fait (voir la note de la PR).
 */
export const dynamic = "force-dynamic";

const CANDIDATES = [
  CHAUFFEUR_MEDIA.homeBanner,
  CHAUFFEUR_MEDIA.fallback,
  "/images/hero-1-1080.webp", // témoin : image du hero, réputée fonctionner
];

async function inspect(pathname: string) {
  const filePath = join(process.cwd(), "public", pathname.replace(/^\//, ""));
  try {
    const stat = await fs.stat(filePath);
    const head = Buffer.alloc(16);
    const handle = await fs.open(filePath, "r");
    try {
      await handle.read(head, 0, 16, 0);
    } finally {
      await handle.close();
    }
    return {
      path: pathname,
      found: true,
      bytes: stat.size,
      modified: stat.mtime.toISOString(),
      signature: head.toString("hex"),
      // WEBP : « RIFF….WEBP » ; JPEG : « ffd8ff »
      looksLikeImage: /^52494646.{8}(57454250|575046)/i.test(head.toString("hex")) ||
        head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff,
    };
  } catch (error) {
    return {
      path: pathname,
      found: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

async function probeOptimizer(origin: string, pathname: string, width: number) {
  const url = new URL(
    `/_next/image?url=${encodeURIComponent(pathname)}&w=${width}&q=82`,
    origin,
  );
  try {
    const response = await fetch(url, {
      headers: { Accept: "image/avif,image/webp,*/*" },
      cache: "no-store",
    });
    const body = await response.arrayBuffer();
    return {
      url: url.pathname + url.search,
      status: response.status,
      contentType: response.headers.get("content-type"),
      bytes: body.byteLength,
      ok: response.ok && body.byteLength > 0,
    };
  } catch (error) {
    return {
      url: url.pathname + url.search,
      status: 0,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

async function sharpStatus() {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const sharp = (await import("sharp" as any)) as any;
    const instance = sharp.default ?? sharp;
    return {
      available: true,
      version: instance.versions?.sharp ?? null,
      // libheif < 1.23.2 : Next désactive le décodage AVIF (voir canDecodeAvif).
      heif: instance.versions?.heif ?? null,
      webp: instance.versions?.webp ?? null,
    };
  } catch (error) {
    return {
      available: false,
      error: error instanceof Error ? error.message : String(error),
      hint:
        "sharp absent : l'optimiseur Next renvoie 400 (« internal image response is empty »).",
    };
  }
}

export async function GET(request: Request) {
  const origin = new URL(request.url).origin;
  const files = await Promise.all(CANDIDATES.map(inspect));
  const optimizations = await Promise.all(
    CANDIDATES.flatMap((pathname) =>
      [640, 1080].map((w) => probeOptimizer(origin, pathname, w)),
    ),
  );
  const main = optimizations[0];

  return NextResponse.json(
    {
      node: process.version,
      vercelEnv: process.env.VERCEL_ENV ?? null,
      deployment: process.env.VERCEL_URL ?? null,
      files,
      sharp: await sharpStatus(),
      optimizations,
      verdict:
        files[0]?.found === false
          ? "FICHIER ABSENT du déploiement → 404 : la photo n'a pas été incluse dans le build."
          : main?.status === 0
            ? "Sonde interne impossible (fetch bloqué vers l'origine) : ouvrir à la main /_next/image?url=%2Fimages%2Fchauffeur-banner.webp&w=1080&q=82 et lire le code HTTP."
            : main?.ok === false
              ? "Fichier présent mais optimiseur en échec → 400 : vérifier sharp et ses versions (champ `sharp`)."
              : "Fichier et optimiseur OK : le problème vient du navigateur ou d'un cache intermédiaire (vider le cache / Vercel → Redeploy avec « Clear build cache »).",
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
