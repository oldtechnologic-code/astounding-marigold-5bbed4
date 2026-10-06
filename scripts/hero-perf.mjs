#!/usr/bin/env node
/**
 * Mesures de performance du premier écran (environnement headless,
 * réseau local : les valeurs absolues LCP ne remplacent PAS un
 * Lighthouse 4G — elles vérifient QUE le LCP est bien l'image du héros
 * et que le CLS reste nul).
 *
 *   LD_LIBRARY_PATH=/tmp/al2023/lib node scripts/hero-perf.mjs
 */
import chromiumPkg from "@sparticuz/chromium";
import { chromium } from "playwright-core";

const browser = await chromium.launch({
  executablePath: await chromiumPkg.executablePath(),
  args: [...chromiumPkg.args.filter((a) => !a.startsWith("--single-process")), "--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"],
  headless: true,
});
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
await page.addInitScript(() => {
  window.__lcp = 0;
  window.__cls = 0;
  new PerformanceObserver((l) => {
    for (const e of l.getEntries()) window.__lcp = Math.max(window.__lcp, e.startTime);
  }).observe({ type: "largest-contentful-paint", buffered: true });
  new PerformanceObserver((l) => {
    for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value;
  }).observe({ type: "layout-shift", buffered: true });
});
await page.goto("http://127.0.0.1:3000/", { waitUntil: "load" });
await page.waitForTimeout(4000);
const m = await page.evaluate(() => {
  const resources = performance
    .getEntriesByType("resource")
    .filter((r) => /hero-bg-01|fonts\/|manrope|cairo/.test(r.name))
    .map((r) => ({ url: r.name.split("/").slice(-1)[0], kb: Math.round((r.transferSize || r.encodedBodySize || 0) / 1024) }));
  const lcpEntry = performance.getEntriesByType("largest-contentful-paint").at(-1);
  return {
    lcpMs: Math.round(window.__lcp),
    lcpElement: lcpEntry?.element?.tagName + "." + (lcpEntry?.element?.className || "").toString().slice(0, 30),
    cls: +window.__cls.toFixed(4),
    resources,
    domInteractive: Math.round(performance.timing?.domInteractive || 0),
  };
});
console.log(JSON.stringify(m, null, 2));
await browser.close();
