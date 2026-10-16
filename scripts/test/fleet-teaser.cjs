/* Local visual/a11y proof. No production dependency added.
   PLAYWRIGHT_MODULE=/path/to/playwright CHROMIUM=/path/to/chromium node scripts/test/fleet-teaser.cjs */
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const OUT = 'docs/fleet-teaser';
(async () => {
  fs.mkdirSync(`${OUT}/after`, { recursive: true });
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  await page.route(/https:\/\//, route => route.abort());
  const results = [];
  for (const lang of ['fr', 'ar']) {
    await page.goto(`${process.env.BASE_URL || 'http://localhost:3000'}/${lang === 'ar' ? 'ar' : ''}`, { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => document.fonts.ready);
    for (const [width, height] of [[360,800],[390,844],[430,932],[768,1024],[1440,900]]) {
      await page.setViewportSize({ width, height });
      const card = page.locator('.ns-window');
      await card.evaluate(el => el.scrollIntoView({ block: 'center' }));
      await page.waitForTimeout(1200);
      const data = await card.evaluate(el => {
        const box = e => { const r = e.getBoundingClientRect(); return { x:r.x, y:r.y, width:r.width, height:r.height }; };
        const title = el.querySelector('h2'), price = el.querySelector('p'), arrow = el.querySelector('.ns-info__arrow'), img = el.querySelector('img');
        return { viewport: innerWidth, scrollWidth: document.documentElement.scrollWidth,
          card: box(el), title: box(title), price: box(price), arrow: box(arrow),
          titleLineHeight: parseFloat(getComputedStyle(title).lineHeight),
          radius: getComputedStyle(el).borderRadius, font: getComputedStyle(title).fontFamily,
          titleText: title.textContent, text: el.textContent.trim(), href: el.getAttribute('href'),
          interactive: el.querySelectorAll('a,button,input,select,textarea,[tabindex]').length,
          alt: img.alt, src: img.currentSrc, naturalWidth: img.naturalWidth,
          imageTransform: getComputedStyle(img).transform, arrowRotate: getComputedStyle(arrow.firstElementChild).rotate };
      });
      assert.equal(data.scrollWidth, width);
      assert.equal(data.interactive, 0);
      assert.equal(data.alt, '');
      assert.equal(data.radius, '28px');
      assert(data.arrow.width >= 48 && data.arrow.height >= 48);
      assert(data.title.height <= data.titleLineHeight * 2 + 1);
      assert(!data.titleText.endsWith('.'));
      assert.equal(data.href, '/vehicules/peugeot-208');
      await page.screenshot({ path: `${OUT}/after/${lang}-${width}x${height}.png` });
      if (width === 360) {
        await page.addStyleTag({ content: '.ns-info { visibility: hidden !important }' });
        await page.waitForTimeout(200);
        const rects = await card.evaluate(el => Object.fromEntries(['title','price'].map(key => {const r=el.querySelector(key==='title'?'h2':'p').getBoundingClientRect();return [key,{x:r.x,y:r.y,width:r.width,height:r.height}]})));
        fs.writeFileSync(`/tmp/fleet-background-${lang}.json`,JSON.stringify(rects));
        await page.screenshot({ path: `/tmp/fleet-background-${lang}.png` });
        // Explicit removal by matching content avoids touching application CSS.
        await page.evaluate(() => document.querySelectorAll('style').forEach(s => { if(s.textContent === '.ns-info { visibility: hidden !important }') s.remove(); }));
      }
      results.push({ lang, width, height, ...data });
    }
  }
  // Reduced-motion, focus ring, and actual native-link activation from image,
  // info area and keyboard. Destination availability itself depends on the DB.
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const url = page.url();
  let navigations = 0;
  for (const target of ['image','info','keyboard']) {
    if (page.url() !== url) await page.goto(url, {waitUntil:'domcontentloaded'});
    const card = page.locator('.ns-window');
    await card.evaluate(e => e.scrollIntoView({block:'center'}));
    await card.focus();
    const reduced = await card.evaluate(e => ({animation:getComputedStyle(e).animationName,
      transform:getComputedStyle(e).transform, outline:getComputedStyle(e).outlineWidth}));
    assert.equal(reduced.animation, 'none'); assert.equal(reduced.transform, 'none');
    assert.equal(reduced.outline, '2px');
    if (target === 'keyboard') await card.press('Enter');
    else await card.click({position: target === 'image' ? {x:100,y:50} : {x:30,y:230}});
    await page.waitForURL('**/vehicules/peugeot-208');
    navigations++;
  }
  assert.equal(navigations, 3);
  fs.writeFileSync(`${OUT}/checks.json`, JSON.stringify({results,reducedMotion:true,focusRing:true,navigations},null,2));
  await browser.close();
  console.log(`PASS: ${results.length} FR/AR viewports; image/info/Enter navigation; reduced motion; focus ring.`);
})().catch(error => { console.error(error); process.exit(1); });
