import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const source = path.join(root, "assets/source/roadtrip-suv.jpg");
const output = path.join(root, "public/images/roadtrip-suv");
const requestedWidths = [640, 960, 1440, 2000];

await mkdir(output, { recursive: true });
const input = await readFile(source);
const metadata = await sharp(input).metadata();
if (!metadata.width || !metadata.height)
  throw new Error("Could not read supplied image dimensions.");

const actualWidths = [
  ...new Set(requestedWidths.map((width) => Math.min(width, metadata.width))),
];
const variants = [];
for (const width of actualWidths) {
  for (const format of ["avif", "webp"]) {
    const file = `roadtrip-suv-${width}.${format}`;
    const pipeline = sharp(input)
      .rotate()
      .resize({ width, withoutEnlargement: true });
    if (format === "avif")
      await pipeline
        .avif({ quality: 72, effort: 5 })
        .toFile(path.join(output, file));
    else
      await pipeline
        .webp({ quality: 82, effort: 5 })
        .toFile(path.join(output, file));
    variants.push({ width, format, src: `/images/roadtrip-suv/${file}` });
  }
}

const blur = await sharp(input)
  .rotate()
  .resize({ width: 24, withoutEnlargement: true })
  .jpeg({ quality: 34 })
  .toBuffer();
const manifest = {
  source: "assets/source/roadtrip-suv.jpg",
  sourceDimensions: { width: metadata.width, height: metadata.height },
  variants,
  blurDataURL: `data:image/jpeg;base64,${blur.toString("base64")}`,
  note: "Supplied general-use image; not identified as a fleet vehicle. No upscaled variants are generated.",
};
await writeFile(
  path.join(output, "manifest.json"),
  `${JSON.stringify(manifest, null, 2)}\n`,
);
console.log(
  `Built ${variants.length} non-upscaled image variants from ${metadata.width}×${metadata.height}.`,
);
