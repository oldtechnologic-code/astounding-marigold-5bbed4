/**
 * CRAWL DU SITEMAP — aucune 404 nouvelle.
 *
 *   node scripts/test/sitemap-crawl.mjs --out /tmp/apres.json
 *   node scripts/test/sitemap-crawl.mjs --out /tmp/avant.json --compare /tmp/apres.json
 *
 * Récupère /sitemap.xml, demande chaque <loc> et consigne le statut HTTP.
 * Avec `--compare`, signale les URL qui passent à 404 (ou disparaissent)
 * par rapport au fichier de référence.
 */

import { readFileSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";

const { values: args } = parseArgs({
  options: {
    base: { type: "string" },
    out: { type: "string" },
    compare: { type: "string" },
    limit: { type: "string" },
  },
});

const BASE = args.base ?? process.env.BASE_URL ?? "http://127.0.0.1:3000";
const OUT = args.out ?? "/tmp/sitemap-crawl.json";
const LIMIT = Number(args.limit ?? 0);

const xml = await fetch(`${BASE}/sitemap.xml`).then((r) => r.text());
const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)]
  .map((m) => m[1].trim())
  .filter((u) => u.startsWith("http"));
const list = LIMIT > 0 ? urls.slice(0, LIMIT) : urls;

const results = {};
let done = 0;
for (const url of list) {
  const target = url.startsWith(BASE) ? url : new URL(url).pathname;
  const full = url.startsWith("http") ? url : `${BASE}${url}`;
  try {
    const response = await fetch(full, { redirect: "follow" });
    results[target] = response.status;
  } catch (error) {
    results[target] = `ERR ${String(error).slice(0, 60)}`;
  }
  done += 1;
  if (done % 10 === 0) process.stdout.write(`  ${done}/${list.length}\r`);
}

writeFileSync(OUT, JSON.stringify({ base: BASE, count: list.length, results }, null, 2));

const statuses = Object.values(results);
const notOk = Object.entries(results).filter(([, s]) => s !== 200);
console.log(`\n${list.length} URL du sitemap · ${statuses.filter((s) => s === 200).length} en 200`);
if (notOk.length > 0) {
  console.log("Statuts non-200 :");
  for (const [url, status] of notOk) console.log(`  ${status} ${url}`);
}

if (args.compare) {
  const before = JSON.parse(readFileSync(args.compare, "utf8")).results;
  const after = results;
  const regressions = [];
  for (const [url, status] of Object.entries(before)) {
    const now = after[url];
    if (now === undefined) regressions.push(`${url} : disparue (${status} → absente)`);
    else if (status !== now) regressions.push(`${url} : ${status} → ${now}`);
  }
  const newOnes = Object.keys(after).filter((u) => before[u] === undefined);
  console.log(
    regressions.length === 0
      ? `\n✅ 0 régression : aucune nouvelle 404 (${newOnes.length} URL nouvelle(s), toutes en ${newOnes.length ? after[newOnes[0]] : "—"})`
      : `\n❌ ${regressions.length} écart(s) :\n  ${regressions.join("\n  ")}`,
  );
  process.exit(regressions.length === 0 ? 0 : 1);
}
