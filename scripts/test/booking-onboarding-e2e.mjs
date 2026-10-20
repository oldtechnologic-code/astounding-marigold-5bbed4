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
    await page.waitForSelector(`${root} .booking-location__trigger`);
    assert.equal(await page.$eval('html', el => el.lang), rtl ? 'ar' : 'fr');
    await page.$eval(root, el => el.scrollIntoView({ behavior: 'instant', block: 'start' }));
    await wait(300);
    const checkLayout = async () => {
      assert.equal(await page.$eval(root, el => el.scrollWidth <= el.clientWidth), true, 'no widget horizontal overflow');
      const targets = await page.$$eval(`${root} form button`, elements => elements.map(el => ({ h: el.getBoundingClientRect().height, w: el.getBoundingClientRect().width })));
      assert.ok(targets.every(({ h, w }) => h >= 44 && w >= 44), '44px minimum touch targets');
    };
    // Carte « ticket » : séparateur à encoches (demi-cercles CSS) et
    // réassurance sous la carte blanche, sur le bloc noir.
    const checkTicket = async () => {
      const ticket = await page.evaluate(() => {
        const card = document.querySelector('.booking-onboarding__ticket');
        const perf = document.querySelector('.booking-onboarding__perf');
        const reassurance = document.querySelector('.reservation-reassurance');
        const notch = getComputedStyle(perf, '::before');
        return {
          card: card ? getComputedStyle(card).backgroundColor : null,
          notches: notch.borderRadius === '50%' && parseFloat(notch.width) > 10,
          notchColor: notch.backgroundColor,
          reassuranceUnderCard: !!reassurance && reassurance.getBoundingClientRect().top >= card.getBoundingClientRect().bottom - 1,
        };
      });
      assert.equal(ticket.card, 'rgb(255, 255, 255)', 'white inner ticket card');
      assert.equal(ticket.notches, true, 'CSS semicircular notches on the separator');
      assert.equal(ticket.notchColor, 'rgb(10, 10, 10)', 'notches in the black block colour');
      assert.equal(ticket.reassuranceUnderCard, true, 'reassurance lines sit under the card');
    };
    // Compactage « ticket » (cadrage) : objectif 520–560 px de haut à 390 px
    // hors réassurance, commutateur sur une ligne, filet rouge, séparateur
    // 2 px, champs 64–68 px, inversion 44 px cerclée de blanc.
    const checkCompact = async () => {
      const c = await page.evaluate(() => {
        const cs = el => getComputedStyle(el);
        const chips = [...document.querySelectorAll('.booking-onboarding__chips--segments .booking-onboarding__chip')];
        const fields = [...document.querySelectorAll('.booking-location__field')];
        const swap = document.querySelector('.booking-onboarding__swap-btn');
        const note = document.querySelector('.booking-onboarding__note');
        const header = document.querySelector('.reservation-widget__header');
        const perf = document.querySelector('.booking-onboarding__perf');
        const sub = document.querySelector('.booking-onboarding__heading p');
        const labels = [...document.querySelectorAll('.booking-onboarding__step-label')];
        const widget = document.querySelector('#reservation').getBoundingClientRect();
        const swapBox = swap.getBoundingClientRect();
        const [f0, f1] = fields.map(el => el.getBoundingClientRect());
        return {
          chipHeights: chips.map(el => Math.round(el.getBoundingClientRect().height)),
          chipTops: chips.map(el => Math.round(el.getBoundingClientRect().top)),
          chipGap: (() => {
            const [a, b] = chips.map(el => el.getBoundingClientRect()).sort((x, y) => x.left - y.left);
            return Math.round(b.left - a.right);
          })(),
          chipFs: cs(chips[0]).fontSize,
          chipNoWrap: chips.every(el => el.scrollHeight <= el.clientHeight && el.getBoundingClientRect().height <= 48),
          chipWidths: chips.map(el => Math.round(el.getBoundingClientRect().width)),
          fieldHeights: fields.map(el => Math.round(el.getBoundingClientRect().height)),
          swapSize: Math.round(swapBox.width),
          swapRing: `${cs(swap).borderTopWidth} ${cs(swap).borderTopStyle} ${cs(swap).borderTopColor}`,
          swapCenter: Math.abs((swapBox.top + swapBox.bottom) / 2 - (f0.bottom + f1.top) / 2),
          swapOnInlineEnd: (document.documentElement.dir === 'rtl')
            ? (swapBox.left + swapBox.right) / 2 < widget.left + widget.width / 2
            : (swapBox.left + swapBox.right) / 2 > widget.left + widget.width / 2,
          redRule: `${cs(header).borderBottomWidth} ${cs(header).borderBottomColor}`,
          perfLine: `${cs(perf).borderTopWidth} ${cs(perf).borderTopStyle} ${cs(perf).borderTopColor}`,
          perfMargins: `${cs(perf).marginTop} ${cs(perf).marginBottom}`,
          reassItems: [...document.querySelectorAll('.reservation-reassurance__item')].map(el => el.textContent.trim()),
          reassColor: cs(document.querySelector('.reservation-reassurance')).color,
          reassAlign: cs(document.querySelector('.reservation-reassurance')).textAlign,
          reassGapAbove: Math.round(document.querySelector('.reservation-reassurance').getBoundingClientRect().top - document.querySelector('.booking-onboarding__ticket').getBoundingClientRect().bottom),
          subOneLine: sub.getBoundingClientRect().height <= 24,
          visibleLabels: labels.filter(el => el.getBoundingClientRect().width > 2).map(el => el.textContent.trim()),
          noteGap: Math.round(note.getBoundingClientRect().top - f1.bottom),
          switchGap: Math.round(fields[0].parentElement.getBoundingClientRect().top - document.querySelector('.booking-onboarding__chips--segments').getBoundingClientRect().bottom),
          titleMargin: cs(document.querySelector('.booking-onboarding__heading h1')).marginBottom,
          nextBottomFromTop: Math.round(document.querySelector('.booking-onboarding__next').getBoundingClientRect().bottom - widget.top),
        };
      });
      assert.deepEqual(c.chipHeights, [46, 46], 'switch pills are 46px high');
      assert.equal(c.chipTops[0], c.chipTops[1], 'switch pills sit side by side on one line');
      assert.equal(c.chipGap, 8, 'switch grid gap 8px');
      assert.equal(c.chipFs, '12px', 'switch text uses the existing --fs-12 register');
      assert.equal(c.chipNoWrap, true, 'switch labels never wrap');
      assert.equal(c.chipWidths[0], c.chipWidths[1], 'switch pills have equal widths');
      assert.ok(c.fieldHeights.every(h => h >= 64 && h <= 68), `fields 64–68px: ${c.fieldHeights}`);
      assert.equal(c.swapSize, 44, 'swap button 44px');
      assert.equal(c.swapRing, '3px solid rgb(255, 255, 255)', 'swap button carries the 3px white ring');
      assert.ok(c.swapCenter <= 1, 'swap centred on the field junction');
      assert.equal(c.swapOnInlineEnd, true, 'swap sits at the inline-end edge (left in RTL)');
      assert.equal(c.redRule, '2px rgb(139, 18, 36)', '2px charter-red rule under the header');
      assert.equal(c.perfLine, '2px dashed rgb(212, 212, 216)', '2px light-grey dashed separator');
      assert.equal(c.perfMargins, '18px 18px', '18px space above and below the separator');
      assert.equal(c.reassItems.length, 4, 'four reassurance items, one per phrase');
      assert.equal(c.reassColor, 'rgba(255, 255, 255, 0.78)', 'reassurance text white ~78%');
      assert.equal(c.reassAlign, 'center', 'reassurance centred');
      assert.ok(c.reassGapAbove >= 16 && c.reassGapAbove <= 18, `16–18px above the reassurance: ${c.reassGapAbove}`);
      assert.equal(c.subOneLine, true, 'step subtitle on one line');
      assert.equal(c.visibleLabels.length, 1, 'only the active step label shows');
      assert.equal(c.visibleLabels[0], await page.$eval('.booking-onboarding__stepper [aria-current="step"] .booking-onboarding__step-label', el => el.textContent.trim()), 'the visible label is the active step');
      assert.equal(c.noteGap, 12, '12px between fields and the one-way note');
      assert.equal(c.switchGap, 14, '14px between the switch and the fields');
      assert.equal(c.titleMargin, '12px', '12px under the step title');
      assert.ok(c.nextBottomFromTop <= 560 && c.nextBottomFromTop >= 520, `« Suivant » within 520–560px at 390px: ${c.nextBottomFromTop}px`);
    };
    const screenshot = async step => {
      await checkLayout();
      await checkTicket();
      if (width === 390 && step === 1) await checkCompact();
      await (await page.$(root)).screenshot({ path: `design-proofs/booking/${width}-${rtl ? 'ar' : 'fr'}-${step}.png` });
    };
    assert.equal(await page.$(back), null, 'no back button on first step');
    assert.equal(await page.$eval('.booking-onboarding__stepper [aria-current="step"]', el => el.dataset.status), 'current');
    await page.focus('#hero-pickup');
    await screenshot(1);
    const surfaces = await page.evaluate(() => ({
      card: getComputedStyle(document.querySelector('#reservation')).backgroundColor,
      cardBorder: getComputedStyle(document.querySelector('#reservation')).borderWidth,
      cardShadow: getComputedStyle(document.querySelector('#reservation')).boxShadow,
      underCard: (({ backgroundImage, backgroundColor }) => ({ backgroundImage, backgroundColor }))(getComputedStyle(document.querySelector('.reservation-section__background'))),
      page: getComputedStyle(document.querySelector('.fleet-section')).backgroundColor,
      live: (({ borderStyle, backgroundColor, color }) => ({ borderStyle, backgroundColor, color }))(getComputedStyle(document.querySelector('.reservation-widget__live'))),
      dot: (({ width, backgroundColor, boxShadow, animationName }) => ({ width, backgroundColor, boxShadow, animationName }))(getComputedStyle(document.querySelector('.reservation-widget__live > span'))),
      width: document.querySelector('#reservation').getBoundingClientRect().width,
      height: document.querySelector('#reservation').getBoundingClientRect().height,
      headerHeight: document.querySelector('.reservation-widget__header').getBoundingClientRect().height,
      dots: [...document.querySelectorAll('.booking-onboarding__step-dot')].map(el => el.getBoundingClientRect().width),
    }));
    assert.equal(surfaces.card, 'rgb(10, 10, 10)', 'charter black ticket block');
    // Under the card: the site's single white (same token as the next sections), no gradient.
    assert.equal(surfaces.underCard.backgroundImage, 'none');
    assert.equal(surfaces.underCard.backgroundColor, surfaces.page, 'background under the card = « Notre flotte » background');
    assert.equal(surfaces.cardBorder, '0px');
    assert.equal(surfaces.cardShadow, 'rgba(0, 0, 0, 0.12) 0px 20px 50px 0px');
    // « Disponibilité en temps réel » : only the dot is green (reduced motion → halo at rest).
    assert.equal(surfaces.live.borderStyle, 'none');
    assert.equal(surfaces.live.backgroundColor, 'rgba(0, 0, 0, 0)');
    assert.equal(surfaces.live.color, 'rgb(255, 255, 255)');
    assert.equal(surfaces.dot.width, '7px');
    assert.equal(surfaces.dot.backgroundColor, 'rgb(34, 197, 94)');
    assert.equal(surfaces.dot.boxShadow, 'rgba(34, 197, 94, 0.25) 0px 0px 0px 3px');
    assert.equal(surfaces.dot.animationName, 'none', 'reduced motion disables the halo pulse');
    assert.deepEqual(surfaces.dots, [30, 30, 30]);
    if (width === 390) {
      assert.equal(surfaces.width, 358, '16px mobile gutters');
      assert.ok(surfaces.height <= 900, `ticket block + card + reassurance: ${surfaces.height}px`);
      assert.ok(surfaces.headerHeight < 65, 'header fits on one line');
    }
    const initial = await page.$eval('#hero-pickup-value', el => el.textContent);
    await page.keyboard.press('ArrowDown');
    await page.waitForSelector('#hero-pickup-listbox');
    assert.equal(await page.$eval('#hero-pickup-listbox', el => document.activeElement === el), true);
    assert.equal(await page.$eval('#hero-pickup-listbox', el => el.scrollHeight > el.clientHeight && el.clientHeight <= 204), true, 'scrollable list');
    await page.keyboard.press('End');
    assert.equal(await page.$eval('#hero-pickup-value', el => el.textContent), initial, 'arrows do not commit a booking value');
    await page.keyboard.press('Enter');
    assert.equal(await page.$('#hero-pickup-listbox'), null);
    assert.notEqual(await page.$eval('#hero-pickup-value', el => el.textContent), initial);
    assert.equal(await page.$eval('#hero-pickup', el => document.activeElement === el), true, 'selection restores trigger focus');
    // Escape, outside click and Tab close without committing a draft option.
    const chosenPickup = await page.$eval('#hero-pickup-value', el => el.textContent);
    await page.click('#hero-pickup');
    await page.keyboard.press('Home');
    await page.keyboard.press('Escape');
    assert.equal(await page.$('#hero-pickup-listbox'), null);
    assert.equal(await page.$eval('#hero-pickup-value', el => el.textContent), chosenPickup);
    await page.click('#hero-pickup');
    await page.click('.booking-onboarding__heading');
    assert.equal(await page.$('#hero-pickup-listbox'), null);
    await page.click('#hero-pickup');
    await page.keyboard.press('Tab');
    assert.equal(await page.$('#hero-pickup-listbox'), null);
    await page.click('#hero-dropoff');
    await page.click('#hero-dropoff-option-0');
    assert.equal(await page.$('.booking-onboarding__note'), null, 'same place hides one-way notice');
    assert.equal(await page.$('#hero-dropoff'), null, 'same place hides the return field');
    assert.equal(await page.$('.booking-onboarding__swap-btn'), null, 'no swap while the return is hidden');
    // Same-location coupling must still follow a pickup change.
    await page.click('#hero-pickup');
    await page.keyboard.press('Home');
    await page.keyboard.press('Enter');
    assert.equal(await page.$('.booking-onboarding__note'), null);
    // Trip switch derives from pickup/dropoff: « Aller simple » shows the
    // return field and the agency notice again.
    await page.click('#hero-trip-type button:nth-child(2)');
    await page.waitForSelector('#hero-dropoff');
    assert.equal(await page.$eval('#hero-trip-type button:nth-child(2)', el => el.getAttribute('aria-checked')), 'true', 'switch follows the derived state');
    assert.ok(await page.$('.booking-onboarding__note'), 'one-way restores the agency notice');
    // Swap button exchanges the two locations through the existing setters.
    const beforeSwap = await page.evaluate(() => [document.querySelector('#hero-pickup-value').textContent, document.querySelector('#hero-dropoff-value').textContent]);
    await page.click('.booking-onboarding__swap-btn');
    assert.deepEqual(await page.evaluate(() => [document.querySelector('#hero-pickup-value').textContent, document.querySelector('#hero-dropoff-value').textContent]), [beforeSwap[1], beforeSwap[0]], 'swap exchanges pick-up and return');
    await page.click('#hero-dropoff');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    assert.ok(await page.$('.booking-onboarding__note'), 'different dropoff shows agency confirmation');
    const pickup = await page.$eval('#hero-pickup-value', el => el.textContent);
    const dropoff = await page.$eval('#hero-dropoff-value', el => el.textContent);
    await page.click(next);
    assert.equal(await page.$eval('.booking-onboarding__stepper li:nth-child(2)', el => el.getAttribute('aria-current')), 'step');
    assert.equal(await page.$eval('.booking-onboarding__heading h1', el => el === document.activeElement), true, 'step heading receives focus');
    await screenshot(2);
    // Default pickup = now + 60 min, seconds zeroed, rounded UP to 5 min, Morocco time (= UTC,
    // never the device clock) — so it is never already in the past. Return keeps 48 h.
    const seeded = await page.evaluate(() => ({
      date: document.querySelector('input[type="date"]').value, time: document.querySelector('#hero-start-time').value,
      endDate: document.querySelectorAll('input[type="date"]')[1].value, endTime: document.querySelector('#hero-end-time').value,
      min: document.querySelector('input[type="date"]').min, now: Date.now(),
    }));
    const slotAt = ms => { const lead = Math.floor((ms + 3600000) / 60000) * 60000; return new Date(Math.ceil(lead / 300000) * 300000); };
    // The clock may have crossed a 5-min mark between seeding and reading: accept the previous slot too.
    const expectedSlots = [slotAt(seeded.now), slotAt(seeded.now - 300000)].map(d => `${d.toISOString().slice(0, 10)} ${d.toISOString().slice(11, 16)}`);
    assert.ok(expectedSlots.includes(`${seeded.date} ${seeded.time}`), `default pickup ${seeded.date} ${seeded.time} ∈ ${expectedSlots.join(' | ')}`);
    assert.equal(seeded.endTime, seeded.time, 'return mirrors the pickup time');
    assert.equal((Date.parse(seeded.endDate) - Date.parse(seeded.date)) / 86400000, 2, 'return date = pickup + 2 days');
    assert.equal(seeded.min, new Date().toISOString().slice(0, 10), 'date min = UTC today');
    // Empty text drafts disable Next without altering the shared fields' state semantics.
    await page.focus('#hero-start-time');
    await page.keyboard.down('Control'); await page.keyboard.press('A'); await page.keyboard.up('Control');
    await page.keyboard.press('Backspace');
    assert.equal(await page.$eval(next, el => el.disabled), true, 'empty required draft disables Next');
    await page.keyboard.press('Enter');
    assert.equal(await page.$eval('.booking-onboarding__stepper li:nth-child(2)', el => el.getAttribute('aria-current')), 'step');
    await page.keyboard.press('Tab');
    assert.equal(await page.$eval(next, el => el.disabled), false, 'existing blur restoration re-enables Next');
    // A departure a few days ahead keeps the duration / ordering checks below independent
    // of the clock (same-day departures are accepted since the API checks the real pickup time).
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
    assert.equal(await page.$eval('.booking-onboarding__stepper li:nth-child(2)', el => el.getAttribute('aria-current')), 'step');
    await page.click('#hero-duration button:last-child');
    await page.waitForFunction(expected => document.querySelector('#hero-end-date').value === expected, {}, originalEnd);
    const chosenDates = await page.$$eval('.booking-onboarding__date-row input[type="text"]', els => els.map(el => el.value));
    await page.click(next);
    assert.equal(await page.$eval('.booking-onboarding__stepper li:nth-child(3)', el => el.getAttribute('aria-current')), 'step');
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
    assert.match(params.get('startTime'), /^\d{2}:\d{2}$/, 'search carries the chosen pickup time (Morocco time)');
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
      await page.click('#hero-pickup');
      assert.equal(await page.$eval('#hero-pickup-option-5', el => el.getAttribute('aria-selected')), 'true');
      await page.keyboard.press('Escape');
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
    console.log(`PASS ${width}px ${rtl ? 'AR / RTL' : 'FR'}: steps, dropdowns, surfaces, durations, validation, search, filters, links, state, touch targets, reduced motion`);
    await page.close();
  }
} finally {
  await browser.close();
}
