import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const roots = ["src/app", "src/components/shell"];
const forbidden = ["__placeholder", "Photo de référence · à remplacer"];
const extensions = new Set([".ts", ".tsx", ".css", ".json"]);

async function scan(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const matches = [];
  for (const entry of entries) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) matches.push(...(await scan(file)));
    else if (extensions.has(path.extname(entry.name))) matches.push(file);
  }
  return matches;
}

const offenders = [];
for (const directory of roots) {
  for (const file of await scan(path.join(root, directory))) {
    const content = await readFile(file, "utf8");
    for (const token of forbidden) {
      if (content.includes(token))
        offenders.push(
          `${path.relative(root, file)} contains ${JSON.stringify(token)}`,
        );
    }
  }
}

if (offenders.length) {
  console.error("Production asset check failed:\n" + offenders.join("\n"));
  process.exitCode = 1;
} else {
  console.log(
    "Production asset check passed: no mockup image placeholders are used by the shell.",
  );
}
