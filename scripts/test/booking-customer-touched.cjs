/* External QA tools only:
 * NODE_PATH=/tmp/touched-tools/node_modules node scripts/test/booking-customer-touched.cjs
 * Start the site with DEMO_MODE=true. No reservation is submitted to the API.
 */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
(async () => {
  const m = require.resolve('@sparticuz/chromium');
  const { default: C, inflate, setupLambdaEnvironment } = await import(m);
  await inflate(path.resolve(path.dirname(m), '../bin/al2023.tar.br'));
  setupLambdaEnvironment('/tmp/al2023/lib');
  const browser = await chromium.launch({ executablePath: await C.executablePath(), args: C.args.filter(a => a !== '--single-process') });
  const results = [];
  for (const lang of ['fr', 'en', 'ar']) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
    await page.route(/https:\/\//, r => r.abort());
    let posts = 0;
    await page.route('**/api/public/reservations', r => { posts++; return r.fulfill({ status: 500, contentType: 'application/json', body: '{}' }); });
    const url = `http://localhost:3000/${lang === 'fr' ? '' : lang + '/'}reservation/seed-vehicle-1?start=2026-11-04T09%3A00%3A00Z&end=2026-11-07T09%3A00%3A00Z`;
    const section = page.locator('section[aria-labelledby="step-infos"]');
    const openInfo = async (enter = false) => {
      const ready = page.waitForResponse(response => response.url().includes('/api/public/availability') && response.status() === 200);
      await page.goto(url, { waitUntil: 'networkidle', timeout: 120000 });
      await ready;
      // Synthetic Enter/submit events must wait for React's form handler to hydrate.
      await page.waitForFunction(() => { const form = document.querySelector('form'); return form && Object.keys(form).some(key => key.startsWith('__reactProps$')); });
      for (let step = 0; step < 3; step++) {
        if (enter) await page.locator('form').dispatchEvent('submit');
        else await page.locator('form nav button').last().click();
        await page.waitForTimeout(250);
      }
      await page.locator('#step-infos').waitFor();
      assert.equal(await section.locator('[aria-invalid=true]').count(), 0, 'no errors on first arrival');
      assert.equal(await section.locator('[id$="-error"]').count(), 0);
    };
    await openInfo();
    await page.waitForTimeout(500);
    assert.equal(await section.locator('[id$="-error"]').count(), 0, 'idle step remains pristine');
    await page.locator('#bk-nationality').selectOption('FR');
    assert.equal(await page.locator('#bk-passport').getAttribute('required'), '');
    assert.equal(await section.locator('[id$="-error"]').count(), 0, 'nationality change does not touch documents');
    await page.locator('#bk-nationality').selectOption('MA');
    assert.equal(await section.locator('[id$="-error"]').count(), 0);
    await page.locator('#bk-email').fill('hello@');
    assert.equal(await page.locator('#bk-email-error').count(), 0, 'invalid initial typing stays quiet');
    assert.equal(await page.locator('#bk-email').getAttribute('aria-invalid'), 'false');
    assert.equal(await page.locator('#bk-email').getAttribute('aria-describedby'), null);
    await page.locator('#bk-email').blur();
    await page.locator('#bk-email-error').waitFor();
    assert.equal(await page.locator('#bk-email').getAttribute('aria-invalid'), 'true');
    await page.locator('#bk-email').fill('test@example.com');
    assert.equal(await page.locator('#bk-email-error').count(), 0, 'live correction without another blur');
    await page.locator('#bk-email').fill('bad');
    assert.equal(await page.locator('#bk-email-error').count(), 1, 'live revalidation after first blur');
    await page.locator('#bk-first-name').fill(' ');
    assert.equal(await page.locator('#bk-first-name-error').count(), 0);
    await page.locator('#bk-first-name').blur();
    await page.locator('#bk-first-name-error').waitFor();
    await page.locator('#bk-first-name').fill('Youssef');
    assert.equal(await page.locator('#bk-first-name-error').count(), 0);
    assert.equal(await page.locator('#bk-last-name-error').count(), 0, 'untouched fields remain quiet');

    // Earlier-step form submits (e.g. Enter) behave like Continue, never pre-touch step 4.
    await openInfo(true);
    assert.equal(posts, 0);
    await page.locator('form button[type=submit]').click();
    await page.waitForFunction(() => document.activeElement?.id === 'bk-first-name');
    assert.equal(await section.locator('[aria-invalid=true]').count(), 6, 'all required errors shown together');
    for (const id of ['bk-first-name', 'bk-last-name', 'bk-phone', 'bk-email', 'bk-cin', 'bk-license']) {
      assert.equal(await page.locator('#' + id).getAttribute('aria-invalid'), 'true');
      const described = await page.locator('#' + id).getAttribute('aria-describedby');
      assert(await page.locator('#' + described).textContent());
    }
    // Submission touches optional fields too: subsequent invalid edits validate immediately.
    await page.locator('#bk-city').fill('x'.repeat(81));
    assert.equal(await page.locator('#bk-city-error').count(), 1);
    await page.locator('#bk-city').fill('Rabat');
    assert.equal(await page.locator('#bk-city-error').count(), 0);
    await page.locator('#bk-first-name').fill('Youssef');
    await page.locator('#bk-last-name').fill('Test');
    await page.locator('#bk-phone').fill('+212661234567');
    await page.locator('#bk-email').fill('test@example.com');
    await page.locator('form button[type=submit]').click();
    await page.waitForFunction(() => document.activeElement?.id === 'bk-cin');
    assert.equal(await section.locator('[aria-invalid=true]').count(), 2);
    await page.locator('#bk-nationality').selectOption('FR');
    assert.equal(await page.locator('#bk-cin-error').count(), 0);
    assert.equal(await page.locator('#bk-passport-error').count(), 1, 'conditional validation after submit');
    assert.equal(posts, 0, 'invalid forms never reach the API');
    assert.equal(await page.locator('html').getAttribute('dir'), lang === 'ar' ? 'rtl' : 'ltr');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
    results.push({ lang, pristineEntry: true, typingBeforeBlurSilent: true, blurShowsError: true, liveCorrection: true, untouchedFieldsSilent: true, earlyEnterSafe: true, submitAllTouched: true, focusInVisualOrder: true, conditionalDocuments: true, apiPosts: posts, mobileOverflow: false });
    await page.close();
    console.log('PASS touched lifecycle / submit / focus / mobile', lang);
  }
  fs.mkdirSync('docs/booking-touched', { recursive: true });
  fs.writeFileSync('docs/booking-touched/results.json', JSON.stringify(results, null, 2));
  await browser.close();
})().catch(error => { console.error(error); process.exit(1); });
