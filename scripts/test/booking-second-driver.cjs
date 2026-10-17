/*
 * Second-driver booking-form checks (the reservation endpoint is always mocked).
 * Start the app with DEMO_MODE=true, then run with a temporary external Playwright
 * toolchain, e.g. NODE_PATH=/tmp/customer-tools/node_modules node scripts/test/booking-second-driver.cjs.
 */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');

const API_ORIGIN = process.env.BASE_URL || 'http://localhost:3000';
const start = '2026-11-04T09:00:00Z';
const end = '2026-11-07T09:00:00Z';
const messages = {
  fr: { title: 'Deuxième conducteur', firstName: 'Le prénom du deuxième conducteur est obligatoire.' },
  en: { title: 'Second driver', firstName: "The second driver's first name is required." },
  ar: { title: 'السائق الثاني', firstName: 'الاسم الشخصي للسائق الثاني مطلوب.' },
};

async function attachMocks(page) {
  const state = {
    availabilityRequests: 0,
    reservationBodies: [],
    reservationResponse: { status: 201, body: { ok: true, reservation: { reference: 'MOCK-SECOND-DRIVER' } } },
  };
  await page.route(url => new URL(url).pathname === '/api/public/availability', async route => {
    state.availabilityRequests += 1;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        available: true,
        pricing: {
          days: 3,
          dailyPriceHT: 500,
          subtotalHT: 1500,
          optionsHT: 0,
          totalHT: 1500,
          tvaRate: 0.2,
          tvaAmount: 300,
          totalTTC: 1800,
          depositAmount: 2000,
        },
        firstBookingDiscount: false,
      }),
    });
  });
  await page.route(url => new URL(url).pathname === '/api/public/reservations', async route => {
    state.reservationBodies.push(route.request().postDataJSON());
    await route.fulfill({
      status: state.reservationResponse.status,
      contentType: 'application/json',
      body: JSON.stringify(state.reservationResponse.body),
    });
  });
  return state;
}

async function openInfo(browser, locale = 'fr') {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  await page.route(/https:\/\//, route => route.abort());
  const state = await attachMocks(page);
  const prefix = locale === 'fr' ? '' : `${locale}/`;
  const url = `${API_ORIGIN}/${prefix}reservation/seed-vehicle-1?start=${encodeURIComponent(start)}&end=${encodeURIComponent(end)}`;
  await page.goto(url, { waitUntil: 'networkidle', timeout: 120000 });
  await page.waitForFunction(() => {
    const form = document.querySelector('form');
    return form && Object.keys(form).some(key => key.startsWith('__reactProps$'));
  });
  for (let i = 0; i < 3; i += 1) {
    await page.locator('form nav button').last().click();
    await page.waitForTimeout(150);
  }
  await page.locator('#step-infos').waitFor();
  await page.waitForTimeout(400);
  return { page, state };
}

async function fillPrimaryDriver(page) {
  await page.locator('#bk-first-name').fill('Youssef');
  await page.locator('#bk-last-name').fill('Test');
  await page.locator('#bk-phone').fill('+212661234567');
  await page.locator('#bk-email').fill('driver@example.com');
  await page.locator('#bk-license').fill('MAIN-LIC-123');
  await page.locator('#bk-cin').fill('MAIN-CIN-123');
}

async function fillSecondDriver(page, phone = '') {
  await page.locator('#bk-second-driver-first-name').fill('Amine');
  await page.locator('#bk-second-driver-last-name').fill('Example');
  await page.locator('#bk-second-driver-id-number').fill('ID-SECOND-123');
  await page.locator('#bk-second-driver-license').fill('LIC-SECOND-456');
  if (phone) await page.locator('#bk-second-driver-phone').fill(phone);
}

(async () => {
  const modulePath = require.resolve('@sparticuz/chromium');
  const { default: C, inflate, setupLambdaEnvironment } = await import(modulePath);
  await inflate(path.resolve(path.dirname(modulePath), '../bin/al2023.tar.br'));
  setupLambdaEnvironment('/tmp/al2023/lib');
  const browser = await chromium.launch({
    executablePath: await C.executablePath(),
    args: C.args.filter(arg => arg !== '--single-process'),
  });

  try {
    // Disabled by default: no second-driver controls validate, and the request
    // explicitly carries null (the old reservation fields are still present).
    {
      const { page, state } = await openInfo(browser, 'fr');
      assert.equal(await page.locator('#bk-second-driver-toggle').isChecked(), false);
      assert.equal(await page.locator('#bk-second-driver-fields').getAttribute('aria-hidden'), 'true');
      assert.equal(await page.locator('#bk-second-driver-first-name').isDisabled(), true);
      assert.equal(await page.locator('[data-testid="second-driver-section"] [id$="-error"]').count(), 0);
      await fillPrimaryDriver(page);
      await page.locator('form button[type=submit]').click();
      await page.waitForURL('**/reservation/confirme/MOCK-SECOND-DRIVER', { timeout: 10000 });
      assert.equal(state.reservationBodies.length, 1);
      assert.equal(state.reservationBodies[0].secondDriver, null);
      assert.equal(state.reservationBodies[0].cin, 'MAIN-CIN-123');
      await page.close();
      console.log('PASS: default-off request sends secondDriver=null');
    }

    // Each locale stays pristine on enable. Submit reveals all four required
    // errors, not the optional phone, and focuses the first invalid field.
    for (const locale of ['fr', 'en', 'ar']) {
      const { page, state } = await openInfo(browser, locale);
      assert.equal(await page.locator('#second-driver-heading').textContent(), messages[locale].title);
      await fillPrimaryDriver(page);
      const availabilityBeforeToggle = state.availabilityRequests;
      await page.locator('label[for="bk-second-driver-toggle"]').click();
      await page.waitForTimeout(350);
      assert.equal(await page.locator('#bk-second-driver-toggle').getAttribute('aria-expanded'), 'true');
      assert.equal(state.availabilityRequests, availabilityBeforeToggle, 'toggling the free driver does not recalculate price');
      assert.equal(await page.locator('[data-testid="second-driver-section"] [id$="-error"]').count(), 0, 'enabling alone must not show errors');
      for (const id of ['bk-second-driver-first-name', 'bk-second-driver-last-name', 'bk-second-driver-id-number', 'bk-second-driver-license']) {
        assert.equal(await page.locator(`#${id}`).getAttribute('required'), '');
        assert.equal(await page.locator(`#${id}`).getAttribute('aria-invalid'), 'false');
      }
      assert.equal(await page.locator('#bk-second-driver-phone').getAttribute('required'), null);

      await page.locator('form button[type=submit]').click();
      await page.waitForFunction(() => document.activeElement?.id === 'bk-second-driver-first-name');
      assert.equal(await page.locator('[data-testid="second-driver-section"] [id$="-error"]').count(), 4);
      assert.equal(await page.locator('#bk-second-driver-phone-error').count(), 0);
      assert.equal(await page.locator('#bk-second-driver-first-name-error').textContent(), messages[locale].firstName);
      assert.equal(await page.locator('#bk-second-driver-first-name').getAttribute('aria-describedby'), 'bk-second-driver-first-name-error');
      assert.equal(await page.locator('#bk-second-driver-first-name').getAttribute('aria-invalid'), 'true');
      await page.locator('#bk-second-driver-first-name').fill('Amine');
      assert.equal(await page.locator('#bk-second-driver-first-name-error').count(), 0, 'required field revalidates on each edit');
      assert.equal(state.reservationBodies.length, 0, 'invalid values never reach the mocked API');
      assert.equal(state.availabilityRequests, availabilityBeforeToggle, 'second driver has no effect on availability/pricing');

      if (locale === 'fr') {
        // Turning the feature back off clears errors and sends null.
        await page.locator('label[for="bk-second-driver-toggle"]').click();
        await page.waitForTimeout(350);
        assert.equal(await page.locator('[data-testid="second-driver-section"] [id$="-error"]').count(), 0);
        assert.equal(await page.locator('#bk-second-driver-fields').getAttribute('aria-hidden'), 'true');
        await page.locator('form button[type=submit]').click();
        await page.waitForURL('**/reservation/confirme/MOCK-SECOND-DRIVER', { timeout: 10000 });
        assert.equal(state.reservationBodies.at(-1).secondDriver, null);
      }

      if (locale === 'ar') {
        assert.equal(await page.locator('html').getAttribute('dir'), 'rtl');
        const order = await page.evaluate(() => {
          const documents = document.querySelector('#field-licenseNumber');
          const section = document.querySelector('[data-testid="second-driver-section"]');
          const message = document.querySelector('#field-message');
          return [documents.getBoundingClientRect().top, section.getBoundingClientRect().top, message.getBoundingClientRect().top];
        });
        assert(order[0] < order[1] && order[1] < order[2], 'second driver sits between documents and message in RTL');
        const columns = await page.evaluate(() => {
          const first = document.querySelector('#bk-second-driver-first-name').getBoundingClientRect();
          const last = document.querySelector('#bk-second-driver-last-name').getBoundingClientRect();
          return { sameColumn: Math.abs(first.left - last.left) < 1, stacked: last.top > first.top, width: document.documentElement.scrollWidth };
        });
        assert.equal(columns.sameColumn, true, 'mobile fields are one column');
        assert.equal(columns.stacked, true);
        assert.equal(columns.width, 390, 'no horizontal overflow in Arabic mobile layout');
      }
      await page.close();
    }
    console.log('PASS: enabled empty fields, localized validation, touch lifecycle, disable/clear, RTL mobile');

    // Valid enabled submission: optional phone accepts blank/valid values and
    // the exact agreed object is sent. A bad optional phone must still fail.
    {
      const { page, state } = await openInfo(browser, 'fr');
      await fillPrimaryDriver(page);
      const availabilityBeforeFields = state.availabilityRequests;
      await page.locator('label[for="bk-second-driver-toggle"]').click();
      await page.waitForTimeout(350);
      assert.equal(state.availabilityRequests, availabilityBeforeFields, 'toggling the free driver does not recalculate price');
      await fillSecondDriver(page, 'not-a-phone');
      await page.locator('#bk-second-driver-phone').blur();
      assert.equal(await page.locator('#bk-second-driver-phone-error').textContent(), 'Le numéro de téléphone du deuxième conducteur est invalide.');
      await page.locator('#bk-second-driver-phone').fill('+212 6 55 44 33 22');
      assert.equal(await page.locator('#bk-second-driver-phone-error').count(), 0, 'phone is revalidated on every edit');
      await page.locator('#bk-second-driver-phone').fill('');
      assert.equal(await page.locator('#bk-second-driver-phone-error').count(), 0, 'phone remains optional when blank');
      assert.equal(state.availabilityRequests, availabilityBeforeFields, 'no repricing while entering second-driver fields');
      const finalSummary = await page.locator('section[aria-labelledby="step-confirm"]').innerText();
      assert(finalSummary.includes('Deuxième conducteur :') && finalSummary.includes('Amine Example'));
      await page.waitForFunction(() => /RÉSUMÉ FINAL/.test(document.querySelector('aside')?.innerText ?? ''));
      const railSummary = (await page.locator('aside').innerText()).toLocaleLowerCase('fr');
      assert(railSummary.includes('résumé final') && railSummary.includes('deuxième conducteur :') && railSummary.includes('amine example'));
      await page.locator('form button[type=submit]').click();
      await page.waitForURL('**/reservation/confirme/MOCK-SECOND-DRIVER', { timeout: 10000 });
      const secondDriver = state.reservationBodies[0].secondDriver;
      assert.deepEqual(Object.keys(secondDriver).sort(), ['firstName', 'idNumber', 'lastName', 'licenseNumber', 'phone'].sort());
      assert.deepEqual(secondDriver, {
        firstName: 'Amine',
        lastName: 'Example',
        idNumber: 'ID-SECOND-123',
        licenseNumber: 'LIC-SECOND-456',
        phone: '',
      });
      await page.close();
      console.log('PASS: valid second-driver payload, optional phone validation, final summary, unchanged price flow');
    }

    // The backend-shaped dotted error key maps to the correct second-driver
    // input and displays the API's message without logging any personal data.
    {
      const { page, state } = await openInfo(browser, 'fr');
      await fillPrimaryDriver(page);
      await page.locator('label[for="bk-second-driver-toggle"]').click();
      await page.waitForTimeout(350);
      await fillSecondDriver(page, '');
      state.reservationResponse = {
        status: 422,
        body: { fieldErrors: { 'secondDriver.idNumber': ['CIN ou passeport rejeté par le mock API'] } },
      };
      await page.locator('form button[type=submit]').click();
      await page.locator('#bk-second-driver-id-number-error').waitFor();
      await page.waitForFunction(() => document.activeElement?.id === 'bk-second-driver-id-number');
      assert.equal(await page.locator('#bk-second-driver-id-number-error').textContent(), 'CIN ou passeport rejeté par le mock API');
      assert.equal(await page.locator('#bk-second-driver-id-number').getAttribute('aria-invalid'), 'true');
      assert.equal(await page.locator('#bk-second-driver-id-number').getAttribute('aria-describedby'), 'bk-second-driver-id-number-error');
      assert.equal(state.reservationBodies.length, 1);
      await page.close();
      console.log('PASS: API secondDriver.idNumber error maps to its field');
    }
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exit(1);
});
