/** Mobile spacing regression; run against DEMO_MODE=true FLEET_TEST=on
 * npm run dev, after installing the optional browser dependencies used by
 * fleet-focus-harness.mjs. No production data is read or changed. */
import assert from "node:assert/strict";
import { launchBrowser, newPage, gotoFleet, demoFleetWithPhotos } from "./fleet-focus-harness.mjs";

const browser = await launchBrowser();
try {
  const fleet = await demoFleetWithPhotos();
  for (const [width, height, rtl = false] of [
    [375, 667], [390, 844], [640, 900], [767, 1024],
    [768, 1024], [1024, 900], [1440, 900], [390, 844, true],
  ]) {
    const page = await newPage(browser, { width, height, rtl, fleet });
    await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
    await gotoFleet(page);
    const result = await page.evaluate(async () => {
      await document.fonts.ready;
      const section = document.querySelector(".fleet-section");
      const active = document.querySelector('.fleet-slide[data-state="active"]');
      const selectors = [".fleet-head", ".fleet-section__carousel", ".fleet-rail-head",
        ".fleet-rail", '.fleet-slide[data-state="active"]',
        '.fleet-slide[data-state="active"] .fleet-slide__media',
        '.fleet-slide[data-state="active"] .fleet-slide__price',
        '.fleet-slide[data-state="active"] .fleet-slide__cta'];
      const measure = () => {
        const origin = section.getBoundingClientRect();
        return {
          height: origin.height,
          text: section.innerText,
          elements: selectors.map(selector => {
            const box = section.querySelector(selector).getBoundingClientRect();
            return { x: box.x - origin.x, y: box.y - origin.y, width: box.width, height: box.height };
          }),
        };
      };
      // Disable only the mobile correction to compare it with the original
      // cascade on the same hydrated page (including desktop breakpoints).
      let sheet, index, rule;
      for (const candidate of document.styleSheets) {
        let rules;
        try { rules = [...candidate.cssRules]; } catch { continue; }
        const i = rules.findIndex(r => r.conditionText === "(width < 768px)" &&
          r.cssText.includes(".fleet-section__carousel"));
        if (i >= 0) { sheet = candidate; index = i; rule = rules[i].cssText; break; }
      }
      if (!sheet) throw new Error("Mobile spacing rule not found");
      sheet.deleteRule(index);
      const before = measure();
      sheet.insertRule(rule, index);
      const after = measure();
      active.scrollIntoView({ block: "center", behavior: "instant" });
      await new Promise(resolve => requestAnimationFrame(resolve));
      const bar = document.querySelector(".premium-sticky-bar");
      const barBox = bar?.getBoundingClientRect();
      const bottom = barBox?.height ? barBox.top : innerHeight;
      const bounds = active.getBoundingClientRect();
      const cta = active.querySelector(".fleet-slide__cta");
      return { before, after, top: bounds.top, bottom: bounds.bottom, availableBottom: bottom,
        ctaHeight: cta.getBoundingClientRect().height, href: cta.getAttribute("href"),
        overflow: document.documentElement.scrollWidth > innerWidth };
    });
    assert.equal(result.after.text, result.before.text, "Texts unchanged");
    assert.equal(result.overflow, false, "No horizontal page overflow");
    assert.ok(result.ctaHeight >= 44, "Booking target remains accessible");
    assert.ok(result.href, "Booking link retained");
    assert.equal(result.after.elements[5].height, result.before.elements[5].height, "Photo height unchanged");
    assert.equal(result.after.elements[5].width, result.before.elements[5].width, "Photo width unchanged");
    if (width < 768) {
      assert.ok(result.after.height < result.before.height - 60, "Vertical whitespace reduced");
      assert.ok(result.top >= 0 && result.bottom <= result.availableBottom,
        `Entire active card above bottom bar: ${JSON.stringify(result)}`);
    } else {
      assert.deepEqual(result.after, result.before, "Desktop layout unchanged");
    }
    console.log(`PASS ${width}×${height}${rtl ? " RTL" : ""}: section ${result.before.height} → ${result.after.height}px; card bottom ${result.bottom} ≤ ${result.availableBottom}`);
    await page.close();
  }
} finally {
  await browser.close();
}
