/* Vérifie les interactions de la section Atouts (hover, focus, reduced-motion). */
const puppeteer = require("puppeteer-core");

const BASE = process.env.BASE_URL || "http://localhost:3000";
const CHROMIUM = process.env.CHROMIUM || "/tmp/chromium";

(async () => {
  const browser = await puppeteer.launch({
    executablePath: CHROMIUM,
    headless: "shell",
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"],
    env: { ...process.env, LD_LIBRARY_PATH: process.env.CHROMIUM_LIBS || "/tmp/al2023/lib" },
    defaultViewport: null,
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });
  await page.goto(BASE, { waitUntil: "networkidle0", timeout: 120000 });
  await page.evaluate(() => {
    document.querySelector(".atouts-section")?.scrollIntoView({ block: "center" });
  });
  await new Promise((r) => setTimeout(r, 1000));

  const results = {};

  // 1. Hover carte rouge : translateY(-3px) + flèche +2/-2 px.
  const cardSel = ".atouts-card--booking";
  await page.hover(cardSel);
  await new Promise((r) => setTimeout(r, 300));
  results.hover = await page.evaluate((sel) => {
    const card = document.querySelector(sel);
    const arrow = card.querySelector(".atouts-card__arrow");
    return {
      cardTransform: getComputedStyle(card).transform,
      cardTransition: getComputedStyle(card).transitionDuration,
      arrowTransform: getComputedStyle(arrow).transform,
    };
  }, cardSel);

  // 2. Focus-visible : anneau or 2px offset 3px.
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  results.focus = await page.evaluate(() => {
    const el = document.activeElement;
    if (!el || !el.classList.contains("atouts-card")) return { focused: el?.tagName };
    const cs = getComputedStyle(el);
    return {
      focused: el.className,
      outlineColor: cs.outlineColor,
      outlineWidth: cs.outlineWidth,
      outlineOffset: cs.outlineOffset,
      outlineStyle: cs.outlineStyle,
    };
  });

  // 3. Reduced motion : pas de transition, hover sans transform.
  await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  await page.hover(cardSel);
  await new Promise((r) => setTimeout(r, 300));
  results.reducedMotion = await page.evaluate((sel) => {
    const card = document.querySelector(sel);
    const reveal = card.closest(".reveal");
    return {
      cardTransform: getComputedStyle(card).transform,
      revealOpacity: getComputedStyle(reveal).opacity,
      revealTransform: getComputedStyle(reveal).transform,
    };
  }, cardSel);

  // 4. Mesures clés : hauteurs égales en desktop, dimensions cartes/flèches.
  await page.emulateMediaFeatures([]);
  results.layout = await page.evaluate(() => {
    const cards = [...document.querySelectorAll(".atouts-card")];
    const pill = document.querySelector(".atouts-card__pill");
    const square = document.querySelector(".atouts-card__square");
    const rects = cards.map((c) => { const r = c.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) }; });
    const pillR = pill.getBoundingClientRect();
    const sqR = square.getBoundingClientRect();
    const grid = document.querySelector(".atouts-grid");
    return {
      cards: rects,
      sameHeightRow: rects.every((r) => Math.abs(r.h - rects[0].h) < 2),
      gap: getComputedStyle(grid).gap,
      radius: getComputedStyle(cards[0]).borderRadius,
      pill: { w: pillR.width, h: pillR.height, radius: getComputedStyle(pill).borderRadius },
      square: { w: sqR.width, h: sqR.height, radius: getComputedStyle(square).borderRadius },
    };
  });

  console.log(JSON.stringify(results, null, 2));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
