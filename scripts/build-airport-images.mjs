#!/usr/bin/env node
/**
 * Script one-shot de génération des visuels « Arrivée aéroport » :
 *   node scripts/build-airport-images.mjs
 *
 * Lit les originaux depuis /assets-src, redimensionne à 1600 px de large max
 * SANS agrandir les images plus petites (1024 px, 1200 px, 736 px conservés),
 * supprime les métadonnées EXIF, encode en WebP qualité 78 (< 250 Ko) vers
 * /public/airport/{rba-1,rba-2,cmn-1,cmn-2}.webp et génère un blurDataURL 20 px
 * par image.
 */
import { mkdir, stat } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";

const ROOT = process.cwd();
const SRC_DIR = join(ROOT, "assets-src");
const OUT_DIR = join(ROOT, "public", "airport");
const MAX_WIDTH = 1600;
const WEBP_QUALITY = 78;
const BLUR_WIDTH = 20;
const MAX_BYTES = 250 * 1024;

const FILES = ["rba-1", "rba-2", "cmn-1", "cmn-2"];

await mkdir(OUT_DIR, { recursive: true });

const manifest = {};

for (const name of FILES) {
  const inputPath = join(SRC_DIR, `${name}.webp`);
  const outputPath = join(OUT_DIR, `${name}.webp`);

  const info = await sharp(inputPath)
    .rotate()
    .resize({ width: MAX_WIDTH, withoutEnlargement: true })
    .webp({ quality: WEBP_QUALITY, effort: 6 })
    .toFile(outputPath);

  const { size } = await stat(outputPath);
  if (size >= MAX_BYTES) {
    throw new Error(`${name}.webp dépasse 250 Ko (${(size / 1024).toFixed(1)} Ko)`);
  }

  const blurBuffer = await sharp(inputPath)
    .rotate()
    .resize({ width: BLUR_WIDTH, withoutEnlargement: true })
    .webp({ quality: 50, effort: 6 })
    .toBuffer();

  manifest[name] = {
    src: `/airport/${name}.webp`,
    width: info.width,
    height: info.height,
    kb: Number((size / 1024).toFixed(1)),
    blurDataURL: `data:image/webp;base64,${blurBuffer.toString("base64")}`,
  };
}

console.log(JSON.stringify(manifest, null, 2));
