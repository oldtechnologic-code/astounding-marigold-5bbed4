import chromiumPkg from '@sparticuz/chromium';
import { chromium } from 'playwright-core';

const exec = await chromiumPkg.executablePath();
const browser = await chromium.launch({ executablePath: exec, args: [...chromiumPkg.args, '--no-sandbox', '--disable-dev-shm-usage'], headless: true });
const page = await browser.newPage();
await page.goto('http://127.0.0.1:8899/robots.txt');
const out = await page.evaluate(async () => {
  const faces = [
    ['Manrope', 'http://127.0.0.1:8899/fonts/manrope-latin-wght-normal.woff2'],
    ['CairoAr', 'http://127.0.0.1:8899/fonts/cairo-arabic-wght-normal.woff2'],
    ['CairoLat', 'http://127.0.0.1:8899/fonts/cairo-latin-wght-normal.woff2'],
  ];
  for (const [fam, url] of faces) {
    const f = new FontFace(fam, `url(${url})`, { weight: '200 800' });
    await f.load();
    document.fonts.add(f);
  }
  await document.fonts.ready;
  const c = document.createElement('canvas').getContext('2d');
  const measure = (family, sample) => {
    c.font = `700 100px "${family}"`;
    const m = c.measureText(sample);
    return {
      xh: m.actualBoundingBoxAscent,
      asc: m.fontBoundingBoxAscent,
      desc: m.fontBoundingBoxDescent,
    };
  };
  return {
    manrope: measure('Manrope', 'x'),
    cairoAr: measure('CairoAr', '\u0645'),
    cairoLat: measure('CairoLat', 'x'),
    arial: measure('Arial', 'x'),
    arialAr: measure('Arial', '\u0645'),
  };
});
console.log(JSON.stringify(out, null, 2));
await browser.close();
