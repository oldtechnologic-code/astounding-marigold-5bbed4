#!/usr/bin/env node
/**
 * AUDIT — composants qui n'utilisent PAS encore les jetons du système.
 *
 *   node scripts/audit-design-tokens.mjs [--details]
 *
 * LECTURE SEULE : ce script ne corrige rien, il compte. Il parcourt les
 * feuilles de style du site (`src/**\/*.css`) et relève, **en dehors des blocs
 * de jetons** (`@theme` et `:root`, seuls endroits où une valeur littérale est
 * légitime) :
 *
 *   · couleur    — `#rrggbb`, `rgb()`, `rgba()`, `hsl()`, `hsl(from …)` ;
 *   · rayon      — `border-radius` en px (hors 0 et pilule 999px / 50 %) ;
 *   · taille     — `font-size` en px (l'échelle `--fs-*` existe) ;
 *   · espacement — `padding` / `margin` / `gap` en px (hors 0 et filets 1px).
 *
 * Ne sont pas comptés : `var(--…)`, `color-mix(…)`, `transparent`,
 * `currentColor`, `inherit`, `none`, les pourcentages et les `calc()`.
 *
 * Sortie : un tableau par fichier, puis les sélecteurs les plus « hors
 * système ». `--details` imprime chaque déclaration fautive.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = process.cwd();
const withDetails = process.argv.includes("--details");

const FILES = [];
function walk(dir) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) walk(full);
    else if (entry.endsWith(".css")) FILES.push(full);
  }
}
walk(join(ROOT, "src"));

const LITERAL = /(#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\()/;
const ALLOWED = /var\(--|color-mix\(|transparent|currentColor|inherit|none/i;

const COLOUR_PROPS = new Set([
  "color", "background", "background-color", "background-image", "border", "border-color",
  "border-top-color", "border-bottom-color", "border-inline-color", "fill", "stroke",
  "outline-color", "text-decoration-color", "box-shadow", "text-shadow", "caret-color",
  "text-emphasis-color", "outline",
]);
const RADIUS_PROPS = /^(border-radius|border-(top|bottom|start|end)-(left|right|start|end)-radius)$/;
const SPACING_PROPS =
  /^(padding|padding-(block|inline|top|bottom|left|right|start|end)|margin|margin-(block|inline|top|bottom|left|right|start|end)|gap|row-gap|column-gap)$/;

function classify(prop, value) {
  const p = prop.toLowerCase();
  const v = value.trim();
  if (COLOUR_PROPS.has(p) && LITERAL.test(v) && !ALLOWED.test(v)) return "couleur";
  if (RADIUS_PROPS.test(p) && /\d+px/.test(v) && !/var\(--/.test(v) && !/^0(px)?$/.test(v) && !/999px|50%/.test(v)) return "rayon";
  if (p === "font-size" && /\d+px/.test(v) && !/var\(--|clamp\(|calc\(/.test(v)) return "taille";
  if (
    SPACING_PROPS.test(p) &&
    /\d+px/.test(v) &&
    !/var\(--|calc\(|clamp\(/.test(v) &&
    !/(^|\s)0(px)?(\s|$)/.test(v) &&
    !/(^|\s)1px(\s|$)/.test(v)
  )
    return "espacement";
  return null;
}

const report = new Map();
const bySelector = new Map();
const details = [];

for (const file of FILES) {
  const rel = relative(ROOT, file);
  const css = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const stack = [];
  let buf = "";
  let blockText = "";
  let line = 1;

  const flushDecl = (text, sel, at) => {
    const m = text.match(/^\s*([a-zA-Z-]+)\s*:\s*([\s\S]+)$/);
    if (!m) return;
    const kind = classify(m[1], m[2]);
    if (!kind) return;
    if (!report.has(rel)) report.set(rel, { couleur: 0, rayon: 0, taille: 0, espacement: 0, selectors: new Set() });
    const entry = report.get(rel);
    entry[kind] += 1;
    const key = sel || at || "(global)";
    entry.selectors.add(key);
    const selKey = `${rel} → ${key}`;
    if (!bySelector.has(selKey)) bySelector.set(selKey, []);
    bySelector.get(selKey).push(`${m[1]}: ${m[2].trim().replace(/\s+/g, " ").slice(0, 60)}`);
    details.push({ file: rel, line, kind, sel: key, decl: `${m[1]}: ${m[2].trim().replace(/\s+/g, " ").slice(0, 80)}` });
  };

  const innermostSelector = () => {
    for (let i = stack.length - 1; i >= 0; i -= 1) if (stack[i].selector && !stack[i].selector.startsWith("@")) return stack[i].selector;
    const at = stack.filter((b) => b.selector.startsWith("@")).map((b) => b.selector);
    return at.length ? at[at.length - 1] : "(global)";
  };
  const insideTokens = () => stack.some((b) => /^(:root|@theme|html\[)/.test(b.selector));

  for (let i = 0; i < css.length; i += 1) {
    const ch = css[i];
    if (ch === "\n") line += 1;

    if (ch === "{") {
      const selector = buf.replace(/\s+/g, " ").trim();
      stack.push({ selector, token: /^(:root|@theme)\b/.test(selector) });
      buf = "";
      blockText = "";
    } else if (ch === "}") {
      if (buf.trim()) flushDecl(buf, innermostSelector(), stack.at(-1)?.selector);
      buf = "";
      blockText = "";
      stack.pop();
    } else if (ch === ";") {
      if (!insideTokens()) flushDecl(buf, innermostSelector(), stack.at(-1)?.selector);
      buf = "";
    } else {
      buf += ch;
    }
  }
}

const rows = [...report.entries()]
  .map(([file, v]) => ({ file, ...v, total: v.couleur + v.rayon + v.taille + v.espacement }))
  .sort((a, b) => b.total - a.total);

const pad = (s, n) => String(s).padEnd(n);
console.log("\nHORS SYSTÈME — hors blocs de jetons (`@theme`, `:root`) · lecture seule\n");
console.log(pad("feuille", 46) + pad("couleur", 9) + pad("rayon", 7) + pad("taille", 8) + pad("espace", 8) + "total");
console.log("-".repeat(86));
for (const r of rows) {
  console.log(pad(r.file, 46) + pad(r.couleur, 9) + pad(r.rayon, 7) + pad(r.taille, 8) + pad(r.espacement, 8) + r.total);
}
const grand = rows.reduce((n, r) => n + r.total, 0);
console.log("-".repeat(86));
console.log(`${rows.length} feuilles · ${grand} déclarations littérales`);

const worst = [...bySelector.entries()].sort((a, b) => b[1].length - a[1].length).slice(0, withDetails ? 60 : 20);
console.log("\nSélecteurs les plus hors système :");
for (const [sel, decls] of worst) {
  console.log(`  ${String(decls.length).padStart(3)} × ${sel}`);
  if (withDetails) for (const d of decls.slice(0, 8)) console.log(`          ${d}`);
}
if (withDetails) {
  console.log("\nDétail complet :");
  for (const d of details) console.log(`  ${d.file}:${d.line}  [${d.kind}]  ${d.sel}  { ${d.decl} }`);
}
