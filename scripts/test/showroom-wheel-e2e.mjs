/**
 * Showroom autoplay regression checks (real browser / real timers).
 * Prerequisites: npm i --no-save puppeteer-core @sparticuz/chromium
 * Server: DEMO_MODE=true npm run dev -- --hostname 0.0.0.0
 * Run: node scripts/test/showroom-wheel-e2e.mjs
 */
import assert from "node:assert/strict";
import { launchBrowser, newPage, BASE_URL } from "./fleet-carousel-harness.mjs";

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const browser = await launchBrowser();
try {
  const page = await newPage(browser, { width: 1280, height: 900 });
  await page.goto(BASE_URL, { waitUntil: "networkidle2" });
  await page.waitForSelector("#showroom .showroom__panel");
  const active = () => page.$$eval(".showroom__panel", panels => panels.findIndex(p => p.getAttribute("aria-hidden") !== "true"));
  const count = await page.$$eval(".showroom__panel", panels => panels.length);
  const reveal = async () => {
    await page.$eval(".showroom__stage", el => el.scrollIntoView({ block: "center", behavior: "instant" }));
    await page.mouse.move(0, 0);
    await wait(200);
  };
  const unchanged = async (ms, label) => {
    const before = await active();
    await wait(ms);
    assert.equal(await active(), before, label);
    console.log(`PASS ${label}`);
  };
  const advances = async (ms, label) => {
    const before = await active();
    await wait(ms);
    assert.equal(await active(), (before + 1) % count, label);
    console.log(`PASS ${label}`);
  };

  await unchanged(3300, "offscreen: no autoplay");
  await reveal();
  await unchanged(2400, "no early advance");
  await advances(800, "advance after 3 seconds");
  for (let i = 1; i < count; i++) await advances(3000, "automatic loop");
  assert.equal(await active(), 0, "wrapped to first vehicle");

  await page.hover(".showroom__stage");
  await unchanged(5500, "hover holds pause beyond 5 seconds");
  await page.mouse.move(0, 0);
  await unchanged(4300, "cooldown after hover");
  await advances(1000, "resume after 5 seconds");

  await page.click(".showroom__btn--down");
  await page.mouse.move(0, 0);
  await unchanged(2500, "button resets timer");
  const beforeUp = await active();
  await page.click(".showroom__btn--up");
  assert.equal(await active(), (beforeUp - 1 + count) % count);
  await page.mouse.move(0, 0);
  await unchanged(4300, "second button resets cooldown again");
  await advances(1000, "resume after manual navigation");

  await page.click(".showroom__btn--autoplay");
  await page.mouse.move(0, 0);
  await unchanged(5500, "explicit pause persists");
  assert.match(await page.$eval(".showroom__btn--autoplay", el => el.getAttribute("aria-label")), /Reprendre/);
  await page.click(".showroom__btn--autoplay");
  await page.mouse.move(0, 0);
  await advances(5300, "explicit play resumes");

  // Touch events exercise the component without intercepting native vertical scrolling.
  const touch = (type, x, y) => page.$eval(".showroom__stage", (el, { type, x, y }) => {
    const contact = new Touch({ identifier: 1, target: el, clientX: x, clientY: y });
    el.dispatchEvent(new TouchEvent(type, {
      bubbles: true,
      touches: type === "touchstart" ? [contact] : [],
      changedTouches: [contact],
    }));
  }, { type, x, y });
  await touch("touchstart", 250, 200);
  await unchanged(5500, "touch holds pause");
  const beforeSwipe = await active();
  await touch("touchend", 150, 200);
  await wait(100);
  assert.equal(await active(), (beforeSwipe + 1) % count, "horizontal swipe uses next vehicle");
  await unchanged(4300, "swipe resets cooldown");
  await advances(1000, "resume after swipe");
  await touch("touchstart", 250, 200);
  await touch("touchend", 250, 100);
  await unchanged(200, "vertical scroll does not navigate");
  await touch("touchstart", 250, 200);
  await touch("touchcancel", 250, 200);
  await advances(5300, "cancelled touch releases pause");

  await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  await unchanged(5500, "live reduced-motion preference stops autoplay");
  assert.equal(await page.$eval(".showroom__btn--autoplay", el => el.disabled), true);
  await page.click(".showroom__btn--down");
  await page.mouse.move(0, 0);
  await unchanged(5500, "manual navigation does not override reduced motion");
  await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "no-preference" }]);
  await advances(3300, "preference change restores autoplay");

  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await unchanged(5500, "leaving section stops autoplay");
  await reveal();
  await advances(3300, "re-entering starts a fresh timer");

  await page.keyboard.press("Tab");
  await page.$eval(".showroom__stage", el => el.focus());
  await unchanged(5500, "keyboard focus pauses autoplay");
  await page.$eval(".showroom__stage", el => el.blur());
  await advances(5300, "resume after keyboard focus leaves");
  console.log("All Showroom checks passed.");
} finally {
  await browser.close();
}
