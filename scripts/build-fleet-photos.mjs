#!/usr/bin/env node
/**
 * MANIFESTE PHOTOS DE LA FLOTTE
 * ------------------------------------------------------------
 * Détecte au build les photos déposées dans
 * `public/fleet-real/<identifiant-véhicule>/` et écrit un manifeste
 * statique consommé par le site.
 *
 *   public/fleet-real/seed-vehicle-6/
 *     01-avant.webp
 *     02-profil.webp
 *     03-arriere.webp
 *
 * → src/generated/fleet-photos.ts
 *   export const fleetPhotos = { "seed-vehicle-6": ["01-avant.webp", …] }
 *
 * Ajouter une photo = déposer le fichier et redéployer. Aucun code, aucune
 * base de données, aucune écriture réseau.
 *
 * Ce script est lancé par `npm run dev` et `npm run build` (predev/prebuild).
 * Il ne fait rien d'autre : lecture du dossier `public/`, écriture d'un JSON.
 */
import { readdir, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const SOURCE = path.join(ROOT, "public", "fleet-real");
const TARGET_DIR = path.join(ROOT, "src", "generated");
const TARGET = path.join(TARGET_DIR, "fleet-photos.ts");

/** `01-avant.webp` → rang 1. Tout le reste est ignoré et signalé. */
const NAME = /^(\d{2})-([a-z0-9-]+)\.(webp|avif|jpe?g|png)$/i;

async function main() {
  const manifest = {};
  const warnings = [];
  let dirs = [];

  try {
    const entries = await readdir(SOURCE, { withFileTypes: true });
    dirs = entries.filter((e) => e.isDirectory()).map((e) => e.name);
  } catch {
    // `public/fleet-real/` absent : manifeste vide, comportement historique.
  }

  for (const dir of dirs.sort()) {
    const full = path.join(SOURCE, dir);
    let files = [];
    try {
      files = await readdir(full);
    } catch {
      continue;
    }

    const kept = [];
    for (const file of files) {
      if (file.startsWith(".")) continue;
      const match = NAME.exec(file);
      if (!match) {
        warnings.push(`${dir}/${file} — nom ignoré (attendu : 01-avant.webp)`);
        continue;
      }
      if (!/\.webp$/i.test(file)) {
        warnings.push(`${dir}/${file} — format non WebP (convention : .webp)`);
      }
      kept.push({ file, rank: Number(match[1]), slug: match[2].toLowerCase() });
    }

    if (kept.length === 0) continue;

    kept.sort((a, b) => a.rank - b.rank || a.slug.localeCompare(b.slug));

    const duplicates = kept.filter((item, i) => i > 0 && kept[i - 1].rank === item.rank);
    for (const dup of duplicates) {
      warnings.push(`${dir}/${dup.file} — rang ${dup.rank} déjà pris`);
    }

    // Ordre = ordre d'affichage. La première photo est l'image principale.
    manifest[dir] = kept.map((item) => item.file);
  }

  await mkdir(TARGET_DIR, { recursive: true });
  const body = `/**
 * FICHIER GÉNÉRÉ — ne pas modifier à la main.
 * Source : scripts/build-fleet-photos.mjs (lancé par predev / prebuild).
 * Contenu : public/fleet-real/<identifiant-véhicule>/<NN>-<vue>.<ext>
 */
export const fleetPhotos: Record<string, string[]> = ${JSON.stringify(manifest, null, 2)};
`;
  await writeFile(TARGET, body, "utf8");

  const total = Object.values(manifest).reduce((sum, list) => sum + list.length, 0);
  console.log(
    `[fleet-photos] ${Object.keys(manifest).length} véhicule(s), ${total} photo(s) → src/generated/fleet-photos.ts`,
  );
  for (const warning of warnings) console.warn(`[fleet-photos] ⚠ ${warning}`);
}

await main();
