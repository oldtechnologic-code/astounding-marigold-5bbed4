// Contrôle de complétude des traductions : compare les clés de `fr`
// (référence) avec `en` et `ar` (src/lib/messages*.ts). Aucune dépendance :
// le compilateur TypeScript du projet transpile les dictionnaires en mémoire.
// Usage : node scripts/check-i18n-keys.mjs  (code de sortie 1 si une clé manque)
import { readFileSync } from "node:fs";
import ts from "typescript";

function load(file, deps = {}) {
  const { outputText } = ts.transpileModule(readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  });
  const module = { exports: {} };
  const require = (id) => {
    if (id in deps) return deps[id];
    throw new Error(`Import inattendu : ${id}`);
  };
  new Function("exports", "require", "module", outputText)(module.exports, require, module);
  return module.exports;
}

const enModule = load("src/lib/messages-en.ts");
const { fr, ar, dictionaries } = load("src/lib/messages.ts", { "./messages-en": enModule });
const en = dictionaries.en;

/** Tableaux de segments de texte riche : leur découpage suit la phrase de chaque langue. */
const FREE_LENGTH = new Set(["footer.lead"]);

function compare(ref, other, path, problems) {
  if (FREE_LENGTH.has(path)) {
    if (!Array.isArray(other) || other.length === 0) problems.push(`${path} : tableau vide ou manquant`);
    return;
  }
  if (Array.isArray(ref)) {
    if (!Array.isArray(other)) return problems.push(`${path} : tableau attendu`);
    if (other.length !== ref.length) problems.push(`${path} : ${other.length} élément(s) au lieu de ${ref.length}`);
    ref.forEach((item, i) => compare(item, other[i], `${path}[${i}]`, problems));
    return;
  }
  if (ref && typeof ref === "object") {
    if (!other || typeof other !== "object") return problems.push(`${path} : objet manquant`);
    for (const key of Object.keys(ref)) {
      if (!(key in other)) problems.push(`${path ? `${path}.` : ""}${key} : clé manquante`);
      else compare(ref[key], other[key], path ? `${path}.${key}` : key, problems);
    }
    for (const key of Object.keys(other)) {
      if (!(key in ref)) problems.push(`${path ? `${path}.` : ""}${key} : clé en trop`);
    }
    return;
  }
  if (typeof ref === "string" && ref.trim() && (typeof other !== "string" || !other.trim())) {
    problems.push(`${path} : texte vide`);
  }
}

let failed = false;
for (const [name, dict] of [["en", en], ["ar", ar]]) {
  const problems = [];
  compare(fr, dict, "", problems);
  console.log(`fr → ${name} : ${problems.length} clé(s) manquante(s) ou incomplète(s)`);
  for (const p of problems) console.log(`  - ${p}`);
  if (name === "en" && problems.length) failed = true;
}
process.exit(failed ? 1 : 0);
