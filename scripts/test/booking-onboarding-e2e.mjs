/** UI regression checks. Uses the repository's existing optional browser harness.
 * DEMO_MODE=true npm run dev -- --hostname 0.0.0.0
 * node scripts/test/booking-onboarding-e2e.mjs
 * No production dependency is required by this test.
 */
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { launchBrowser, newPage, BASE_URL } from './fleet-carousel-harness.mjs';

const browser = await launchBrowser();
const root = '#reservation';
const next = '.booking-onboarding__next';
const back = '.booking-onboarding__back';
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
await mkdir('design-proofs/booking', { recursive: true });
try {
  for (const [width, rtl] of [[390, false], [390, true], [1280, false], [1280, true], [320, false]]) {
    const page = await newPage(browser, { width, height: 900, rtl, reducedMotion: true });
    // Browser pages share cookies. Explicitly reset both stores per locale.
    await page.evaluateOnNewDocument(ar => {
      document.cookie = `arc_lang=${ar ? 'ar' : 'fr'}; path=/`;
      localStorage.setItem('arc_lang', ar ? 'ar' : 'fr');
    }, rtl);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(BASE_URL, { waitUntil: 'networkidle2' });
    await page.waitForSelector(`${root} [role="radio"]`);
    assert.equal(await page.$eval('html', el => el.lang), rtl ? 'ar' : 'fr');
    await page.$eval(root, el => el.scrollIntoView({ behavior: 'instant', block: 'start' }));
    await wait(300);
    const checkLayout = async () => {
      assert.equal(await page.$eval(root, el => el.scrollWidth <= el.clientWidth), true, 'no widget horizontal overflow');
      const targets = await page.$$eval(`${root} form button`, elements => elements.map(el => ({ h: el.getBoundingClientRect().height, w: el.getBoundingClientRect().width })));
      assert.ok(targets.every(({ h, w }) => h >= 44 && w >= 44), '44px minimum touch targets');
    };
    const screenshot = async step => {
      await checkLayout();
      await (await page.$(root)).screenshot({ path: `design-proofs/booking/${width}-${rtl ? 'ar' : 'fr'}-${step}.png` });
    };
    assert.equal(await page.$(back), null, 'no back button on first step');
    assert.equal(await page.$eval('.booking-onboarding__track span', el => el.style.width), '33%');
    await page.focus('#hero-pickup [aria-checked="true"]');
    await screenshot(1);
    // Keyboard selection is roving, including mirrored horizontal arrows in RTL.
    await page.focus('#hero-pickup [aria-checked="true"]');
    const initial = await page.$eval('#hero-pickup [aria-checked="true"]', el => el.textContent);
    await page.keyboard.press(rtl ? 'ArrowLeft' : 'ArrowRight');
    assert.equal(await page.$eval('#hero-pickup [aria-checked="true"]', el => getComputedStyle(el).outlineWidth), '2px', 'keyboard focus has a 2px outline');
    assert.notEqual(await page.$eval('#hero-pickup [aria-checked="true"]', el => el.textContent), initial);
    assert.equal(await page.$$eval('#hero-pickup button[tabindex="0"]', el => el.length), 1);
    await page.click('#hero-dropoff button:first-child');
    assert.equal(await page.$('.booking-onboarding__note'), null, 'same place hides one-way notice');
    await page.click('#hero-dropoff button:nth-child(2)');
    assert.ok(await page.$('.booking-onboarding__note'), 'different dropoff shows agency confirmation');
    const pickup = await page.$eval('#hero-pickup [aria-checked="true"]', el => el.textContent);
    const dropoff = await page.$eval('#hero-dropoff [aria-checked="true"]', el => el.textContent);
    await page.click(next);
    assert.equal(await page.$eval('.booking-onboarding__track span', el => el.style.width), '66%');
    assert.equal(await page.$eval('.booking-onboarding__heading h1', el => el === document.activeElement), true, 'step heading receives focus');
    await screenshot(2);
    // Empty text drafts disable Next without altering the shared fields' state semantics.
    await page.focus('#hero-start-time');
    await page.keyboard.down('Control'); await page.keyboard.press('A'); await page.keyboard.up('Control');
    await page.keyboard.press('Backspace');
    assert.equal(await page.$eval(next, el => el.disabled), true, 'empty required draft disables Next');
    await page.keyboard.press('Enter');
    assert.equal(await page.$eval('.booking-onboarding__track span', el => el.style.width), '66%');
    await page.keyboard.press('Tab');
    assert.equal(await page.$eval(next, el => el.disabled), false, 'existing blur restoration re-enables Next');
    // The existing API rejects departures before now (date-only means 10:00 UTC).
    // Use a future departure instead of changing that business rule.
    const future = new Date(Date.now() + 3 * 86400000);
    await page.focus('#hero-start-date');
    await page.keyboard.down('Control'); await page.keyboard.press('A'); await page.keyboard.up('Control');
    await page.keyboard.type(`${String(future.getDate()).padStart(2, '0')}${String(future.getMonth() + 1).padStart(2, '0')}${future.getFullYear()}`);
    await page.keyboard.press('Tab');
    for (const [index, days] of [[1, 1], [2, 2], [3, 3], [4, 7]]) {
      await page.click(`#hero-duration button:nth-child(${index})`);
      const [start, end] = await page.$$eval('input[type="date"]', els => els.map(el => el.value));
      assert.equal((Date.parse(end) - Date.parse(start)) / 86400000, days, 'duration preset fills return date');
    }
    const originalEnd = await page.$eval('#hero-end-date', el => el.value);
    // Existing chronological validation must still block advancing.
    await page.focus('#hero-end-date');
    await page.keyboard.down('Control'); await page.keyboard.press('A'); await page.keyboard.up('Control');
    await page.keyboard.type('01012020');
    await page.keyboard.press('Tab');
    await page.click(next);
    await page.waitForSelector('#hero-end-date[aria-invalid="true"]');
    assert.ok(await page.$('#hero-endDate-error'));
    assert.equal(await page.$eval('.booking-onboarding__track span', el => el.style.width), '66%');
    await page.click('#hero-duration button:last-child');
    await page.waitForFunction(expected => document.querySelector('#hero-end-date').value === expected, {}, originalEnd);
    const chosenDates = await page.$$eval('.booking-onboarding__date-row input[type="text"]', els => els.map(el => el.value));
    await page.click(next);
    assert.equal(await page.$eval('.booking-onboarding__track span', el => el.style.width), '100%');
    assert.deepEqual(await page.$$eval('.booking-onboarding__stop strong', els => els.map(el => el.textContent)), [pickup, dropoff]);
    await screenshot(3);
    await page.click(back);
    assert.deepEqual(await page.$$eval('.booking-onboarding__date-row input[type="text"]', els => els.map(el => el.value)), chosenDates, 'dates and times survive back navigation');
    await page.click(next);
    const responsePromise = page.waitForResponse(r => r.url().includes('/api/public/search?'));
    await page.click(next);
    const response = await responsePromise;
    assert.equal(response.status(), 200, 'existing availability route succeeds');
    const params = new URL(response.url()).searchParams;
    assert.equal(params.get('pickup'), pickup);
    assert.equal(params.get('dropoff'), dropoff);
    assert.equal(params.has('startDate') && params.has('endDate'), true);
    await page.waitForSelector(`${root} a[href^="/reservation/"]`);
    const responseData = await response.json();
    const results = () => page.$$eval(`${root} li a[href^="/reservation/"]`, els => [...new Set(els.map(el => el.getAttribute('href')))]);
    const all = await results();
    assert.ok(all.length > 0);
    const href = new URL(all[0], BASE_URL);
    assert.ok(href.searchParams.get('start').includes('T') && href.searchParams.get('end').includes('T'), 'reservation links keep ISO timestamps');
    assert.equal(href.searchParams.get('pickup'), pickup);
    for (const [index, matches] of [[2, v => /citadine|économique|economique|economy/.test(v.category.name.toLowerCase())], [3, v => /suv/.test(v.category.name.toLowerCase())], [4, v => v.transmission.trim().toLowerCase() === 'automatique']]) {
      await page.click(`#hero-vehicle-filter button:nth-child(${index})`);
      await wait(50);
      assert.equal((await results()).length, responseData.results.filter(r => matches(r.vehicle)).length, 'filter reflects actual vehicles without new request');
    }
    await page.click('#hero-vehicle-filter button:first-child');
    await wait(50);
    assert.equal((await results()).length, all.length);
    assert.equal(await page.$eval('.booking-onboarding__step', el => getComputedStyle(el).animationName), 'none', 'reduced motion disables transition');
    assert.deepEqual(errors, [], 'no runtime errors');
    if (width === 390 && !rtl) {
      // Existing pickup-intent integration must still return to step 1.
      await page.evaluate(() => window.dispatchEvent(new CustomEvent('arc:pickup-preset', { detail: { index: 5 } })));
      await page.waitForSelector('#hero-pickup');
      assert.equal(await page.$eval('#hero-pickup button:last-child', el => el.getAttribute('aria-checked')), 'true');
      await page.click(next);
      await page.click(next);
      // Exercise loading, API error and retry without touching production routes.
      page.removeAllListeners('request');
      let failOnce = true;
      page.on('request', async request => {
        if (request.url().includes('/api/public/search?') && failOnce) {
          failOnce = false;
          await wait(500);
          await request.respond({ status: 503, contentType: 'application/json', body: JSON.stringify({ error: 'Service temporairement indisponible.' }) });
        } else if (request.url().includes('/api/public/vehicles')) {
          await request.respond({ status: 200, contentType: 'application/json', body: '[]' });
        } else await request.continue();
      });
      await page.click(next);
      await page.waitForSelector(`${next}[aria-busy="true"][disabled]`);
      await page.waitForFunction(() => document.querySelector('#reservation [role="alert"]')?.textContent.includes('Service temporairement indisponible.'));
      assert.equal(await page.$eval(next, el => el.disabled), false, 'API failure enables retry');
      const retry = page.waitForResponse(r => r.url().includes('/api/public/search?'));
      await page.click(next);
      assert.equal((await retry).status(), 200);
      await page.waitForSelector(`${root} a[href^="/reservation/"]`);
      console.log('PASS pickup preset integration, loading, API error, retry');
    }
    console.log(`PASS ${width}px ${rtl ? 'AR / RTL' : 'FR'}: steps, chips, durations, validation, search, filters, links, state, touch targets, reduced motion`);
    await page.close();
  }
} finally {
  await browser.close();
}
