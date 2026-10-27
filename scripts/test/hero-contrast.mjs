/* Contraste du texte de la zone d'action sur la photo (WCAG AA). */
import sharp from "sharp";
import chromium from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";
import { ensureChromium } from "./fleet-carousel-harness.mjs";

const { bin, libs } = await ensureChromium();
const browser = await puppeteer.launch({
  executablePath: bin,
  args: [...chromium.args, "--no-sandbox", "--disable-dev-shm-usage"],
  headless: true,
  env: { ...process.env, LD_LIBRARY_PATH: libs },
});

const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
const over = (fg, a, bg) => fg.map((c, i) => a * c + (1 - a) * bg[i]);

for (const vp of [{ w: 360, h: 800 }, { w: 390, h: 844 }, { w: 768, h: 1024 }, { w: 1280, h: 900 }]) {
  for (const lang of ["fr", "ar"]) {
    const page = await browser.newPage();
    await page.setViewport({ width: vp.w, height: vp.h, deviceScaleFactor: 1 });
    await page.goto(`http://127.0.0.1:3000/${lang}`, { waitUntil: "networkidle2", timeout: 90000 });
    await page.waitForSelector('.hero-slide[data-active="true"] .hero-slide__cta, .hero-slide[data-active="true"] .hbb-mobile');
    await new Promise((r) => setTimeout(r, 2000));
    const zones = await page.evaluate(() => {
      const slide = document.querySelector('.hero-slide[data-active="true"]');
      const pick = (sel) => {
        const el = slide.querySelector(sel);
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
      };
      return {
        facts: pick(".hero-slide__facts"),
        link: pick(".hero-slide__link"),
        wa: pick(".hero-slide__whatsapp"),
      };
    });
    // masque le texte : on mesure le FOND (photo + voile) sous chaque zone
    await page.evaluate(() => {
      const slide = document.querySelector('.hero-slide[data-active="true"]');
      [".hero-slide__facts", ".hero-slide__link", ".hero-slide__whatsapp"].forEach((s) => {
        const el = slide.querySelector(s);
        if (el) {
          el.dataset.cprobe = "1";
          el.style.visibility = "hidden";
        }
      });
    });
    await new Promise((r) => setTimeout(r, 300));
    const buf = await page.screenshot({ clip: { x: 0, y: 0, width: vp.w, height: Math.min(vp.h, 1200) } });
    const img = sharp(buf);
    const out = [];
    for (const [name, z, alpha] of [
      ["ligne de réassurance", zones.facts, 0.85],
      ["Voir la flotte", zones.link, 1],
      ["glyphe WhatsApp", zones.wa, 0.92],
    ]) {
      if (!z || z.w < 2 || z.h < 2) continue;
      const { data, info } = await img
        .clone()
        .extract({ left: Math.max(0, z.x), top: Math.max(0, z.y), width: Math.min(z.w, vp.w - z.x), height: Math.min(z.h, Math.max(1, Math.min(vp.h, 1200) - z.y)) })
        .raw()
        .toBuffer({ resolveWithObject: true });
      const px = [];
      let worst = null, worstL = -1;
      for (let i = 0; i < data.length; i += info.channels) {
        const rgb = [data[i], data[i + 1], data[i + 2]];
        px.push(rgb);
        const l = lum(rgb);
        if (l > worstL) { worstL = l; worst = rgb; }
      }
      const mean = [0, 1, 2].map((k) => Math.round(px.reduce((a, p) => a + p[k], 0) / px.length));
      const fgMean = over([255, 255, 255], alpha, mean);
      const fgWorst = over([255, 255, 255], alpha, worst);
      out.push(
        `${name}: fond moyen rgb(${mean}) → ${ratio(fgMean, mean).toFixed(2)}:1 · pire pixel rgb(${worst}) → ${ratio(fgWorst, worst).toFixed(2)}:1`,
      );
    }
    console.log(`\n${lang}-${vp.w}x${vp.h}\n  ${out.join("\n  ")}`);
    await page.close();
  }
}
await browser.close();
