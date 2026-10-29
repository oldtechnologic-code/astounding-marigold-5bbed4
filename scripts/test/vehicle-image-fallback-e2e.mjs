/**
 * Local-only browser regression test for vehicle image fallback.
 *
 * DEMO_MODE=true FLEET_TEST=on npm run dev -- --hostname 127.0.0.1
 * npm install --no-save @sparticuz/chromium puppeteer-core
 * node scripts/test/vehicle-image-fallback-e2e.mjs
 *
 * BASE_URL may point to another loopback port. The test intercepts requests
 * in the browser only: it never changes the app, database, or real fleet.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import chromium from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";

const base = new URL(process.env.BASE_URL ?? "http://127.0.0.1:3000");
if (!["127.0.0.1", "localhost", "[::1]"].includes(base.hostname)) {
  throw new Error("This test only runs against a local demo server.");
}
const endpoint = "/api/public/vehicles";
const response = await fetch(new URL(endpoint, base));
assert.equal(response.status, 200, "The demo fleet API must be available");
const seedVehicles = await response.json();
assert.ok(
  Array.isArray(seedVehicles) && seedVehicles.length > 0 && seedVehicles.every((v) => v.id.startsWith("seed-vehicle-")),
  "Start the server in offline DEMO_MODE; never use live fleet data in this test",
);
const firstId = seedVehicles[0].id;
const jpeg = readFileSync(resolve("public/fleet-real/peugeot-208-2026.jpg"));
const browser = await puppeteer.launch({
  executablePath: await chromium.executablePath(),
  args: [...chromium.args, "--disable-dev-shm-usage"],
  headless: true,
  env: process.env,
});

async function scenario(mode, run) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 800 });
  await page.setRequestInterception(true);
  const requests = [];
  const errors = [];
  const state = { version: "111", mode, withoutPhoto: null };
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.origin !== base.origin) return void request.continue();

    if (url.pathname === endpoint) {
      const vehicles = seedVehicles.map((vehicle) => ({
        ...vehicle,
        imageUrl: vehicle.id === state.withoutPhoto
          ? null
          : `${endpoint}/${encodeURIComponent(vehicle.id)}/image/${state.version}`,
      }));
      return void request.respond({ status: 200, contentType: "application/json", body: JSON.stringify(vehicles) });
    }
    const optimizedSource = url.pathname === "/_next/image" && url.searchParams.get("url");
    if (optimizedSource && optimizedSource.startsWith(`${endpoint}/`)) {
      requests.push({ kind: "optimized", src: optimizedSource });
      const ok = state.mode === "optimized" || (state.mode === "change" && state.version === "222");
      return void request.respond(ok
        ? { status: 200, contentType: "image/jpeg", body: jpeg }
        : { status: state.mode === "original-404" ? 404 : 402, contentType: "text/plain", body: "Optimizer unavailable for test" });
    }
    if (url.pathname.startsWith(`${endpoint}/`) && url.pathname.includes("/image/")) {
      requests.push({ kind: "original", src: url.pathname });
      const ok = state.mode === "original" || state.mode === "original-404" ||
        (state.mode === "version-original" && state.version === "222");
      return void request.respond(ok
        ? { status: 200, contentType: "image/jpeg", body: jpeg }
        : { status: 404, contentType: "text/plain", body: "Original unavailable for test" });
    }
    return void request.continue();
  });
  try {
    await run({ page, requests, state });
    assert.deepEqual(errors, [], "No uncaught browser errors");
  } finally {
    await page.close();
  }
}

async function openAndScroll(page, path, selector) {
  await page.goto(new URL(path, base).toString(), { waitUntil: "domcontentloaded", timeout: 90_000 });
  await page.waitForSelector(selector, { timeout: 30_000 });
  await page.$eval(selector, (element) => element.scrollIntoView({ block: "center", inline: "center" }));
}

async function loadedImage(page, containerSelector, expectedPath, version = "111") {
  await page.waitForFunction(
    (selector, path, imageVersion) => [...document.querySelectorAll(`${selector} img`)].some((img) => {
      if (!img.complete || img.naturalWidth <= 0 || !img.currentSrc) return false;
      const url = new URL(img.currentSrc);
      return url.pathname.startsWith(path) && img.currentSrc.includes(imageVersion);
    }),
    { timeout: 35_000 }, containerSelector, expectedPath, version,
  );
}

try {
  await scenario("optimized", async ({ page, requests }) => {
    await openAndScroll(page, "/fr/vehicules", ".fleet-card__media");
    await loadedImage(page, ".fleet-card__media", "/_next/image");
    assert.ok(requests.some((request) => request.kind === "optimized"));
    assert.ok(!requests.some((request) => request.kind === "original"), "A working optimizer must not fetch originals");
    console.log("PASS: grid keeps optimized images when the optimizer works");
  });

  await scenario("original", async ({ page, requests, state }) => {
    await openAndScroll(page, "/fr/vehicules", ".fleet-card__media");
    await loadedImage(page, ".fleet-card__media", `${endpoint}/`);
    assert.ok(requests.some((request) => request.kind === "optimized"));
    assert.ok(requests.some((request) => request.kind === "original"));
    await page.waitForFunction((id) => {
      const img = document.querySelector(".fleet-card__media img");
      return img && img.complete && img.naturalWidth > 0 && img.currentSrc.includes(id) && getComputedStyle(img).opacity === "1";
    }, { timeout: 20_000 }, firstId);
    const photo = await page.$eval(".fleet-card__media img", (img) => ({
      alt: img.getAttribute("alt"),
      src: img.currentSrc,
      visible: getComputedStyle(img).opacity === "1",
      skeleton: !!img.parentElement?.querySelector(".skeleton"),
    }));
    assert.ok(photo.alt && photo.visible && !photo.skeleton, "The original must load with its alt text and no skeleton");
    assert.ok(photo.src.includes(firstId));
    console.log("PASS: grid loads the original after a simulated 402 optimizer error");

    state.withoutPhoto = firstId;
    await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
    await page.waitForFunction(() => {
      const card = document.querySelector(".fleet-card__media");
      return card && !card.querySelector("img") && card.querySelector(".bg-graphite");
    }, { timeout: 20_000 });
    console.log("PASS: removing a photo in the API removes it from the grid too");
  });

  await scenario("original-404", async ({ page }) => {
    await openAndScroll(page, "/fr/vehicules", ".fleet-card__media");
    await loadedImage(page, ".fleet-card__media", `${endpoint}/`);
    console.log("PASS: an optimizer 404 also triggers the original-photo retry");
  });

  await scenario("failed", async ({ page, requests }) => {
    const firstOriginal = `${endpoint}/${firstId}/image/111`;
    const failedResponse = page.waitForResponse((res) => new URL(res.url()).pathname === firstOriginal && res.status() === 404, { timeout: 35_000 });
    await openAndScroll(page, "/fr/vehicules", ".fleet-card__media");
    await failedResponse;
    await page.waitForFunction(() => {
      const card = document.querySelector(".fleet-card__media");
      return card && !card.querySelector("img") && card.querySelector(".bg-graphite");
    }, { timeout: 20_000 });
    const retriesBefore = requests.filter((request) => request.kind === "original" && request.src === firstOriginal).length;
    await new Promise((done) => setTimeout(done, 800));
    assert.equal(requests.filter((request) => request.kind === "original" && request.src === firstOriginal).length, retriesBefore);
    assert.ok(retriesBefore > 0, "The original should have been tried before the placeholder");
    console.log("PASS: a failed original shows the existing placeholder without a retry loop");
  });

  await scenario("change", async ({ page, requests, state }) => {
    const firstOriginal = `${endpoint}/${firstId}/image/111`;
    const failedResponse = page.waitForResponse((res) => new URL(res.url()).pathname === firstOriginal && res.status() === 404, { timeout: 35_000 });
    await openAndScroll(page, "/fr/vehicules", ".fleet-card__media");
    await failedResponse;
    await page.waitForFunction(() => !document.querySelector(".fleet-card__media img"), { timeout: 20_000 });
    state.version = "222";
    await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
    await loadedImage(page, ".fleet-card__media", "/_next/image", "222");
    assert.ok(!requests.some((request) => request.kind === "original" && request.src.endsWith("/222")));
    console.log("PASS: a newly versioned photo retries the optimizer and replaces the placeholder");
  });

  await scenario("version-original", async ({ page, state }) => {
    const firstOriginal = `${endpoint}/${firstId}/image/111`;
    const failedResponse = page.waitForResponse((res) => new URL(res.url()).pathname === firstOriginal && res.status() === 404, { timeout: 35_000 });
    await openAndScroll(page, "/fr/vehicules", ".fleet-card__media");
    await failedResponse;
    await page.waitForFunction(() => !document.querySelector(".fleet-card__media img"), { timeout: 20_000 });
    state.version = "222";
    await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
    await loadedImage(page, ".fleet-card__media", `${endpoint}/`, "222");
    console.log("PASS: a newly versioned photo can also recover through its own original URL");
  });

  await scenario("original", async ({ page, requests }) => {
    await openAndScroll(page, "/fr", ".fleet-focus");
    await loadedImage(page, ".fleet-tile__media", `${endpoint}/`);
    await page.waitForSelector(".showroom__media", { timeout: 30_000 });
    await page.$eval(".showroom__media", (element) => element.scrollIntoView({ block: "center" }));
    await loadedImage(page, ".showroom__media", `${endpoint}/`);
    assert.ok(requests.some((request) => request.kind === "original"));
    console.log("PASS: homepage tiles and showroom panels load originals after optimizer errors");
  });
} finally {
  await browser.close();
}

console.log("Vehicle image browser regression tests passed.");
