/**
 * Local, read-only motion and journey regression checks.
 *
 * DEMO_MODE=true FLEET_TEST=on npm run dev -- --hostname 0.0.0.0
 * npm install --no-save @sparticuz/chromium puppeteer-core
 * LD_LIBRARY_PATH=/path/to/chromium/libs node scripts/test/cinematic-motion-e2e.mjs
 *
 * The server must be in demo mode. /fleet-test?source=real is an existing,
 * development-only, stale on-disk photo snapshot, NOT live inventory.
 * No booking/contact form is submitted and all POSTs are blocked in-browser.
 */
import assert from "node:assert/strict";
import chromium from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";

const base = new URL(process.env.BASE_URL ?? "http://localhost:3000");
if (!["localhost", "127.0.0.1", "[::1]"].includes(base.hostname)) throw new Error("Use a local demo server only.");
const seedResponse = await fetch(new URL("/api/public/vehicles", base));
const seeds = await seedResponse.json();
assert.ok(seedResponse.ok && Array.isArray(seeds) && seeds.length && seeds.every((v) => v.id.startsWith("seed-vehicle-")), "Start the server in DEMO_MODE, never against live data.");

const browser = await puppeteer.launch({
  executablePath: await chromium.executablePath(),
  args: [...chromium.args, "--disable-dev-shm-usage", "--blink-settings=primaryHoverType=2,availableHoverTypes=2,primaryPointerType=4,availablePointerTypes=4"],
  headless: true,
  env: process.env,
});
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const errors = [];
let blockedPosts = 0;
let blockedMotionChunks = 0;
const checks = [];
function pass(label) { checks.push(label); console.log(`PASS ${label}`); }
async function newPage(width, height, { reduced = false, javascript = true, fixture = false, blockMotion = false } = {}) {
  const page = await browser.newPage();
  await page.setViewport({ width, height, deviceScaleFactor: 1 });
  if (reduced) await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  if (!javascript) await page.setJavaScriptEnabled(false);
  await page.setRequestInterception(true);
  page.on("request", (request) => {
    if (request.method() === "POST") {
      blockedPosts += 1;
      return void request.abort();
    }
    if (blockMotion && request.url().includes("motion-sequences")) {
      blockedMotionChunks += 1;
      return void request.abort();
    }
    // Keep the development-only historical snapshot unchanged during review.
    if (fixture && new URL(request.url()).pathname === "/api/public/vehicles") {
      return void request.respond({ status: 200, contentType: "application/json", body: "[]" });
    }
    return void request.continue();
  });
  page.on("pageerror", (error) => errors.push(error.message));
  return page;
}
async function go(page, path) {
  await page.goto(new URL(path, base).href, { waitUntil: "domcontentloaded", timeout: 90_000 });
  await page.waitForSelector("main");
}
async function approach(page, selector, fraction = 0.74) {
  await page.$eval(selector, (element, f) => window.scrollTo({ top: window.scrollY + element.getBoundingClientRect().top - innerHeight * f, behavior: "instant" }), fraction);
}

try {
  const desktop = await newPage(1440, 1000);
  await go(desktop, "/");
  await desktop.waitForSelector('.hero-slide[data-state="active"] .hero-slide__phrase-inner');
  await desktop.waitForSelector('main[data-motion-ready="true"]', { timeout: 30_000 });
  const heroNames = await desktop.evaluate(() => {
    const slide = document.querySelector('.hero-slide[data-state="active"]');
    return [".hero-slide__media", ".hero-slide__kb", ".hero-slide__phrase-inner", ".hero-slide__actions", ".hero-slide__facts"].map((selector) => getComputedStyle(slide.querySelector(selector)).animationName);
  });
  assert.deepEqual(heroNames, ["arc-motion-hero-frame", "arc-motion-hero-optic", "arc-motion-hero-line", "arc-motion-action", "arc-motion-action"]);
  await desktop.click('.hero-slide[data-state="active"] .hero-pill:nth-child(2)');
  await desktop.waitForFunction(() => document.querySelector(".hero-slider")?.getAttribute("data-active-slide") === "aeroport");
  const slide = await desktop.$eval('.hero-slide[data-state="active"]', (el) => ({
    animation: getComputedStyle(el.querySelector(".hero-slide__phrase--1 .hero-slide__phrase-inner")).animationName,
    inert: el.hasAttribute("inert"),
    control: !!el.querySelector("[data-hero-cta]"),
  }));
  assert.deepEqual(slide, { animation: "arc-motion-hero-line", inert: false, control: true });
  pass("coordinated hero and manually selected slide retain usable controls");

  await approach(desktop, ".fleet-section");
  await wait(300);
  assert.ok(await desktop.$eval(".fleet-section .arc-section-head__title", (el) => el.hasAttribute("style")), "collection timeline actually ran");
  await approach(desktop, ".airport-home");
  await wait(260);
  const firstAirport = await desktop.$eval(".airport-card__visual", (el) => ({ transform: getComputedStyle(el).transform, clip: getComputedStyle(el).clipPath }));
  assert.notEqual(firstAirport.transform, "none");
  assert.notEqual(firstAirport.clip, "none");
  await desktop.$eval(".airport-home", (el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
  await wait(800);
  const secondAirport = await desktop.$eval(".airport-card__visual", (el) => getComputedStyle(el).transform);
  assert.notEqual(secondAirport, firstAirport.transform, "airport image follows scroll");
  await approach(desktop, ".vdm-section");
  await desktop.waitForFunction(() => document.querySelector('.vdm-layer img')?.style.transform.includes('scale'), { timeout: 8_000 });
  await desktop.$eval(".frise__step", (el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
  await desktop.waitForFunction(() => document.querySelector('.frise__step')?.style.getPropertyValue('--arc-route-progress'), { timeout: 8_000 });
  const routeLine = await desktop.$eval(".frise__step", (el) => Number.parseFloat(el.style.getPropertyValue("--arc-route-progress")));
  assert.ok(routeLine > 0 && routeLine <= 1, "numbered route follows scroll");
  pass("collection, airport mask/parallax, photo comparison and route-line scroll chapters");

  // A live preference change removes GSAP styles and triggers, not just CSS transitions.
  await desktop.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  await desktop.waitForFunction(() => getComputedStyle(document.querySelector('.airport-card__visual')).transform === 'none' && !document.querySelector('.frise__step').style.getPropertyValue('--arc-route-progress'), { timeout: 6_000 });
  assert.equal(await desktop.$('main[data-motion-ready]'), null);
  await desktop.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "no-preference" }]);
  await desktop.waitForSelector('main[data-motion-ready="true"]', { timeout: 10_000 });
  await desktop.$eval('.airport-home', (el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await desktop.waitForFunction(() => getComputedStyle(document.querySelector('.airport-card__visual')).transform !== 'none', { timeout: 6_000 });
  pass("live reduced-motion changes clean up and safely restart scroll choreography");

  await desktop.$eval(".faq-split summary", (el) => el.scrollIntoView({ block: "center" }));
  await desktop.click(".faq-split summary");
  assert.equal(await desktop.$eval(".faq-split details", (el) => el.open), true);
  assert.equal(await desktop.$eval(".faq-split details .arc-acc__panel", (el) => getComputedStyle(el).opacity), "1");
  pass("native FAQ remains operable");
  await desktop.close();

  // This fixture is historical and development-only; the matching real photo
  // files and vehicle records already exist in the repository.
  const photoPage = await newPage(1440, 900, { fixture: true });
  await go(photoPage, "/fleet-test?source=real");
  await photoPage.waitForFunction(() => Math.abs(document.querySelector(".fleet-rail")?.scrollLeft || 0) > 1, { timeout: 30_000 });
  await photoPage.waitForFunction(() => [...document.querySelectorAll('.fleet-tile:not([data-fleet-clone]) img')].some((img) => img.complete && img.naturalWidth > 0));
  const cards = await photoPage.$$('.fleet-tile:not([data-fleet-clone]) .fleet-tile__link');
  let visibleCard;
  for (const card of cards) {
    const box = await card.boundingBox();
    if (box && box.x > 10 && box.x + box.width < 1440 && box.y > 110 && box.y < 900) { visibleCard = card; break; }
  }
  assert.ok(visibleCard, "a non-clone real-snapshot card is visible");
  await visibleCard.hover();
  await wait(850);
  const hovered = await visibleCard.evaluate((el) => ({
    image: getComputedStyle(el.querySelector("img")).transform,
    surface: getComputedStyle(el).transform,
    cue: getComputedStyle(el.querySelector(".fleet-tile__round")).backgroundColor,
  }));
  assert.notEqual(hovered.image, "none");
  assert.ok(hovered.surface.includes("-3"));
  assert.equal(hovered.cue, "rgb(215, 38, 46)");
  await photoPage.keyboard.press("Tab");
  await visibleCard.focus();
  assert.equal(await visibleCard.evaluate((el) => getComputedStyle(el).outlineStyle), "solid");
  pass("real-snapshot vehicle image, surface, red cue and keyboard focus");
  await photoPage.close();

  const fleetPage = await newPage(1440, 1200);
  await go(fleetPage, "/vehicules");
  await fleetPage.waitForSelector(".fleet-grid .fleet-card");
  await wait(2500);
  const originalCount = await fleetPage.$$eval(".fleet-grid .fleet-card", (els) => els.length);
  assert.ok(originalCount > 2);
  const before = await fleetPage.$eval(".fleet-grid .fleet-card__name", (el) => el.textContent.trim());
  await fleetPage.evaluate(() => {
    window.__gridAnimations = 0;
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (...args) {
      if (this.parentElement?.classList.contains("fleet-grid")) window.__gridAnimations += 1;
      return animate.apply(this, args);
    };
  });
  await fleetPage.select(".fleet-tools__select", "price_desc");
  await fleetPage.waitForFunction((oldName) => document.querySelector(".fleet-grid .fleet-card__name")?.textContent.trim() !== oldName, {}, before);
  assert.ok(await fleetPage.evaluate(() => window.__gridAnimations > 0), "surviving visible cards animate to their sorted positions");
  await fleetPage.evaluate(() => [...document.querySelectorAll('.arc-facet:first-child button')].find((el) => el.textContent.trim() === "SUV")?.click());
  await fleetPage.waitForFunction((count) => document.querySelectorAll(".fleet-grid .fleet-card").length < count, {}, originalCount);
  assert.equal(await fleetPage.$eval('.arc-facet:first-child button[aria-pressed="true"]', (el) => el.textContent.trim()), "SUV");
  await fleetPage.evaluate(() => [...document.querySelectorAll('.arc-facet:first-child button')].find((el) => el.textContent.trim() === "Toutes")?.click());
  await fleetPage.waitForFunction((count) => document.querySelectorAll(".fleet-grid .fleet-card").length === count, {}, originalCount);
  await fleetPage.click('.fleet-view__btn[aria-label] + .fleet-view__btn');
  await fleetPage.waitForFunction(() => document.querySelector(".fleet-grid")?.getAttribute("data-view") === "grid");
  pass("existing filters, count, sorting, layout toggle and FLIP motion");

  const reservationHref = await fleetPage.$eval('.fleet-card__cta[href^="/reservation/"]', (el) => el.getAttribute("href"));
  await fleetPage.$eval('.fleet-card__cta[href^="/reservation/"]', (el) => el.click());
  await fleetPage.waitForFunction((href) => location.pathname === href, { timeout: 30_000 }, reservationHref);
  await fleetPage.waitForSelector('form[data-arc-console]');
  await fleetPage.waitForSelector('#step-0');
  await fleetPage.$eval('.arc-res-bottom-bar__actions button.btn-primary', (el) => el.click());
  await fleetPage.waitForSelector('#step-1');
  assert.ok(await fleetPage.$('input[type="date"]'), "dates remain available");
  // Wait for the existing date defaults and demo availability check to settle.
  await fleetPage.waitForFunction(() => [...document.querySelectorAll('#step-1 input[type="date"], #step-1 input[type="time"]')].every((el) => el.value), { timeout: 15_000 });
  await wait(1200);
  await fleetPage.$eval('.arc-res-bottom-bar__actions button.btn-primary', (el) => el.click());
  await fleetPage.waitForSelector('#step-2', { timeout: 15_000 });
  assert.ok(await fleetPage.$('#step-2 input'), "customer fields remain available");
  assert.ok(await fleetPage.$('button[type="submit"]'), "confirmation control remains present but is not used");
  assert.equal(blockedPosts, 0, "no form submission was attempted");
  pass("vehicle-to-booking navigation and three steps without submission");
  await fleetPage.close();

  const mobile = await newPage(390, 844);
  await go(mobile, "/");
  await mobile.waitForSelector(".arc-burger");
  await wait(2500);
  await mobile.click(".arc-burger");
  await mobile.waitForSelector('.arc-menu.is-open');
  assert.equal(await mobile.$eval(".arc-burger", (el) => el.getAttribute("aria-expanded")), "true");
  assert.ok(await mobile.$$('.arc-menu.is-open .arc-menu__link').then((els) => els.length >= 6));
  await mobile.keyboard.press("Escape");
  await mobile.waitForFunction(() => document.querySelector(".arc-burger")?.getAttribute("aria-expanded") === "false");
  await mobile.click(".arc-burger");
  await mobile.waitForSelector('.arc-menu.is-open');
  await mobile.$eval('.arc-menu__link[href="/vehicules"]', (el) => el.click());
  await mobile.waitForFunction(() => location.pathname === "/vehicules", { timeout: 30_000 });
  await mobile.waitForSelector(".fleet-card");
  const continuity = await mobile.$eval(".route-progress", (el) => ({ animation: getComputedStyle(el).animationName, pointerEvents: getComputedStyle(el).pointerEvents }));
  assert.equal(continuity.animation, "arc-motion-route-progress");
  assert.equal(continuity.pointerEvents, "none");
  assert.equal(await mobile.$eval("main", (el) => getComputedStyle(el).animationName), "arc-motion-route-enter");
  pass("mobile menu, Escape and nonblocking client-route continuity");
  await mobile.close();

  const reduced = await newPage(390, 844, { reduced: true });
  await go(reduced, "/");
  await reduced.waitForSelector('.hero-slide[data-state="active"]');
  await wait(2500);
  const reducedHero = await reduced.$eval('.hero-slide[data-state="active"]', (el) => [".hero-slide__media", ".hero-slide__kb", ".hero-slide__phrase-inner", ".hero-slide__actions"].map((selector) => getComputedStyle(el.querySelector(selector)).animationName));
  assert.deepEqual(reducedHero, ["none", "none", "none", "none"]);
  await reduced.$eval(".airport-home", (el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
  await wait(450);
  assert.equal(await reduced.$eval(".airport-card__visual", (el) => getComputedStyle(el).transform), "none");
  await reduced.$eval(".frise__step", (el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
  await wait(350);
  assert.equal(await reduced.$eval(".frise__step", (el) => el.style.getPropertyValue("--arc-route-progress")), "");
  pass("reduced-motion first load has no hero or scroll choreography");
  await reduced.close();

  const noJs = await newPage(390, 844, { javascript: false });
  await go(noJs, "/");
  await wait(1600);
  const fallback = await noJs.evaluate(() => ({
    reveal: getComputedStyle(document.querySelector(".reveal")).opacity,
    chauffeurText: getComputedStyle(document.querySelector(".ch-line__inner")).transform,
    chauffeurLink: getComputedStyle(document.querySelector(".ch-step")).opacity,
    chauffeurPhoto: getComputedStyle(document.querySelector(".ch-media__frame")).clipPath,
    heroText: getComputedStyle(document.querySelector('.hero-slide[data-state="active"] .hero-slide__phrase-inner')).transform,
  }));
  assert.deepEqual(fallback, { reveal: "1", chauffeurText: "none", chauffeurLink: "1", chauffeurPhoto: "inset(0px)", heroText: "matrix(1, 0, 0, 1, 0, 0)" });
  pass("content fails open when JavaScript is disabled");
  await noJs.close();

  const failedChunk = await newPage(390, 844, { blockMotion: true });
  await go(failedChunk, "/");
  await failedChunk.waitForFunction(() => document.querySelector('.hero-slide[data-state="active"]'));
  await wait(4000);
  assert.ok(blockedMotionChunks > 0, "the optional scroll chunk was actually blocked");
  assert.equal(await failedChunk.$('main[data-motion-ready]'), null);
  assert.equal(await failedChunk.$eval('.reveal', (el) => getComputedStyle(el).opacity), "1");
  assert.equal(await failedChunk.$eval('.ch-step', (el) => getComputedStyle(el).opacity), "1");
  assert.equal(await failedChunk.$eval('.airport-card__visual', (el) => getComputedStyle(el).transform), "none");
  pass("content and controls survive a failed optional motion chunk");
  await failedChunk.close();

  for (const [width, path] of [[320, "/"], [390, "/ar"], [768, "/en"], [1024, "/"], [1440, "/"]]) {
    const page = await newPage(width, 900, { reduced: true });
    await go(page, path);
    await wait(500);
    const dimensions = await page.evaluate(() => ({ width: innerWidth, scrollWidth: document.documentElement.scrollWidth, dir: document.documentElement.dir }));
    assert.ok(dimensions.scrollWidth <= dimensions.width, `${path} at ${width}px has no horizontal overflow`);
    if (path === "/ar") assert.equal(dimensions.dir, "rtl");
    await page.close();
  }
  pass("responsive French, English and Arabic/RTL layouts from 320–1440px");

  assert.deepEqual(errors, [], "no uncaught browser errors");
  assert.equal(blockedPosts, 0, "no POST was attempted");
  console.log(`\n${checks.length} motion/journey checks passed; no POSTs sent.`);
} finally {
  await browser.close();
}
